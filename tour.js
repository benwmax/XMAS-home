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
el('expand').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
el('free').insertAdjacentHTML('afterbegin',icon('M12 2L3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10'))
el('expand').hidden=!document.fullscreenEnabled
el('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const stage=el('stage'),still=el('still'),context=still.getContext('2d')
const renderer=new T.WebGLRenderer({canvas:stage,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.03,90)
const loader=new T.TextureLoader()
const maps=views.map(v=>{
const map=loader.load(v[1]);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map})
import {tourWater} from './water.js'
const waterTime={value:0}
const surfaces=maps.map((map,i)=>i>=3?tourWater(i,map,waterTime):new T.MeshBasicMaterial({map}))
const surface=new T.Mesh(new T.PlaneGeometry(),surfaces[0])
scene.add(surface)
let index=0, width,height,distance,extent,base,zoom=1,tx=0,ty=0,px=0,py=0,z=1,paused=false,clock=0,fade=1,ready=false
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
function size(){
 width=innerWidth;height=innerHeight
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.setSize(width,height)
 camera.aspect=width/height
 base=Math.max(1,camera.aspect/1.5)*1.013
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(.52/base))
 camera.updateProjectionMatrix()
 reset();px=tx;py=ty;z=1
}
function visit(i,initial=false){
 clearTimeout(pending);i=(i+views.length)%views.length
 if(i===index&&!initial){document.body.classList.remove('moving');reset();return}
 if(!initial){
 still.width=stage.width;still.height=stage.height;still.style.width=width+'px';still.style.height=height+'px'
 context.drawImage(stage,0,0);still.style.opacity=1;fade=0
 document.body.classList.add('moving')
 }
 index=i
 const [,url,d,floor]=views[i]
 distance=d;extent=d*1.04
 surface.material=surfaces[i]
 // Reproject the yard and walkway onto a receding ground plane, keeping
 // vertical architectural lines on the facade. The near ground receives snow.
 const g=new T.PlaneGeometry(1,1,120,160),p=g.attributes.position
 for(let j=0;j<p.count;j++){
 const x=p.getX(j),y=p.getY(j)
 const k=1/(1+Math.max(0,.5-y-floor)*(i===1?2.2:3.5))
 p.setXYZ(j,x*1.5*extent*k,y*extent*k,-d*k)
 }
 surface.geometry.dispose();surface.geometry=g
 buttons.forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-current',n===i?'step':'false')})
 el('pins').replaceChildren()
 pins=views[i][5].map(([to,u,v])=>{
 const target=views[to][0]
 const b=button(el('pins'),target,icon(chevron)+'<span>'+target+'</span>',()=>walk(to,u,v),'pin')
 const k=1/(1+Math.max(0,v-floor)*(i===1?2.2:3.5))
 return [b,new T.Vector3((u-.5)*extent*1.5*k,(.5-v)*extent*k,-distance*k)]
 })
 size()
 if(!initial)z=1.08
}
el('center').onclick=reset
function weather(){
 const b=el('weather')
 b.title=paused?'Resume snow':'Pause snow';b.setAttribute('aria-label',b.title)
 b.innerHTML=icon(paused?'M6 4l14 8-14 8z':'M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4')
}
weather();el('weather').onclick=()=>{paused=!paused;weather();el('weather').blur()}
// Real world particles with aerodynamic drift and lens defocus near the camera.
const snowGeo=new T.BufferGeometry(),data=[]
for(let i=0;i<6700;i++)data.push(Math.random()*24-12,Math.random()*16-8,-.8-Math.random()*12)
snowGeo.setAttribute('position',new T.Float32BufferAttribute(data,3))
const uniforms={time:{value:0},focal:{value:1}}
const snowMat=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,
vertexShader:`
uniform float time,focal;
varying float alpha,blur;
void main(){
 vec3 p=position;
 float r=fract(position.x*84.33+position.z*4.65);
 p.y=mod(p.y+8.-time*(.43+.69*r),16.)-8.;
 p.x+=.48*sin(p.z+time*.55)+.18*sin(p.y*1.44+time*.95+r*24.);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float d=max(.23,-mv.z);
 gl_Position=projectionMatrix*mv;
 blur=1.-smoothstep(.34,3.3,d);
 float size=focal*(.012+r*r*.021+.019*blur)/d;
 gl_PointSize=clamp(size,1.,34.);
 alpha=(.36+.53*r)*smoothstep(.2,1.45,d)*(1.-.75*blur);
}`,
fragmentShader:`
varying float alpha,blur;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 q.x*=1.35-.35*blur;
 float a=1.-smoothstep(.12,.99,length(q));
 gl_FragColor=vec4(.94,.965,1.,alpha*a);
}`})
const falling=new T.Points(snowGeo,snowMat);falling.frustumCulled=false;scene.add(falling)

let last=performance.now(),timeout
function show(){
 document.body.classList.remove('quiet')
 clearTimeout(timeout)
 timeout=setTimeout(()=>document.body.classList.add('quiet'),3900)
}
function render(t){
 const dt=Math.min(.09,(t-last)*.001);last=t
 waterTime.value+=dt
 if(!paused)clock+=dt
 if(!maps[index].image)return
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
 uniforms.time.value=clock;uniforms.focal.value=stage.height*f*.5
 renderer.render(scene,camera)
 for(const [pin,at] of pins){
 const v=at.clone().project(camera)
 pin.style.left=(1+v.x)*width*.5+'px';pin.style.top=(1-v.y)*height*.5+'px'
 pin.hidden=Math.abs(v.x)>.95||Math.abs(v.y)>.9
 }
 if(fade<1){
 fade=Math.min(1,fade+dt*1.65)
 still.style.opacity=1-fade*fade*(3-2*fade)
 if(fade===1)document.body.classList.remove('moving')
 }
 ready=true
}
const pointers=new Map()
function zoomAt(ratio,x,y){
 let old=zoom;zoom=clamp(zoom*ratio,1,3.3)
 const delta=extent/base*(1/old-1/zoom)
 tx+=(x-width/2)*delta/height;ty-=(y-height/2)*delta/height
 constrain()
}
stage.onwheel=e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.deltaMode?.05:.0014)),e.clientX,e.clientY);show()}
stage.ondblclick=e=>zoom>1.12?reset():zoomAt(1.95,e.clientX,e.clientY)
stage.onpointerdown=e=>{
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
 if(zoom===1&&camera.aspect>=1.35&&Math.abs(dx)+Math.abs(dy)>0)zoomAt(1.23,width/2,height/2)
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
 if(e.key==='+'||e.key==='=')zoomAt(1.25,width/2,height/2)
 if(e.key==='-')zoomAt(.8,width/2,height/2)
 if(e.key==='Escape'||e.key==='0')reset()
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();el('weather').click()}
}
visit(0,true);show();renderer.setAnimationLoop(render)

