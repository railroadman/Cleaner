// node kitchen-viewer/build.cjs (set BLENDER if the executable isn't on PATH)
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { gzipSync } = require('node:zlib')
const { buildSync } = require('esbuild')
const root = path.join(__dirname, '..')
const lite = process.argv.includes('--lite')
const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cleaner-view-'))
const model = path.join(tmp, 'kitchen.glb')
try {
  if (lite) fs.copyFileSync(path.join(root,'assets/kitchen/Kitchen-Lite.glb'),model)
  else execFileSync(process.env.BLENDER || 'blender', [
    '-b', path.join(root, 'assets/kitchen/Kitchen.blend'), '--python-exit-code', '1',
    '--python', path.join(__dirname, 'export.py'), '--', model
  ], {stdio: ['ignore','pipe','inherit']})
  const js = buildSync({
    entryPoints:[path.join(__dirname, 'viewer.js')], bundle:true, minify:true,
    write:false, format:'iife', target:'es2020',
    define:{ KITCHEN_MODEL: JSON.stringify(gzipSync(fs.readFileSync(model)).toString('base64')) }
  }).outputFiles[0].text
  const license = fs.readFileSync(path.join(root,'node_modules/three/LICENSE'),'utf8')
  const html = fs.readFileSync(path.join(__dirname,'page.html'),'utf8')
    .replace('<!--viewer-->', () => '<script>/*\n'+license+'*/\n'+js.replace(/<\/script/gi, '<\\/script')+'</script>')
  if (lite) fs.writeFileSync(path.join(root,'kitchen-lite.html'),html.replace('Кухня · 3D','Кухня Lite · 3D').replace('<h1>Кухня</h1>','<h1>Кухня Lite</h1>'))
  else fs.writeFileSync(path.join(root,'kitchen.html'),html)
} finally {
  if (fs.existsSync(model)) fs.unlinkSync(model)
  fs.rmdirSync(tmp)
}
