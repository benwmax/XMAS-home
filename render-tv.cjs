const fs=require('node:fs')
const http=require('node:http')
const {randomUUID}=require('node:crypto')
const run=require('node:util').promisify(require('node:child_process').execFile)
const {chromium}=require('playwright')
const sharp=require('sharp')
const presets=['winter','rainy','spring','summer','fall','blizzard','downpour','still-winter','still-rainy']
const token='/'+randomUUID()+'/'
let raw
// Keep the high-bitrate intermediate on the render machine. Only serve tour assets.
const server=http.createServer(async(req,res)=>{
 try{
  if(req.url.startsWith(token)){
   const file=req.url.slice(token.length)
   if(file==='frames'&&req.method==='POST'&&req.headers['x-render']==='1'){
    for await(const chunk of req)fs.appendFileSync(raw,chunk)
    return res.end('OK')
   }
   if(!file){
    res.setHeader('Content-Type','text/html')
    return fs.createReadStream('export-temp.html').pipe(res)
   }
   if(/^(tour|seasons\/(spring|summer|fall|rainy))\/(front|porch|pool|patio|garden)\.png$/.test(file)){
    const data=await sharp(file).resize(3840,2560,{kernel:'lanczos3'})
      .sharpen({sigma:1.25,m1:0.45,m2:0.9}).png({compressionLevel:1}).toBuffer()
    res.setHeader('Content-Type','image/png')
    res.setHeader('Cache-Control','private,max-age=3600')
    return res.end(data)
   }
  }
  res.writeHead(404).end()
 }catch(e){console.error(e);res.writeHead(500).end()}
})
async function encode(name,source){
 const storm=['blizzard','downpour'].includes(name)
 const wet=['winter','rainy'].includes(name)
 const rate=storm?7100:wet?6200:3600
 const file='tv/4k/'+name+'.mp4'
 await run('ffmpeg',['-v','error','-y','-r','24','-i',source,'-vf','scale=in_range=auto:out_range=tv:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-c:v','hevc_nvenc','-preset','p6','-tune','hq','-multipass','fullres',
  '-rc','vbr','-b:v',rate+'k','-maxrate',rate*2+'k','-bufsize',rate*2+'k',
  '-rc-lookahead','32','-spatial-aq','1','-aq-strength','6','-bf','3','-g','96',
  '-tag:v','hvc1','-movflags','+faststart',file])
 console.log(file,fs.statSync(file).size)
 const limit=storm?3500:wet?2800:1800
 await run('ffmpeg',['-v','error','-y','-r','24','-i',source,
  '-vf','scale=1536:864:flags=lanczos:out_range=tv,format=yuv420p',
  '-c:v','libx264','-threads','5','-preset','veryfast','-crf','19',
  '-maxrate',limit+'k','-bufsize','5000k','-movflags','+faststart','tv/'+name+'.mp4'])
 if(!process.env.KEEP_MASTER)fs.unlinkSync(source)
 console.timeEnd(name)
}
async function main(){
 await require('./build.cjs')(true)
 fs.mkdirSync('tv/4k',{recursive:true})
 const browser=await chromium.launch({channel:'msedge'})
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const jobs=[]
 for(const preset of process.argv.length>2?process.argv.slice(2):presets){
  if(!presets.includes(preset))throw Error('Invalid preset')
  const page=await browser.newPage({viewport:{width:3840,height:2160},reducedMotion:'no-preference'})
  page.on('pageerror',console.error)
  raw='tv/'+preset+'.h264'
  fs.writeFileSync(raw,'')
  await page.goto('http://127.0.0.1:'+server.address().port+token)
  console.time(preset)
  const count=await page.evaluate(async name=>{
   const canvas=document.querySelector('#stage')
   const choice=name.replace('still-','')
   document.querySelector('[data-name="'+choice[0].toUpperCase()+choice.slice(1)+'"]').click()
   if(name.startsWith('still-')){
    const slider=document.querySelector('#intensity')
    slider.value=0;slider.dispatchEvent(new Event('input'))
   }
   if(canvas.width!==3840||canvas.height!==2160)throw Error('Unexpected render dimensions')
   let failure,frames=0,chunks=[],writes=Promise.resolve()
   function send(){
    const body=new Blob(chunks)
    chunks=[]
    writes=writes.then(async()=>{
     const r=await fetch('frames',{method:'POST',headers:{'X-Render':'1'},body})
     if(!r.ok)throw Error('Frame upload failed')
    })
   }
   const encoder=new VideoEncoder({error:e=>failure=e,output:chunk=>{
    const bytes=new Uint8Array(chunk.byteLength)
    chunk.copyTo(bytes)
    chunks.push(bytes)
    if(chunks.length===24)send()
    frames++
   }})
   encoder.configure({codec:'avc1.640033',width:3840,height:2160,framerate:24,
    bitrate:64000000,avc:{format:'annexb'},latencyMode:'realtime'})
   for(let i=0;i<2400;i++){
    await window.drawTVFrame(i)
    if(failure)throw failure
    const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/24)})
    encoder.encode(f,{keyFrame:i%96===0})
    f.close()
    if(encoder.encodeQueueSize>4)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
   }
   await encoder.flush()
   if(chunks.length)send()
   await writes
   encoder.close()
   return frames
  },preset)
  await page.close()
  if(count!==2400)throw Error('Encoded '+count+' frames')
  console.timeLog(preset,'rendered')
  if(jobs.length===2)await jobs.shift()
  jobs.push(encode(preset,raw).catch(e=>{console.error(e);process.exitCode=1}))
 }
 await Promise.all(jobs)
 }finally{server.close();await browser.close();fs.unlinkSync('export-temp.html')}
}
main().catch(e=>{console.error(e);process.exitCode=1})
