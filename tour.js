import * as T from 'three'
import front from './tour/front.png'
import porch from './tour/porch.png'
import garden from './tour/garden.png'
import pool from './tour/pool.png'
import patio from './tour/patio.png'

// Coordinates in calibrated source frames, with distances in approximate meters.
const views=[
 ['Front yard',front,12,.756,.455,[[1,.419,.76],[2,.125,.75]]],
 ['Porch',porch,4,.732,.60,[[0,.621,.835],[2,.161,.687]]],
 ['Side gate',garden,9,.668,.636,[[3,.178,.65],[0,.876,.674]]],
 ['Pool',pool,12,.527,.49,[[4,.375,.535],[2,.915,.512]]],
 ['Patio',patio,8,.607,.48,[[3,.684,.714],[0,.181,.585]]]
]
const el=id=>document.getElementById(id)
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const chevron='M6 14l6-6 6 6'
el('center').innerHTML=icon('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0')
el('free').insertAdjacentHTML('afterbegin',icon('M12 2L3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10'))
const stage=el('stage'),still=el('still'),context=still.getContext('2d')
const renderer=new T.WebGLRenderer({canvas:stage,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.03,90)
const loader=new T.TextureLoader()
import {weatherPanel,precipitation} from './weather.js'
import frontSpring from './seasons/spring/front.png'
import porchSpring from './seasons/spring/porch.png'
import gardenSpring from './seasons/spring/garden.png'
import poolSpring from './seasons/spring/pool.png'
import patioSpring from './seasons/spring/patio.png'
import frontSummer from './seasons/summer/front.png'
import porchSummer from './seasons/summer/porch.png'
import gardenSummer from './seasons/summer/garden.png'
import poolSummer from './seasons/summer/pool.png'
import patioSummer from './seasons/summer/patio.png'
import frontFall from './seasons/fall/front.png'
import porchFall from './seasons/fall/porch.png'
import gardenFall from './seasons/fall/garden.png'
import poolFall from './seasons/fall/pool.png'
import patioFall from './seasons/fall/patio.png'
import frontRainy from './seasons/rainy/front.png'
import porchRainy from './seasons/rainy/porch.png'
import gardenRainy from './seasons/rainy/garden.png'
import poolRainy from './seasons/rainy/pool.png'
import patioRainy from './seasons/rainy/patio.png'
import {tourWater} from './water.js'
const frames={
  Winter:views.map(v=>v[1]),
  Spring:[frontSpring,porchSpring,gardenSpring,poolSpring,patioSpring],
  Summer:[frontSummer,porchSummer,gardenSummer,poolSummer,patioSummer],
  Fall:[frontFall,porchFall,gardenFall,poolFall,patioFall],
  Rainy:[frontRainy,porchRainy,gardenRainy,poolRainy,patioRainy]
}
const waterTime={value:0}
const surface=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial())
scene.add(surface)
let index=0, width,height,distance,extent,base,zoom=1,tx=0,ty=0,px=0,py=0,z=1,fade=1,ready=false
const clamp=T.MathUtils.clamp
const buttons=[]
function button(parent,label,content,action,className=''){
 const b=document.createElement('button')
 b.innerHTML=content;b.className=className;b.setAttribute('aria-label',label);b.onclick=()=>{action();b.blur()}
 parent.append(b);return b
}
const dock=el('locations')
button(dock,'Previous stop',icon('M15 6l-6 6 6 6'),()=>visit(index-1),'round')
views.forEach(([label],i)=>buttons.push(button(dock,label,label,()=>visit(i))))
button(dock,'Next stop',icon('M9 6l6 6-6 6'),()=>visit(index+1),'round')
let pins=[],pending
const autoplay=el('autoplay')
const holdMs=18000
let playing=false,advanceAt=0,outgoing=null
function restartHold(){advanceAt=performance.now()+holdMs}
autoplay.onclick=()=>{
 playing=!playing
 autoplay.setAttribute('aria-pressed',playing)
 autoplay.title=playing?'Stop autoplay':'Start autoplay'
 autoplay.querySelector('span').textContent=playing?'Playing':'Autoplay'
 autoplay.querySelector('path').setAttribute('d',playing?'M6 6h12v12H6Z':'M6 4l13 8-13 8Z')
 autoplay.blur()
 restartHold()
 show()
}
document.addEventListener('visibilitychange',restartHold)
function finishDissolve(){
 if(!outgoing)return
 outgoing.mesh.geometry.dispose()
 outgoing=null
 surface.material.opacity=1
 document.body.classList.remove('moving')
 restartHold()
}
function walk(to,u,v){
 clearTimeout(pending)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(to);return}
 document.body.classList.add('moving')
 zoom=Math.min(3.3,zoom*1.36)
 tx=(u-.5)*extent*1.5;ty=(.5-v)*extent
 constrain()
 pending=setTimeout(()=>visit(to),395)
}
function reset(){
 zoom=1
 tx=(views[index][4]-.5)*extent*1.5
 ty=(index===0?.028:0)*extent
 constrain()
}
function constrain(){
 const half=extent/(2*base*zoom)
 const dx=Math.max(0,extent*.75-half*camera.aspect)
 const dy=Math.max(0,extent*.5-half)
 tx=clamp(tx,-dx,dx);ty=clamp(ty,-dy,dy)
}
let offset=0
function size(){
 height=innerHeight
 // Limit vertical cropping on very wide phones and ultrawide displays.
 width=Math.min(innerWidth,2*height)
 offset=(innerWidth-width)/2
 stage.style.left=still.style.left=offset+'px'
 still.style.width=width+'px';still.style.height=height+'px'
 const ratio=Math.min(2,devicePixelRatio,Math.sqrt(8294400/(width*height)))
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
 if(stage.clientWidth!==width||stage.clientHeight!==height||!stage.style.width)renderer.setSize(width,height)
 camera.aspect=width/height
 base=Math.max(1,camera.aspect/1.5)*1.013
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(.52/base))
 camera.updateProjectionMatrix()
 reset();px=tx;py=ty;z=1
}
function visit(i,initial=false,automatic=false){
 finishDissolve()
 restartHold()
 clearTimeout(pending);i=(i+views.length)%views.length
 if(i===index&&!initial){document.body.classList.remove('moving');reset();return}
 if(automatic){
   // Keep both water surfaces animated while drawing precipitation only once.
   outgoing={mesh:surface.clone(),camera:camera.clone(),start:null}
   document.body.classList.add('moving')
 }else if(!initial){
 still.width=stage.width;still.height=stage.height;still.style.width=width+'px';still.style.height=height+'px'
 context.drawImage(stage,0,0);still.style.opacity=1;fade=0
 document.body.classList.add('moving')
 }
 index=i
 const [,url,d,floor]=views[i]
 distance=d;extent=d*1.04
 selectSurface()
 // Reproject the yard and walkway onto a receding ground plane, keeping
 // vertical architectural lines on the facade. The near ground receives snow.
 const g=new T.PlaneGeometry(1,1,120,160),p=g.attributes.position
 for(let j=0;j<p.count;j++){
 const x=p.getX(j),y=p.getY(j)
 const k=1/(1+Math.max(0,.5-y-floor)*(i===1?2.2:3.5))
 p.setXYZ(j,x*1.5*extent*k,y*extent*k,-d*k)
 }
 if(!outgoing)surface.geometry.dispose()
 surface.geometry=g
 buttons.forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-current',n===i?'step':'false')})
 el('pins').replaceChildren()
 pins=views[i][5].map(([to,u,v])=>{
 const target=views[to][0]
 const b=button(el('pins'),target,icon(chevron)+'<span>'+target+'</span>',()=>walk(to,u,v),'pin')
 const k=1/(1+Math.max(0,v-floor)*(i===1?2.2:3.5))
 return [b,new T.Vector3((u-.5)*extent*1.5*k,(.5-v)*extent*k,-distance*k)]
 })
 size()
 if(!initial&&!automatic)z=1.08
}
el('center').onclick=reset
const weatherFX=precipitation(scene)
let season='Winter'
// Retain only four decoded frames. Discard stale requests on rapid changes.
const recent=new Map()
let request=0
async function selectSurface(){
 const version=++request
 const i=index, selected=season, key=selected+'-'+i
 stage.dataset.loading=key
 let material=recent.get(key)
 if(!material){
   const texture=await loader.loadAsync(frames[selected][i])
   if(version!==request){texture.dispose();return}
   texture.colorSpace=T.SRGBColorSpace
   texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   material=i>=3?tourWater(i,texture,waterTime,weatherFX.impacts):new T.MeshBasicMaterial({map:texture})
   material.transparent=true
 }else recent.delete(key)
 recent.set(key,material)
 surface.material=material
 if(recent.size>4){
   const [oldest,unused]=recent.entries().next().value
   recent.delete(oldest)
   unused.map.dispose()
   unused.dispose()
 }
 stage.dataset.view=key
 delete stage.dataset.loading
}
let last=performance.now(),timeout
function show(){
 document.body.classList.remove('quiet')
 clearTimeout(timeout)
 timeout=setTimeout(()=>document.body.classList.add('quiet'),3900)
}
function render(t){
 const dt=Math.min(.09,(t-last)*.001);last=t
 waterTime.value+=dt
 if(stage.dataset.loading||!surface.material.map?.image)return
 const spring=1-Math.exp(-dt*(document.body.classList.contains('moving')?5:12))
 z+=(zoom-z)*spring;px+=(tx-px)*spring;py+=(ty-py)*spring
 const mag=Math.max(1,z)*base
 const half=extent*.5/mag
 const x=clamp(px,-extent*.75+half*camera.aspect,extent*.75-half*camera.aspect)
 const y=clamp(py,-extent*.5+half,extent*.5-half)
 // Combine a physical dolly with lens zoom so near surfaces stay in frame.
 const advance=.12*(1-1/Math.max(1,z))
 camera.position.set(0,0,-distance*advance)
 const f=distance*(1-advance)/half
 camera.projectionMatrix.makePerspective((x/half-camera.aspect)*camera.near/f,(x/half+camera.aspect)*camera.near/f,(y/half+1)*camera.near/f,(y/half-1)*camera.near/f,camera.near,camera.far)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 weatherFX.frame(dt,stage.height*f*.5)
 if(outgoing){
   outgoing.start??=t
   const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?400:2500
   const progress=Math.min(1,(t-outgoing.start)/duration)
   renderer.render(outgoing.mesh,outgoing.camera)
   renderer.clearDepth()
   renderer.autoClear=false
   surface.material.opacity=progress*progress*(3-2*progress)
   renderer.render(scene,camera)
   renderer.autoClear=true
   if(progress===1)finishDissolve()
 }else renderer.render(scene,camera)
 for(const [pin,at] of pins){
 const v=at.clone().project(camera)
 pin.style.left=offset+(1+v.x)*width*.5+'px';pin.style.top=(1-v.y)*height*.5+'px'
 pin.hidden=Math.abs(v.x)>.95||Math.abs(v.y)>.9
 }
 if(fade<1){
 fade=Math.min(1,fade+dt*1.65)
 still.style.opacity=1-fade*fade*(3-2*fade)
 if(fade===1)document.body.classList.remove('moving')
 }
 ready=true
 if(playing&&!document.hidden&&!outgoing&&fade===1&&t>=advanceAt&&
    !pointers.size&&el('conditions').hidden&&!document.body.classList.contains('moving')){
   visit(index+1,false,true)
 }
}
const pointers=new Map()
function zoomAt(ratio,x,y){
 let old=zoom;zoom=clamp(zoom*ratio,1,3.3)
 const delta=extent/base*(1/old-1/zoom)
 tx+=(x-innerWidth/2)*delta/height;ty-=(y-height/2)*delta/height
 constrain()
}
stage.onwheel=e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.deltaMode?.05:.0014)),e.clientX,e.clientY);show()}
stage.ondblclick=e=>zoom>1.12?reset():zoomAt(1.95,e.clientX,e.clientY)
stage.onpointerdown=e=>{
 restartHold()
 stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
}
stage.onpointermove=e=>{
 const old=pointers.get(e.pointerId)
 if(!old)return
 pointers.set(e.pointerId,e)
 if(pointers.size===2){
 const other=[...pointers.values()].find(v=>v.pointerId!==e.pointerId)
 const dist=v=>Math.hypot(v.clientX-other.clientX,v.clientY-other.clientY)
 zoomAt(dist(e)/Math.max(1,dist(old)),(other.clientX+e.clientX)/2,(other.clientY+e.clientY)/2)
 }else{
 const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
 if(zoom===1&&camera.aspect>=1.35&&Math.abs(dx)+Math.abs(dy)>0)zoomAt(1.23,innerWidth/2,height/2)
 tx-=dx*extent/(height*zoom*base);ty+=dy*extent/(height*zoom*base)
 constrain()
 }
}
stage.onlostpointercapture=e=>pointers.delete(e.pointerId)
window.onresize=size
window.onpointerdown=window.onpointermove=show
window.onkeydown=e=>{
 show()
 if(e.key==='ArrowRight')visit(index+1)
 if(e.key==='ArrowLeft')visit(index-1)
 if(e.target.type==='range')return
 if(e.key==='+'||e.key==='=')zoomAt(1.25,innerWidth/2,height/2)
 if(e.key==='-')zoomAt(.8,innerWidth/2,height/2)
 if(e.key==='Escape'||e.key==='0')reset()
 if(e.code==='Space'&&e.target===document.body&&!el('weather').hidden){e.preventDefault();el('weather').click()}
}
weatherPanel(settings=>{
 weatherFX.set(settings)
 restartHold()
 if(settings.changed){finishDissolve();season=settings.name;if(distance)selectSurface()}
})
visit(0,true)
if(TV_EXPORT){
 window.drawTVFrame=async n=>{
   if(n===0)last=-1000/24
   if(n%480===420)visit(index+1,false,true)
   while(stage.dataset.loading)await new Promise(resolve=>setTimeout(resolve,5))
   render(n*1000/24)
 }
}else{
 show();renderer.setAnimationLoop(render)
}
