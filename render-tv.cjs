const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {chromium}=require('playwright')
const presets=['winter','rainy','spring','summer','fall','blizzard','downpour','still-winter','still-rainy']
async function main(){
 await require('./build.cjs')(true)
 fs.mkdirSync('tv',{recursive:true})
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const preset of process.argv.length>2?process.argv.slice(2):presets){
  if(!presets.includes(preset))throw Error('Invalid preset')
  const page=await browser.newPage({viewport:{width:1536,height:864},reducedMotion:'no-preference'})
  page.on('pageerror',console.error)
  const raw='tv/'+preset+'.h264'
  fs.writeFileSync(raw,'')
  await page.exposeFunction('appendVideo',s=>fs.appendFileSync(raw,Buffer.from(s,'base64')))
  await page.goto(pathToFileURL(process.cwd()+'/export-temp.html').href)
  console.time(preset)
  const count=await page.evaluate(async name=>{
   const canvas=document.querySelector('#stage')
   const choice=name.replace('still-','')
   document.querySelector('[data-name="'+choice[0].toUpperCase()+choice.slice(1)+'"]').click()
   if(name.startsWith('still-')){
    const slider=document.querySelector('#intensity')
    slider.value=0;slider.dispatchEvent(new Event('input'))
   }
   let failure,frames=0
   const writes=[]
   const encoder=new VideoEncoder({error:e=>failure=e,output:chunk=>{
    const bytes=new Uint8Array(chunk.byteLength)
    chunk.copyTo(bytes)
    let s=''
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
    writes.push(window.appendVideo(btoa(s)))
    frames++
   }})
   encoder.configure({codec:'avc1.640028',width:1536,height:864,framerate:24,
    bitrate:['blizzard','downpour'].includes(name)?5000000:3200000,
    avc:{format:'annexb'},latencyMode:'realtime'})
   for(let i=0;i<2400;i++){
    await window.drawTVFrame(i)
    if(failure)throw failure
    const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/24)})
    encoder.encode(f,{keyFrame:i%48===0})
    f.close()
    if(encoder.encodeQueueSize>4)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
   }
   await encoder.flush()
   await Promise.all(writes)
   encoder.close()
   return frames
  },preset)
  await page.close()
  if(count!==2400)throw Error('Encoded '+count+' frames')
  execFileSync('ffmpeg',['-v','error','-y','-r','24','-i',raw,'-c:v','copy','-movflags','+faststart','tv/'+preset+'.mp4'])
  fs.unlinkSync(raw)
  console.timeEnd(preset)
  console.log(fs.statSync('tv/'+preset+'.mp4').size)
 }
 }finally{await browser.close();fs.unlinkSync('export-temp.html')}
}
main().catch(e=>{console.error(e);process.exitCode=1})
