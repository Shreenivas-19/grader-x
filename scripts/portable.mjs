// Assemble a file://-safe edition from the same Vite production output.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
const file = (p) => readFileSync(p, 'utf8')
const data = (path, mime) => 'data:' + mime + ';base64,' + readFileSync(path).toString('base64')
let html = file('docs/index.html')
html = html
  .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, src) => {
    const css = resolve('docs', src)
    return (
      '<style>' +
      file(css).replace(
        /url\(([^)]*\.woff2)\)/g,
        (_, name) => 'url(' + data(resolve(dirname(css), name), 'font/woff2') + ')',
      ) +
      '</style>'
    )
  })
  .replaceAll('./mark.svg', data('docs/mark.svg', 'image/svg+xml'))
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) => {
  const source = file(resolve('docs', src)).replace(/<\/script/gi, '<\\/script')
  return '<script type="module">' + source + '</script>'
})
const licenses = [
  'three',
  'lucide',
  '@fontsource-variable/inter',
  '@fontsource/ibm-plex-mono',
  '@fontsource/barlow-condensed',
]
  .map((p) => p + '\n' + file('node_modules/' + p + '/LICENSE'))
  .join('\n\n')
writeFileSync('docs/NOTICE.txt', licenses)
html = html.replace(
  '</body>',
  () => '<script type="text/plain" id="licenses">' + licenses + '</script></body>',
)
if (html.includes('src="./assets/') || html.includes('href="./assets/') || !html.includes('data:font/woff2'))
  throw new Error('Portable bundling failed')
writeFileSync('GRADER-X.html', html)
