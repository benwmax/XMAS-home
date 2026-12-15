const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')

;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try {
   const page=await browser.newPage({viewport:{width:1152,height:768}})
   const errors=[]
   page.on('pageerror', e=>errors.push(e.message))
   page.on('console', m=>{if(m.type()==='error')errors.push(m.text())})
   await page.addInitScript(()=>{
     const original=WebGL2RenderingContext.prototype.texSubImage2D
     window.framesUploaded=[]
     WebGL2RenderingContext.prototype.texSubImage2D=function(...args){
       const photo=args.at(-1)
       if(photo instanceof HTMLImageElement)
         window.framesUploaded.push([photo.naturalWidth,photo.naturalHeight])
       return original.apply(this,args)
     }
   })
   await page.goto(pathToFileURL(process.cwd()+'/Briarbend.html').href)
   for(const name of ['Winter','Spring','Summer','Fall','Rainy']){
     if(name!=='Winter'){
       await page.click('#forecast')
       await page.click('[data-name="'+name+'"]')
       await page.click('#closeWeather')
     }
     for(let i=0;i<5;i++){
       await page.locator('#locations [aria-current]').nth(i).click()
       await page.waitForSelector('#stage[data-view="'+name+'-'+i+'"]',{timeout:6000})
       await page.waitForTimeout(840)
       const size=await page.evaluate(()=>window.framesUploaded.at(-1))
       assert.deepEqual(size,[1536,1024],name+' '+i)
     }
     console.log(name,'all five stops loaded')
   }
   const uploads=await page.evaluate(()=>window.framesUploaded)
   assert(uploads.length>=25)
   for(const size of uploads)assert.deepEqual(size,[1536,1024])
   assert.deepEqual(errors,[])
   console.log('Verified',uploads.length,'full-size texture uploads')
 }finally{await browser.close()}
})()
