const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1152,height:768}})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,450))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Briarbend.html').href)
 const select=async name=>{
 if(!await p.isVisible('#conditions'))await p.click('#forecast')
 await p.click('[data-name="'+name+'"]')
 assert.equal(await p.isVisible('#intensity'),['Rainy','Winter'].includes(name))
 }
 async function capture(name){
 await p.waitForTimeout(850)
 await p.screenshot({path:'proof-'+name+'.jpg',quality:92})
 }
 await select('Winter')
 await p.locator('#intensity').press('Home')
 assert.equal(await p.isVisible('#weather'),false)
 await select('Spring')
 await capture('spring')
 await select('Summer')
 await capture('summer')
 await select('Fall')
 await capture('fall')
 await select('Rainy')
 await p.locator('#intensity').press('End')
 await capture('rain')
 await select('Winter')
 assert.equal(await p.inputValue('#intensity'),'0')
 await select('Rainy')
 assert.equal(await p.inputValue('#intensity'),'100')
 await p.click('#closeWeather')
 for(const name of ['Porch','Side gate','Patio','Pool']){
 await p.getByRole('button',{name,exact:true}).last().click()
 await capture('rain'+name.replace(' ',''))
 }
 await p.click('#free')
 await p.waitForSelector('#snow')
 assert.equal(await p.textContent('#snow'),'Pause rain')
 for(const name of ['Rainy','Spring','Summer','Fall','Winter']){
 await select(name);await capture('orbit'+name)
 }
 await p.setViewportSize({width:375,height:760})
 await select('Rainy')
 await capture('mobile-weather')
 await p.click('#closeWeather')
 await p.click('#return')
 await p.waitForSelector('#locations button.active')
 await p.click('#forecast')
 assert.equal(await p.inputValue('#intensity'),'100')
 if(errors.length)throw Error(errors.join())
 console.log('Weather checks passed')
 }finally{await browser.close()}
})()
