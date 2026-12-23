const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Briarbend.html').href,{waitUntil:'commit'})
 await p.waitForURL('**/index.html')
 await p.waitForSelector('#stage[data-view="Winter-0"]')
 await p.click('#expand')
 console.log('Fullscreen',await p.evaluate(()=>!!document.fullscreenElement))
 for(const [width,height] of [[1920,1080],[3840,2160],[844,390],[375,812],[320,640],[1280,720]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(()=>document.querySelector('#stage').clientHeight===innerHeight)
  const result=await p.evaluate(()=>{
   window.dispatchEvent(new Event('pointermove'))
   const [a,b,c,d]=['#forecast','.toolbar','#locations','#stage'].map(s=>document.querySelector(s).getBoundingClientRect())
   return [a.right<=b.left,b.right<=innerWidth,c.left>=0,c.right<=innerWidth,c.bottom<=innerHeight,d.width===Math.min(innerWidth,2*innerHeight),d.left===(innerWidth-d.width)/2]
  })
  console.log(width,result)
  assert(result.every(Boolean))
 }
 await p.waitForTimeout(4600)
 assert(await p.evaluate(()=>['#climate','.toolbar','#locations','#pins'].every(s=>getComputedStyle(document.querySelector(s)).opacity==='0')))
 await p.mouse.move(400,350)
 await p.click('#expand')
 await p.click('#free')
 await p.waitForSelector('#snow')
 assert(await p.isVisible('#expand'))
 assert(await p.isVisible('#return'))
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
