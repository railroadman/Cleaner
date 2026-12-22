const fs = require('node:fs')
const path = require('node:path')
const modules = path.resolve(process.env.CLEANER_MODULES || 'node_modules')
const esbuild = require(path.join(modules, 'esbuild'))
const js = esbuild.buildSync({
  entryPoints: ['src/game.js'], nodePaths: [modules], bundle:true, minify:true,
  write:false, format:'iife', target:'es2020'
}).outputFiles[0].text
const license = fs.readFileSync(path.join(modules,'three/LICENSE'),'utf8')
const score = fs.readFileSync('src/meanwhile.mp3').toString('base64')
const html = fs.readFileSync('src/page.html','utf8').replace('<!--music-->',score).replace('<!--bundle-->',()=>'<script>/*\n'+license+'*/\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('index.html',html)
