const fs = require('node:fs')
const sharp = require('sharp')
const esbuild = require('esbuild')

// Keep the source PNGs lossless. Package the 20 additional photographs at
// full pixel dimensions with high-quality 4:4:4 colour for the portable HTML.
const seasonalPhotos = {
  name: 'seasonal-photos',
  setup(build) {
    build.onLoad({filter: /[\\/]seasons[\\/].+\.png$/}, async ({path}) => {
      const photo = sharp(path)
      const {width, height} = await photo.metadata()
      if (width !== 1536 || height !== 1024)
        throw new Error('Expected a full 1536 x 1024 frame in ' + path)
      const bytes = await photo.jpeg({quality: 97, chromaSubsampling: '4:4:4'}).toBuffer()
      return {contents: 'data:image/jpeg;base64,' + bytes.toString('base64'), loader:'text'}
    })
  }
}
async function build(exporting=false) {
  const result = await esbuild.build({
    entryPoints:['entry.js'], loader:{'.jpg':'dataurl','.png':'dataurl'},
    define:{TV_EXPORT:String(exporting)},plugins:[seasonalPhotos], bundle:true, minify:true, write:false
  })
  const js = result.outputFiles[0].text
  const html = fs.readFileSync('shell.html','utf8').replace('/*scene*/',()=>js.replace(/<\/script/gi,'<\\/script'))
  fs.writeFileSync(exporting?'export-temp.html':'index.html',html)
}
module.exports=build
if(require.main===module)build().catch(err=>{console.error(err.message);process.exitCode=1})
