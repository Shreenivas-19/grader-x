import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox } from 'playwright-core'
const base = resolve('docs')
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  try {
    assert(url.pathname.startsWith('/grader-x/'))
    const relative = decodeURIComponent(url.pathname.slice(10)) || 'index.html'
    const file = resolve(base, relative)
    assert(file.startsWith(base + sep))
    const buf = await readFile(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'text/plain' })
    res.end(buf)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const local = 'http://127.0.0.1:' + server.address().port + '/grader-x/'
const ff = process.env.BROWSER === 'firefox'
const browser = await (ff ? firefox : chromium)
  .launch({
    executablePath: process.env.BROWSER_PATH || undefined,
    headless: !process.env.HEADED,
    firefoxUserPrefs: ff ? { 'webgl.force-enabled': true } : undefined,
    args: ff ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  .catch((e) => {
    server.close()
    throw e
  })
const errors = []
const log = (...a) => console.log(...a)
async function load(portable, width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(25000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  if (portable) await page.context().setOffline(true)
  await page.goto(portable ? pathToFileURL(resolve('GRADER-X.html')).href : local)
  await page.waitForSelector('body[data-ready="1"]')
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('input[type=range]').count(), 10)
  assert.match(await page.locator('footer').innerText(), /Shreenivas Honnalli/)
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.querySelector('footer').getBoundingClientRect().bottom <= innerHeight + 1,
    ),
  )
  return page
}
const next = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
  )
try {
  const p = await load(false, 1366, 768)
  log('Production files loaded from a project subpath.')
  const ac = p.locator('#left')
  const b = await ac.boundingBox()
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await p.mouse.down()
  await p.mouse.move(b.x + b.width * 0.81, b.y + b.height / 2, { steps: 4 })
  await p.mouse.up()
  const chosen = Number(await ac.inputValue())
  assert(chosen > 8 && chosen < 8.6)
  await ac.press('ArrowLeft')
  assert.equal(Number(await ac.inputValue()), Number((chosen - 0.01).toFixed(2)))
  await next(p)
  const initial = await p.locator('#scene').screenshot()
  await p.locator('#reset').click()
  await next(p)
  assert(!initial.equals(await p.locator('#scene').screenshot()))
  const canvas = await p.locator('#scene').boundingBox()
  // Click a visible blade ram or moldboard, then inspect the selected assembly.
  for (const [x, y] of [
    [0.47, 0.46],
    [0.46, 0.68],
    [0.44, 0.644],
    [0.62, 0.39],
  ]) {
    await p.mouse.click(canvas.x + canvas.width * x, canvas.y + canvas.height * y)
    if (await p.locator('#inspector').isVisible()) break
  }
  assert(await p.locator('#inspector').isVisible(), 'Raycast should select a machine part')
  log('Raycast opened', await p.locator('#component').innerText())
  await p.locator('#hide').click()
  const ids = [
    'left',
    'right',
    'center',
    'circle',
    'side',
    'pitch',
    'steering',
    'lean',
    'articulation',
    'ripper',
  ]
  await p.evaluate((ids) => {
    for (const [i, id] of ids.entries()) {
      const e = document.getElementById(id)
      if (e.closest('.fields').hidden) e.closest('.fields').previousElementSibling.click()
      for (const v of [0, 10, 1.37, 3.82, 6.19, 9.46, i + 0.13]) {
        e.value = v
        e.dispatchEvent(new Event('input', { bubbles: true }))
        if (e.valueAsNumber !== v || +e.parentElement.querySelector('output').value !== v)
          throw Error('Incorrect control state ' + id)
      }
    }
  }, ids)
  await next(p)
  const values = () =>
    p.locator('input[type=range]').evaluateAll((inputs) => inputs.map((i) => i.valueAsNumber))
  const keep = await values()
  for (const mode of ['Hydraulics', 'Inspect', 'Wireframe', 'Isolate', 'Standard']) {
    await p.locator('#modes button[aria-label="' + mode + '"]').click()
    await next(p)
    assert.deepEqual(await values(), keep)
  }
  log('All five visualizations retain independent control positions.')
  for (const id of ids) {
    await p.evaluate((k) => {
      const field = document.getElementById(k).closest('.fields')
      if (field.hidden) field.previousElementSibling.click()
    }, id)
    await p.locator('[data-detail="' + id + '"]').click()
    await next(p)
    assert.equal(await p.locator('#modes [aria-pressed="true"]').innerText(), 'Isolate')
    assert.deepEqual(await values(), keep)
  }
  await p.locator('#modes [aria-label="Standard"]').click()
  log('All ten dedicated mechanism views preserve travel values.')
  for (const key of [
    'left',
    'front',
    'right',
    'rear',
    'top',
    'under',
    'blade',
    'axle',
    'articulation',
    'ripper',
    'perspective',
  ]) {
    await p.locator('#camera').click()
    await p.locator('[data-view="' + key + '"]').click()
    await next(p)
    assert.deepEqual(await values(), keep)
  }
  await p.locator('[data-zoom="0.8"]').click()
  assert.equal(await p.locator('#viewname').innerText(), 'Custom view')
  await p.locator('#home').click()
  await p.locator('#settings').click()
  await p.locator('#quality').selectOption('low')
  await p.locator('#grid').uncheck()
  await p.locator('#showAxes').uncheck()
  await p.keyboard.press('Escape')
  assert(await p.locator('#axes').isHidden())
  await p.locator('#help').click()
  assert(await p.locator('#guide').isVisible())
  await p.keyboard.press('Escape')
  await p.keyboard.press('r')
  assert.deepEqual(await values(), [5, 5, 5, 8, 5, 5, 5, 5, 5, 5])
  await p.close()
  log('All eleven views, camera controls, display options, shortcuts and reset passed.')
  const mobile = await load(true, 390, 844, true)
  await mobile.locator('.section-head').nth(1).tap()
  const lean = mobile.locator('#lean')
  await lean.scrollIntoViewIfNeeded()
  const pos = await lean.boundingBox()
  await mobile.touchscreen.tap(pos.x + pos.width * 0.685, pos.y + pos.height / 2)
  assert(+(await lean.inputValue()) > 6)
  for (const [width, height] of [
    [844, 390],
    [768, 1024],
    [360, 640],
    [1024, 768],
    [1920, 1080],
  ]) {
    await mobile.setViewportSize({ width, height })
    await next(mobile)
    const ok = await mobile.evaluate(() => {
      const fits = (el) => {
        const r = el.getBoundingClientRect()
        return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
      }
      return (
        [
          ...document.querySelectorAll(
            '#scene, footer, .credit, #modes button, #controls, .control-head, #reset',
          ),
        ].every(fits) && document.querySelector('#sections').clientHeight > 85
      )
    })
    assert(ok, 'Responsive layout failed at ' + width + ' × ' + height)
  }
  await mobile.close()
  log('Standalone file, offline loading, touch and six responsive layouts passed.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
  if (errors.length) console.error(errors)
}
