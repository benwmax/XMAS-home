const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1152,height:768}})
const errors=[]
page.on('pageerror',e=>errors.push(e))
page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
await page.goto(require('url').pathToFileURL(process.cwd()+'/Briarbend.html').href)
await page.click('#weather')
for(const view of ['Pool','Patio','Poolside']){
 if(view==='Poolside'){await page.click('#free');await page.click('#snow')}
 await page.getByRole('button',{name:view,exact:true}).first().click()
 await page.waitForTimeout(2100)
 await page.locator('canvas').first().screenshot({path:'proof-'+view+'.jpg'})
 const stats=await page.evaluate(async view=>{
 const canvas=document.querySelector('canvas')
 const aux=document.createElement('canvas')
 aux.width=canvas.width;aux.height=canvas.height
 const ctx=aux.getContext('2d')
 function capture(){
 ctx.drawImage(canvas,0,0)
 return ctx.getImageData(0,0,aux.width,aux.height).data}
 let a=capture()
 await new Promise(r=>setTimeout(r,560))
 let b=capture()
 function delta(x,y,w,h){
 let total=0
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
 let n=(j*aux.width+i)*4
 for(let k=n;k<n+3;k++)total+=Math.abs(a[k]-b[k])}
 return total/(w*h*3)}
 return {deck:view==="Pool"?delta(210,650,125,40):view==="Patio"?delta(920,660,170,55):delta(72,580,142,25),house:delta(300,180,240,95),water:view==='Pool'?delta(346,470,112,36):view==='Patio'?delta(105,550,315,100):delta(410,558,190,36),spa:view==='Pool'?delta(630,570,180,52):null}
 },view)
 console.log(view,stats)
 if(stats.water<.25||stats.house>.1||stats.deck>.1||stats.spa===0)errors.push(view+' motion check failed')
}
if(errors.length)throw Error(errors.join())
}finally{await browser.close()}
})()
