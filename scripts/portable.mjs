import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

// Keep the normal split build for hosting. Make a second, self-contained page for local use.
const { output } = await build({
  configFile: false,
  base: './',
  plugins: [react()],
  logLevel: 'error',
  build: {
    write: false,
    assetsInlineLimit: 2_000_000,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const scripts = output.filter((entry) => entry.type === 'chunk')
const css = output.find((entry) => entry.fileName.endsWith('.css'))
if (scripts.length !== 1 || !css) throw new Error('Expected one script and one stylesheet')
const icon = 'data:image/svg+xml;base64,' + (await readFile('public/mark.svg')).toString('base64')
const licenses = await Promise.all(
  ['react', 'react-dom', 'scheduler', 'three', '@fontsource-variable/onest'].map(
    async (pkg) => pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
  ),
)
const notices =
  licenses.join('\n\n') + '\n\nGSAP 3.15.0 © GreenSock. https://gsap.com/standard-license/'
const js = scripts[0].code.replaceAll(/<\/script/gi, '<\\/script')
const html = (await readFile('index.html', 'utf8'))
  .replace(/<link rel="preload" as="image" [^>]+>/g, '')
  .replace('</head>', () => '<style>' + css.source + '</style>\n</head>')
  .replace(
    /<script type="module" src="[^"]+"><\/script>/,
    () => '<script type="module">' + js + '</script>',
  )
  .replaceAll('./mark.svg', icon)
  .replace(
    '</body>',
    () => '<script type="text/plain" id="licenses">' + notices + '</script>\n</body>',
  )
await writeFile('dist/CHUNK.html', html)
await writeFile('dist/LICENSES.txt', notices)
console.log('Portable version ready at dist/CHUNK.html')
