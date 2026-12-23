const tv=document.getElementById('expand')
const root=document.documentElement
const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement
let lock
async function keepAwake(){
 if(!document.body.classList.contains('tv')||document.hidden){
   await lock?.release().catch(()=>{})
   return
 }
 if(!lock||lock.released){
   try{lock=await navigator.wakeLock?.request('screen')}catch{}
 }
}
function setTV(on){
 document.body.classList.toggle('tv',on)
 tv.setAttribute('aria-pressed',on)
 tv.title=on?'Exit TV mode':'TV mode for screen mirroring'
 tv.blur()
 keepAwake()
}
tv.onclick=async()=>{
 const on=!document.body.classList.contains('tv')
 setTV(on)
 try{
   if(on)await (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root)
   else if(fullscreen())await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)
 }catch{} // Keep the TV layout on devices without element fullscreen.
}
for(const event of ['fullscreenchange','webkitfullscreenchange']){
 document.addEventListener(event,()=>{if(!fullscreen())setTV(false)})
}
document.addEventListener('visibilitychange',keepAwake)
const cast=document.getElementById('cast')
if(location.hash==='#model'){
  const toolbar=tv.parentElement
  toolbar.replaceChildren(tv,cast,document.getElementById('return'))
  document.body.append(toolbar)
  document.querySelector('main').remove()
  document.querySelector('nav').hidden=false
  document.getElementById('return').hidden=false
  import('./scene.js')
}else import('./tour.js')
window.addEventListener('hashchange',()=>location.reload())
