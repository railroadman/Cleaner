// node poultry-viewer/build.cjs
const fs = require('node:fs')
const path = require('node:path')
const { buildSync } = require('esbuild')
const root = path.join(__dirname, '..')
const js = buildSync({
  entryPoints:[path.join(__dirname, 'viewer.js')], bundle:true, minify:true,
  write:false, format:'iife', target:'es2020'
}).outputFiles[0].text
const license = fs.readFileSync(path.join(root,'node_modules/three/LICENSE'),'utf8')
const html = fs.readFileSync(path.join(__dirname,'page.html'),'utf8')
  .replace('<!--viewer-->', () => '<script>/*\n'+license+'*/\n'+js.replace(/<\/script/gi, '<\\/script')+'</script>')
fs.writeFileSync(path.join(root,'birds.html'),html)
