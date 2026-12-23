const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForSelector('#stage[data-view="Winter-0"]')
 await p.click('#expand')
 await p.click('#forecast')
 await p.click('[data-name=Downpour]')
 await p.click('#closeWeather')
 await p.click('#autoplay')
 for(const i of [1,2,3,4,0]){
  await p.waitForSelector('#stage[data-view="Rainy-'+i+'"]',{timeout:35000})
  console.log('Rainy',i)
  assert(await p.locator('body').evaluate(b=>b.classList.contains('moving')))
  if(i===1){
    await p.waitForTimeout(1200)
    await p.screenshot({path:'proof-autoplay.jpg'})
  }
  await p.waitForSelector('body:not(.moving)',{state:'attached'})
  assert.equal(await p.inputValue('#intensity'),'100')
  assert.equal(await p.getAttribute('[data-name=Downpour]','aria-pressed'),'true')
 }
 await p.mouse.move(450,270)
 await p.click('#autoplay')
 assert.equal(await p.getAttribute('#autoplay','aria-pressed'),'false')
 assert.deepEqual(errors,[])
 console.log('Full loop passed')
 }finally{await browser.close()}
})()
