const fs=require('fs')
const js=require('esbuild').buildSync({entryPoints:['entry.js'],loader:{'.jpg':'dataurl','.png':'dataurl'},bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('Briarbend.html',fs.readFileSync('shell.html','utf8').replace('/*scene*/',()=>js.replace(/<\/script/gi,'<\\/script')) )
