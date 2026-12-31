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
const shell = `<!DOCTYPE html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5f7fe"><meta name="color-scheme" content="light dark"><meta name="referrer" content="no-referrer">
<title>Мой английский</title><link rel="icon" href="data:,">
<style>${sheet}\n${read('src/style.css')}</style>
</head><body><main id="app"><div class="loading" role="status">Открываем уроки…</div></main><div role="status" id="toast"></div><script>
const iconsData=${JSON.stringify(icons)},audioData=__SOUNDS__;
${code.replace(/<\/script/gi, '<\\/script')}</script><!--${licenses.replaceAll('--', '==')}--></body></html>`
fs.writeFileSync(
  'index.html',
  shell.replace('__SOUNDS__', () => JSON.stringify(voice)),
)
if (process.argv[2])
  fs.writeFileSync(
    process.argv[2],
    shell.replace('__SOUNDS__', () =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(voice).map(([t, file]) => [
            t,
            'data:audio/mpeg;base64,' + fs.readFileSync(file).toString('base64'),
          ]),
        ),
      ),
    ),
  )
console.log(Object.keys(voice).length, 'recordings')
