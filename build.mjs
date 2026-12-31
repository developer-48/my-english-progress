import fs from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { records } from './src/sounds.js'
const req = createRequire(import.meta.url)
const lib = (p) => [...req.resolve.paths(p)].map((dir) => dir + '/' + p).find((dir) => fs.existsSync(dir))
const font = lib('@fontsource-variable/onest'),
  lucide = lib('lucide-static')
const read = (file) => fs.readFileSync(file, 'utf8')
const sheet = read(font + '/index.css')
  .split('/*')[0]
  .match(/@font-face[^}]+}/g)
  .filter((row) => /onest-(latin|cyrillic)-wght/.test(row))
  .map((rule) =>
    rule.replace(
      /url\(\.\/(.*?)\)/,
      (_, p) => 'url(data:font/woff2;base64,' + fs.readFileSync(font + '/' + p).toString('base64') + ')',
    ),
  )
  .join('\n')
const src = fs
  .readdirSync('src')
  .map((f) => read('src/' + f))
  .join(' ')
const names = JSON.parse(read(lucide + '/icon-nodes.json'))
const icons = Object.fromEntries(Object.entries(names).filter(([id]) => src.includes("'" + id + "'")))
const code = (
  await build({
    entryPoints: ['src/app.js'],
    bundle: true,
    format: 'iife',
    target: 'es2021',
    write: false,
    minify: true,
  })
).outputFiles[0].text
const licenses = read(font + '/LICENSE') + '\n' + read(lucide + '/LICENSE')
fs.writeFileSync('NOTICES.txt', licenses)
const sounds = records()
const voice = Object.fromEntries(
  Object.entries(sounds).map(([text, file]) => {
    const dest = 'voices/' + file + '.mp3'
    if (!fs.existsSync(dest)) throw Error('Missing ' + dest)
    return [text, dest]
  }),
)
const dataUrl = (path, type) => 'data:' + type + ';base64,' + fs.readFileSync(path).toString('base64')
// First encounters are available at first paint, even before a network preload can finish.
const starters = new Set(['hello-0', 'hello-2', 'hello-1', 'from-0', 'airport-0'])
const audioSources = (offline) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(voice).map(([text, path]) => [
        text,
        offline || starters.has(sounds[text]) ? dataUrl(path, 'audio/mpeg') : path + '?v=020',
      ]),
    ),
  )
const preview = `<meta property="og:type" content="website">
<meta property="og:title" content="Мой английский">
<meta property="og:description" content="Английский с нуля до A1, разговорный курс и фразы для поездок. Объяснения на русском.">
<meta property="og:image" content="https://developer-48.github.io/my-english-progress/media/preview.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Мой английский. От первых слов до A1. Лондонский автобус у Биг-Бена.">
<meta name="twitter:card" content="summary_large_image">`
const shell = (offline = false) => `<!DOCTYPE html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5f7fe"><meta name="color-scheme" content="light dark"><meta name="referrer" content="no-referrer">
<title>Мой английский</title>
<link rel="icon" type="image/svg+xml" href="${offline ? dataUrl('media/icon.svg', 'image/svg+xml') : 'media/icon.svg'}">
<link rel="apple-touch-icon" sizes="180x180" href="${offline ? dataUrl('media/icon.png', 'image/png') : 'media/icon.png'}">
${offline ? '' : preview}
<style>${sheet}\n${read('src/style.css')}</style>
</head><body><main id="app"><div class="loading" role="status">Открываем уроки…</div></main><div role="status" id="toast"></div><script>
const iconsData=${JSON.stringify(icons)},audioData=__SOUNDS__;
${code.replace(/<\/script/gi, '<\\/script')}</script><!--${licenses.replaceAll('--', '==')}--></body></html>`
fs.writeFileSync(
  'index.html',
  shell().replace('__SOUNDS__', () => audioSources(false)),
)
if (process.argv[2])
  fs.writeFileSync(
    process.argv[2],
    shell(true).replace('__SOUNDS__', () => audioSources(true)),
  )
console.log(Object.keys(voice).length, 'recordings')
