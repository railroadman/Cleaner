const fs = require('node:fs')
const path = require('node:path')
const modules = path.resolve(process.env.CLEANER_MODULES || 'node_modules')
const esbuild = require(path.join(modules, 'esbuild'))
const languages = Object.fromEntries(fs.readdirSync('src/lang').filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),JSON.parse(fs.readFileSync('src/lang/'+f,'utf8'))]))
const js = esbuild.buildSync({
  entryPoints: ['src/game.js'], nodePaths: [modules], bundle:true, minify:true,
  write:false, format:'iife', target:'es2020', charset:'utf8', define:{LANGS:JSON.stringify(languages)}
}).outputFiles[0].text
const license = fs.readFileSync(path.join(modules,'three/LICENSE'),'utf8')
const score = fs.readFileSync('src/meanwhile.mp3').toString('base64')
const logo = fs.readFileSync('src/logo.webp').toString('base64')
const final = fs.readFileSync('src/final.webp').toString('base64')
const html = fs.readFileSync('src/page.html','utf8').replace('<!--music-->',score).replace('<!--logo-->',logo).replace('<!--final-->',final).replace('<!--bundle-->',()=>'<script>/*\n'+license+'*/\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('index.html',html)
