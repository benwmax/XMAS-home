const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await page.click('#forecast')
 await page.click('[data-name=Downpour]')
 await page.click('#closeWeather')
 await page.click('#cast')
 await page.waitForSelector('video')
 assert.equal(await page.inputValue('#weather'),'downpour')
 const uhd=await page.inputValue('#quality')==='4k'
 for(const name of await page.locator('#weather option').evaluateAll(opts=>opts.map(o=>o.value))){
   await page.selectOption('#weather',name)
   await page.waitForFunction(name=>{
    const v=document.querySelector('video')
    return v.currentSrc.endsWith('/'+name+'.mp4')&&v.readyState>=2&&v.currentTime>0
   },name,{timeout:8000})
   const meta=await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.loop])
   assert.deepEqual(meta,uhd?[3840,2160,100,true]:[1536,864,100,true])
   console.log(name,meta)
 }
 await page.screenshot({path:'proof-player.jpg'})
 const alternative=uhd?'hd':'4k'
 await page.selectOption('#quality',alternative)
 // On machines without HEVC, requesting UHD must recover to playable HD.
 await page.waitForFunction(()=>document.querySelector('#quality').value==='hd'&&
  document.querySelector('video').videoWidth===1536)
 await page.setViewportSize({width:844,height:390})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.click('#back')
 await page.waitForSelector('#stage[data-view="Rainy-0"]')
 await page.click('#weather')
 await page.click('#cast')
 await page.waitForSelector('video')
 assert.equal(await page.inputValue('#weather'),'still-rainy')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
