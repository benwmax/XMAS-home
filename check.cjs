const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1800,height:1200}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,300)))
let errors=[]; p.on('pageerror',e=>errors.push(e));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.goto(require('url').pathToFileURL(process.cwd()+'/Briarbend.html').href)

await p.waitForSelector('#stage')
await p.getByRole('button',{name:'Front yard',exact:true}).and(p.locator('[aria-current=step]')).waitFor({timeout:4000})
if(await p.locator('#arrival,#skip,#replay').count())throw Error('Unexpected intro controls')
await p.setViewportSize({width:1440,height:900})
await p.waitForTimeout(1300)
await p.screenshot({path:'Tour.jpg',quality:95})
await p.locator('#weather').click()
await p.locator('[aria-label="Resume snow"]').click()
await p.locator('#pins button').first().click()
await p.waitForTimeout(1450)
await p.mouse.move(980,420)
await p.mouse.wheel(0,-440)
await p.waitForTimeout(600)
await p.screenshot({path:'proof-zoom.jpg'})
await p.locator('#center').click()
await p.keyboard.press('ArrowRight')
await p.waitForTimeout(950)
await p.locator('#pins button').first().click()
await p.waitForTimeout(1650)
await p.screenshot({path:'Courtyard.jpg',quality:94})
await p.setViewportSize({width:390,height:844})
await p.keyboard.press('ArrowRight')
await p.waitForTimeout(1450)
await p.screenshot({path:'proof-mobile.jpg'})
await p.locator('#free').click()
await p.waitForSelector('#snow')
await p.setViewportSize({width:1800,height:1200})
await p.locator('#snow').click()
if(await p.locator('#snow').textContent()!=='Resume snow')throw Error('Pause failed')
await p.locator('#snow').click()
await p.mouse.move(850,350);await p.mouse.down();await p.mouse.move(940,400);await p.mouse.up()
await p.mouse.wheel(0,80)
await p.locator('button').first().click()
for(let i=0;i<3;i++){
if(i)await p.locator('button').nth(i).click({timeout:30000})
await p.waitForTimeout(1400)
await p.addStyleTag({content:'nav {transition:none!important;opacity:0!important}'})
await p.locator('canvas').screenshot({path:['Front','Pool','Above'][i]+'.jpg',quality:95,timeout:30000})
}
await p.locator('#return').click();await p.waitForSelector('#stage');if(errors.length)throw Error(errors.join());}finally{await browser.close()}
})()





