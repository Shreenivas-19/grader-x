import './ui/theme.css'
import { viewer, views } from './core/viewer.js'
import { family } from './core/finish.js'
import { pose } from './mechanics/kinematics.js'
import { defaults } from './mechanics/dimensions.js'
import { groups, modes, labels, measure, details } from './ui/data.js'
import {
  createElement,
  CircleHelp,
  Settings2,
  Maximize,
  Minimize,
  Box,
  ChevronDown,
  Plus,
  Minus,
  Scan,
  X,
  Focus,
  SlidersHorizontal,
  RotateCcw,
  Orbit,
  Move,
  Mouse,
  MousePointer2,
  Layers3,
  Waypoints,
  BetweenHorizontalEnd,
  Pickaxe,
  Cylinder,
  ScanEye,
  Boxes,
} from 'lucide'
const icons = {
  CircleHelp,
  Settings2,
  Maximize,
  Minimize,
  Box,
  ChevronDown,
  Plus,
  Minus,
  Scan,
  X,
  Focus,
  SlidersHorizontal,
  RotateCcw,
  Orbit,
  Move,
  Mouse,
  MousePointer2,
  Layers3,
  Waypoints,
  BetweenHorizontalEnd,
  Pickaxe,
  Cylinder,
  ScanEye,
  Boxes,
}
const $ = (id) => document.getElementById(id)
function icon(name) {
  const node = createElement(icons[name])
  node.setAttribute('aria-hidden', 'true')
  return node
}
function make(tag, root, cls, text) {
  const o = document.createElement(tag)
  if (cls) o.className = cls
  if (text) o.textContent = text
  root.append(o)
  return o
}
function launch() {
  document.querySelectorAll('[data-icon]').forEach((i) => i.replaceWith(icon(i.dataset.icon)))
  let state = pose(),
    mode = 'standard',
    selected = null,
    inspected = null,
    ramId,
    app,
    feedbackTimer
  const rows = {},
    sections = [],
    modeButtons = {}
  const panel = $('sections'),
    inspector = $('inspector')
  function notify(message) {
    $('feedback').textContent = message
    $('feedback').hidden = false
    clearTimeout(feedbackTimer)
    feedbackTimer = setTimeout(() => ($('feedback').hidden = true), 1700)
  }
  function open(i, reveal = true) {
    const target = sections[i],
      willOpen = !target.btn.getAttribute('aria-expanded') || target.fields.hidden
    sections.forEach(({ btn, fields }, k) => {
      const expanded = k === i && (!reveal || willOpen)
      btn.setAttribute('aria-expanded', String(expanded))
      fields.hidden = !expanded
    })
    if (reveal && willOpen) panel.scrollTop = target.btn.offsetTop - sections[0].btn.offsetTop
  }
  function updateRow(id) {
    const row = rows[id],
      value = state.values[id],
      m = measure(state, id)
    row.input.value = value
    row.input.style.setProperty('--val', value * 10 + '%')
    row.out.value = value.toFixed(2)
    row.unit.textContent = m
    row.input.setAttribute('aria-valuetext', value.toFixed(2) + ' of 10, ' + m)
  }
  function info() {
    if (inspected === null) return
    $('facts').replaceChildren()
    for (const [label, value] of details(state, inspected, ramId)) {
      make('dt', $('facts'), null, label)
      make('dd', $('facts'), null, value)
    }
  }
  function highlight(id) {
    if (selected === id) return
    if (rows[selected]) rows[selected].el.classList.remove('active')
    selected = id
    if (rows[id]) rows[id].el.classList.add('active')
    app.highlight(id)
  }
  function dismiss() {
    inspected = null
    inspector.hidden = true
  }
  function activate(id) {
    if (inspected !== id) dismiss()
    highlight(id)
  }
  function pick(id, part, identifier) {
    if (!id) {
      dismiss()
      if (mode !== 'isolate') highlight(null)
      return
    }
    highlight(id)
    inspected = id
    ramId = identifier
    inspector.hidden = false
    $('component').textContent =
      part ||
      (identifier === 'artR'
        ? 'Right articulation cylinder'
        : identifier === 'artL'
          ? 'Left articulation cylinder'
          : labels[id][0])
    $('function').textContent = labels[id][3]
    $('focus').hidden = !['blade', 'axle', 'articulation', 'ripper'].includes(family(id))
    info()
    if (rows[id]) {
      open(rows[id].section, false)
      const target = rows[id].el.getBoundingClientRect(),
        bounds = panel.getBoundingClientRect()
      if (target.top < bounds.top || target.bottom > bounds.bottom)
        panel.scrollTop += target.top - bounds.top - 45
    }
  }
  $('focus').onclick = () => {
    app.frame(family(inspected))
    dismiss()
  }
  $('hide').onclick = () => pick(null)
  function change(id, input) {
    try {
      const next = pose({ ...state.values, [id]: input.valueAsNumber }, state)
      state = next
      app.update(next)
      activate(id)
      updateRow(id)
      info()
    } catch (e) {
      console.warn(e)
      updateRow(id)
      notify('Mechanical limit reached')
    }
  }
  groups.forEach(([section, art, ids], i) => {
    const btn = make('button', panel, 'section-head')
    btn.append(icon(art), document.createTextNode(section), icon('ChevronDown'))
    const fields = make('div', panel, 'fields')
    fields.id = 'group-' + i
    fields.hidden = i !== 0
    btn.setAttribute('aria-controls', fields.id)
    btn.setAttribute('aria-expanded', String(!i))
    sections.push({ btn, fields })
    btn.onclick = () => {
      open(i)
      if (!fields.hidden && !inspector.hidden && rows[inspected]?.section !== i) dismiss()
      if (!fields.hidden && mode === 'isolate' && rows[selected]?.section !== i) highlight(ids[0])
    }
    for (const id of ids) {
      const [title, min, max] = labels[id],
        el = make('div', fields, 'field'),
        line = make('div', el, 'line')
      const name = make('label', line, null, title)
      const focus = make('button', line, 'frame-one')
      focus.append(icon('Focus'))
      focus.title = 'Isolate and frame ' + title.toLowerCase()
      focus.setAttribute('aria-label', focus.title)
      focus.dataset.detail = id
      focus.onclick = () => {
        dismiss()
        highlight(id)
        if (mode !== 'isolate') setMode('isolate')
        app.frame('detail-' + id)
      }
      const out = make('output', line)
      const input = make('input', el)
      input.type = 'range'
      input.id = id
      input.min = '0'
      input.max = '10'
      input.step = '0.01'
      input.value = state.values[id]
      name.htmlFor = id
      out.setAttribute('for', id)
      const ends = make('div', el, 'ends')
      make('span', ends, null, '0 · ' + min)
      const unit = make('b', ends)
      make('span', ends, null, max + ' · 10')
      ends.id = 'range-' + id
      input.setAttribute('aria-describedby', ends.id)
      rows[id] = { input, el, out, unit, section: i }
      input.oninput = () => change(id, input)
      input.onfocus = input.onpointerdown = () => activate(id)
      updateRow(id)
    }
  })
  function setMode(key) {
    mode = key
    if (key === 'isolate' && !selected) {
      const current = sections.findIndex((s) => !s.fields.hidden)
      highlight(current > 0 ? groups[current][2][0] : 'side')
    }
    for (const [k, b] of Object.entries(modeButtons)) b.setAttribute('aria-pressed', String(k === key))
    app.mode(key)
  }
  modes.forEach(([key, title, art], i) => {
    const btn = make('button', $('modes'))
    btn.title = title + ' (' + (i + 1) + ')'
    btn.setAttribute('aria-label', title)
    btn.setAttribute('aria-pressed', String(!i))
    btn.append(icon(art))
    make('span', btn, null, title)
    btn.onclick = () => setMode(key)
    modeButtons[key] = btn
  })
  $('reset').onclick = () => {
    state = pose(defaults)
    for (const id in rows) updateRow(id)
    app.update(state)
    dismiss()
    if (mode !== 'isolate') highlight(null)
    notify('Controls reset')
  }
  const cameras = $('cameras')
  function menu(visible) {
    $('camera').setAttribute('aria-expanded', String(visible))
    cameras.hidden = !visible
  }
  $('camera').onclick = () => menu(cameras.hidden)
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.camera-wrap')) menu(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.camera-wrap')) menu(false)
  })
  for (const [key, label] of Object.entries(views)) {
    if (key === 'blade') make('hr', cameras)
    const btn = make('button', cameras, '', label)
    btn.dataset.view = key
    btn.onclick = () => {
      if (
        mode === 'isolate' &&
        ['blade', 'axle', 'articulation', 'ripper'].includes(key) &&
        key !== family(selected)
      )
        setMode('standard')
      app.frame(key)
      menu(false)
      dismiss()
      $('camera').focus({ preventScroll: true })
    }
  }
  function camera(name) {
    $('viewname').textContent = name
    cameras
      .querySelectorAll('button')
      .forEach((btn) => btn.classList.toggle('current', btn.textContent === name))
  }
  document
    .querySelectorAll('[data-zoom]')
    .forEach((btn) => (btn.onclick = () => app.zoom(Number(btn.dataset.zoom))))
  $('home').onclick = () => app.frame('perspective')
  $('help').onclick = () => $('guide').showModal()
  $('settings').onclick = () => $('preferences').showModal()
  for (const d of document.querySelectorAll('dialog')) {
    d.querySelector('.close').onclick = () => d.close()
    d.addEventListener('click', (e) => {
      const r = d.getBoundingClientRect()
      if (
        e.target === d &&
        (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      )
        d.close()
    })
  }
  $('quality').onchange = (e) => app.quality(e.target.value)
  $('grid').onchange = (e) => app.grid(e.target.checked)
  $('showAxes').onchange = (e) => ($('axes').hidden = !e.target.checked)
  if (!document.fullscreenEnabled) {
    $('fullscreen').hidden = true
    document.querySelector('.sep').hidden = true
  }
  $('fullscreen').onclick = async () => {
    try {
      document.fullscreenElement
        ? await document.exitFullscreen()
        : await document.documentElement.requestFullscreen()
    } catch {
      notify('Fullscreen unavailable in this window')
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement
    $('fullscreen').replaceChildren(icon(full ? 'Minimize' : 'Maximize'))
    $('fullscreen').title = (full ? 'Exit fullscreen' : 'Fullscreen') + ' (F)'
    $('fullscreen').setAttribute('aria-label', $('fullscreen').title)
  })
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
    const k = e.key.toLowerCase()
    if (k === 'escape') {
      if (!cameras.hidden) {
        menu(false)
        $('camera').focus()
      } else pick(null)
    }
    if (k === 'r') $('reset').click()
    if (k === 'h') $('help').click()
    if (k === 'f' && !$('fullscreen').hidden) $('fullscreen').click()
    if (k === '0') $('home').click()
    if (/^[1-5]$/.test(k)) setMode(modes[Number(k) - 1][0])
  })
  const canvas = $('scene')
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    $('starting').hidden = false
    $('starting').textContent = 'Graphics paused. Waiting for WebGL to reconnect…'
  })
  canvas.addEventListener('webglcontextrestored', () => {
    $('starting').hidden = true
    app.snapshot()
  })
  app = viewer(
    canvas,
    {
      camera,
      pick,
      rendered: () => {
        if (!document.body.dataset.ready) {
          $('starting').hidden = true
          document.body.dataset.ready = '1'
        }
      },
    },
    state,
  )
}
try {
  launch()
} catch (error) {
  console.error(error)
  $('starting').textContent =
    'The 3D view could not start. Enable WebGL 2 and hardware acceleration, then reload this page in a current browser.'
  document
    .querySelectorAll('#controls input,#controls button,.stage button')
    .forEach((el) => (el.disabled = true))
}
