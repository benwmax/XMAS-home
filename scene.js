import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {weatherPanel,precipitation} from './weather.js'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.14,140), renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement)
const controls=new OrbitControls(camera,renderer.domElement)
controls.maxPolarAngle=Math.PI*.494
controls.minDistance=3;controls.maxDistance=48;controls.enableDamping=true
const V=(...p)=>new T.Vector3(...p),pi=Math.PI,{sin,cos}=Math
let seed=4108
function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
scene.fog=new T.FogExp2(0x758ba7,.011)
const ambient=new T.HemisphereLight(0x91b6e3,0x937872,.85)
scene.add(ambient)
const winterLayer=new T.Group(),summerLayer=new T.Group(),springLayer=new T.Group()
scene.add(winterLayer,summerLayer,springLayer)
let layer=scene
const skyMode={value:0}
const sun=new T.DirectionalLight(0xc2dcff,1.08)
sun.position.set(9,16,-10);scene.add(sun);sun.shadow.intensity=.77
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
sun.shadow.radius=3.5
sun.shadow.normalBias=.024
sun.shadow.bias=-.00018
Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-22,top:22,near:.1,far:60})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
function mesh(g,m){let o=new T.Mesh(g,m);scene.add(o);return o}
const sky=mesh(new T.SphereGeometry(105,48,32),new T.ShaderMaterial({uniforms:{mode:skyMode},side:T.BackSide,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;
uniform int mode;
float hash(vec2 p){return fract(sin(dot(mod(p,100.),vec2(13.38,87.11)))*4121.1);}
float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0.,1)),hash(i+1.),f.x),f.y);}
void main(){
vec3 n=normalize(v);
float d=distance(n,normalize(vec3(.475,.358,-1.)));
vec2 u=n.xz*2.4/(.18+max(n.y,0.));
float a=0.,w=.54;
for(int i=0;i<7;i++){a+=w*cloud(u);u=mat2(1.7,-1.2,1.2,1.7)*u;w*=.53;}
vec3 col=mix(vec3(.56,.59,.66),vec3(.025,.066,.136),smoothstep(-.11,.45,n.y));
col+=vec3(.204,.213,.235)*(a-.54);
col+=vec3(.94,.88,.72)*((1.-smoothstep(.014,.015,d))*.85+.4*exp(-d*27.)+.18*exp(-d*6.))*(1.4-a);
if(mode>0){
 float h=smoothstep(-.07,.46,n.y);
 col=mix(vec3(.89,.94,1.),vec3(.14,.55,.93),h);
 if(mode==3)col=mix(vec3(1.,.76,.49),vec3(.30,.57,.8),h);
 col=mix(col,vec3(1.),smoothstep(.56,.91,a)*.75);
 if(mode==4)col=mix(vec3(.34,.43,.51),vec3(.08,.15,.25),h)+.42*(a-.53);
}
gl_FragColor=vec4(col,1.);}`}))
function texture(draw,size=512){
let c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m}
import brickColor from './maps/red_brick_03_diff.jpg'
import brickNormal from './maps/red_brick_03_nor_gl.jpg'
import woodColor from './maps/bark_willow_diff.jpg'
import woodNormal from './maps/bark_willow_nor_gl.jpg'
import iceNormal from './maps/snow_02_nor_gl.jpg'
const loader=new T.TextureLoader()
function scan(url,color=false){
let map=loader.load(url)
map.wrapT=map.wrapS=T.RepeatWrapping;map.anisotropy=8
if(color)map.colorSpace=T.SRGBColorSpace
return map}
const bricks=scan(brickColor,true)
const bark=new T.MeshStandardMaterial({map:scan(woodColor,true),normalMap:scan(woodNormal),roughness:1})
const powder=new T.MeshStandardMaterial({normalMap:scan(iceNormal),normalScale:new T.Vector2(.28,.28),roughness:.83,side:T.DoubleSide})
const grain=texture((c,s)=>{let pix=c.createImageData(s,s)
for(let i=0;i<pix.data.length;i+=4){pix.data[i]=pix.data[i+1]=pix.data[i+2]=rand()*255;pix.data[i+3]=255}
c.putImageData(pix,0,0)})
grain.colorSpace=T.NoColorSpace
const snowfield=powder.clone()
snowfield.bumpMap=grain;snowfield.bumpScale=.006
function room(style){
return texture((c,s)=>{
const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
function glow(x,y,r,col){
let g=c.createRadialGradient(x,y,0,x,y,r)
g.addColorStop(0,col);g.addColorStop(1,'#f4832000');rect(x-r,y-r,2*r,2*r,g)}
const g=c.createLinearGradient(0,0,0,512)
;['#542611','#d78036','#f4ae5c','#64361e'].forEach((a,i)=>g.addColorStop(i/3,a))
rect(0,0,s,s,g)
rect(0,0,512,49,'#582911aa')
for(let i=0;i<4;i++)rect(0,49+i*4,s,3,i%2?'#69351d':'#ffcca0')
let x=style%2?174:347
glow(x,271,318,'#fff8c5')
rect(502-x,145,106,146,'#672d1d')
rect(507-x,151,96,134,'#c6803d')
rect(515-x,159,80,118,'#53322a')
rect(0,449,512,63,'#39201b')
rect(18,411,455,11,'#552819')
if(style===0){
for(let i=0;i<2500;i++){
let k=rand(),y=55+432*k,u=260+(rand()-.5)*362*k
rect(u,y,4+rand()*19,4+rand()*21,'#182523bc')}
for(let i=0;i<176;i++){
let k=rand(),y=60+409*k,u=255+sin(k*42)*153*k+(rand()-.5)*88*k
glow(u,y,19,'#ffb83d');rect(u,y,4,4,'#fff6b8')}
glow(261,63,52,'#fff4b4')
}else{
rect(x-3,298,6,115,'#3d2217')
c.beginPath();c.moveTo(x-54,306);c.lineTo(x-29,233);c.lineTo(x+29,233);c.lineTo(x+54,306);c.fillStyle='#fff1b5';c.fill()
glow(x,283,154,'#fff192')
}
c.filter='blur(4px)';c.drawImage(c.canvas,0,0);c.filter='none'
for(let u=0;u<512;u++){
let edge=Math.min(u,511-u),f=.54+.24*cos(.14*u)+.15*sin(.23*u)
if(edge<80+style*16)rect(u,0,1,512,'rgba(89,33,12,'+f+')')
else if(style!==0)rect(u,0,1,512,'rgba(255,195,110,'+f*.24+')')}
if(style===2)for(let i=0;i<512;i+=9)rect(0,i,512,3,'#56210768')
for(let i=0;i<4700;i++)rect(rand()*512,rand()*512,1,2,'#fff9c326')
})}
const rooms=[0,1,2,3].map(i=>new T.MeshBasicMaterial({map:room(i),side:T.DoubleSide}))
const radial=texture((c,s)=>{let g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'white');g.addColorStop(.42,'#ffffff77');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,s,s)},128)
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),stick=new T.CylinderGeometry(1,1,1,7),taper=new T.CylinderGeometry(.55,1,1,7),quad=new T.PlaneGeometry()
const lit=new T.MeshLambertMaterial({side:T.DoubleSide}),wall=new T.MeshStandardMaterial({map:bricks,color:0xffddbc,normalMap:scan(brickNormal),normalScale:new T.Vector2(.72,.72),roughness:.88,side:T.DoubleSide}),glass=rooms[1],bright=new T.MeshBasicMaterial(),shadow=new T.MeshBasicMaterial({map:radial,transparent:true,opacity:.68,depthWrite:false}),shine=new T.MeshBasicMaterial({map:radial,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
let batches=new Map(),temp=new T.Object3D()
function put(g,m,c,x,y,z,w,h,d,rot=0){
temp.position.set(x,y,z);temp.scale.set(w,h,d)
if(typeof rot==='number')temp.rotation.set(0,rot,0)
else temp.quaternion.copy(rot)
temp.updateMatrix()
const group=(c===snow&&m===lit||c===0xcad8e6||c===0xadccea||c===red||c===gold||m===shine)?winterLayer:layer
let k=g.uuid+m.uuid+group.uuid
if(!batches.has(k))batches.set(k,{g,m,group,list:[]})
batches.get(k).list.push([temp.matrix.clone(),new T.Color(c)])}
const snow=0xe3edff,trim=0xe0d8c9,wood=0x4a2d29,green=0x124638,gold=0xffb83f,red=0xed182d
function box(x,y,z,w,h,d,c=trim,a=0,m=lit){put(cube,m,c,x,y,z,w,h,d,a)}
function blob(x,y,z,w,h,d,c=snow,m=lit){put(ball,m,c,x,y,z,w,h,d)}
function rod(a,b,r,c=trim,g=stick){let p=V(...a),q=V(...b),mid=p.clone().lerp(q,.5)
put(g,c===wood&&r>.027?bark:lit,c===wood&&r>.027?0xffffff:c,...mid.toArray(),r,p.distanceTo(q),r,new T.Quaternion().setFromUnitVectors(V(0,1,0),q.sub(p).normalize()))}
function spot(x,z,w,d,y=.023,c=0x13233f,m=shadow){put(quad,m,c,x,y,z,w,d,1,new T.Quaternion().setFromAxisAngle(V(1,0,0),-pi/2))}
function face(points,m=wall,c=0xffffff,uv){
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
g.setAttribute('uv',new T.Float32BufferAttribute(uv||points.flatMap(([x,y,z])=>[(x+z)/1.36,y/1.36]),2))
g.setIndex(points.length===4?[0,1,2,0,2,3]:[0,1,2]);g.computeVertexNormals()
if(c===snow){m=powder;g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[x/3,z/3]),2))}
put(g,m,c,0,0,0,1,1,1)}
function block(x,z,w,d,h){
let g=cube.clone(),p=g.attributes.position,u=g.attributes.uv
for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)*w+p.getZ(i)*d)/1.36,(p.getY(i)+.5)*h/1.36)
put(g,wall,0xffffff,x,h/2,z,w,h,d)}
let lights=[]
function bulb(x,y,z,c=gold,r=.027){lights.push([x,y,z,c,r])}
const festive=[0xff3421,0xffc16a,0x20ef92,0xffcd76,0x669aff,0xff4a24,0xffdf92]
const spike=new T.CylinderGeometry(.05,1,1,6)
function fringe(a,b){
let p=V(...a),q=V(...b),n=Math.ceil(p.distanceTo(q)*9)
for(let i=0;i<n;i++){
let t=i/n,v=p.clone().lerp(q,t)
let h=.035+.065*rand()+.044*cos(t*32)
blob(v.x,v.y+.038,v.z,.138,h,.137)
if(rand()<.39){
let len=.11+rand()**2*.28
rod(v.toArray(),[v.x,v.y-len,v.z],.013+rand()*.019,0xadccea,spike)}
}}
function string(a,b,step=.153,multi=true){
let p=V(...a),q=V(...b),n=Math.ceil(p.distanceTo(q)/step)
for(let i=0;i<n;i++)bulb(...p.clone().lerp(q,i/n).toArray(),multi?festive[i%7]:gold)}
function lamp(x,y,z,intensity=3,range=4){let l=new T.PointLight(0xffad64,intensity,range);l.position.set(x,y,z);scene.add(l)}
function roof(x,z,w,d,y,rise,hip=0){
let l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2
let p=[[l,y,f],[r,y,f],[r,y,b],[l,y,b]],a=[x,y+rise,f-hip],e=[x,y+rise,b+hip]
face([p[0],a,e,p[3]],lit,snow);face([p[1],a,e,p[2]],lit,snow)
for(let i of [0,2]){
let s=i?-1:1,t=i?e:a,zz=i?b:f
if(hip)face([p[i],p[i+1],t],lit,snow)
else face([[l,y,zz-s*.26-(x===-4.94&&!i?.14:0)],[r,y,zz-s*.26-(x===-4.94&&!i?.14:0)],[x,y+rise,zz-s*.26-(x===-4.94&&!i?.14:0)]])
for(let j of [i,i+1]){
rod(p[j],t,.105,snow);if(!hip)fringe(p[j],t)
if(!hip){rod([p[j][0],y-.104,zz],[t[0],t[1]-.104,zz],.105,trim)
let offset=([X,Y,Z])=>[X,Y-.13,Z+s*.158];string(offset(p[j]),offset(t));rod(offset(p[j]),offset(t),.008,wood)}
}
if(hip){box(x,y-.1,zz,w,.22,.2);rod(p[i],p[i+1],.135,snow);fringe(p[i],p[i+1]);string([l,y-.18,zz+s*.13],[r,y-.18,zz+s*.13])}
box(i?r:l,y-.1,z,.22,.23,d)
rod(p[i?1:0],p[i?2:3],.13,snow)
string([i?r+.13:l-.13,y-.17,b],[i?r+.13:l-.13,y-.17,f])
}
rod(a,e,.1,snow)}

function windowAt(x,z,y,w,h,arch=false,a=0,cols=4,rows=5){
let r=w/2,H=h-(arch?r:0),P=(u,v,t)=>[x+u*cos(a)+t*sin(a),y+v,z-u*sin(a)+t*cos(a)]
let frame=(u,v,b,d,c=0x75543b,t=.087)=>box(...P(u,v,t),b,d,.069,c,a)
const style=x===-4.94?0:y>3?2:x>0?1:3
put(quad,rooms[style],y>3?0xddbfa6:0xfff8ec,...P(0,H/2,.044),w,H,1,a)
for(let i=0;i<=cols;i++)frame(i*w/cols-r,H/2,i%2?.018:.036,H)
for(let i=0;i<=rows;i++)frame(0,H*i/rows,w,i===0||i===rows?.065:.026)
for(let s of [-1,1])frame(s*(r+.06),H/2,.115,H+.15,0xba8060)
if(arch)frame(0,H,w,.044,0x785942)
frame(0,-.075,w+.32,.14,trim);frame(0,-.01,w+.38,.085,snow,.16)
if(arch){
let last
for(let i=0;i<=24;i++){
let t=i*pi/24,u=r*cos(t),v=r*sin(t),p=P(u,H+v,.05)
if(last){face([P(0,H,.05),last,p],glass,0xffffff,[.5,.82,.5+.49*cos(t-pi/24),.82+.14*sin(t-pi/24),.5+.49*cos(t),.82+.14*sin(t)])
rod(last,p,.056,0xd5b096)
let mid=t-pi/48
box(...P((r+.136)*cos(mid),H+(r+.136)*sin(mid),.01),.16,(r+.135)*.124,.11,0xb68266,new T.Quaternion().setFromEuler(new T.Euler(0,a,mid,'YXZ')))}
if(i%4===0)rod(P(0,H,.091),P(u,H+v,.091),.022,wood)
last=p}
}else frame(0,H+.09,w+.3,.15,0xb67d62)
bulb(...P(0,H*.55,.14),0xff962c,w*.26)}
// Front elevation
block(0,-5.6,14.8,9.6,7)
block(3.85,-.45,7.1,1.7,7)
block(1.92,.12,3.24,1.56,7.16)
block(-4.94,-1.95,5.22,7.2,4.75)
roof(0,-5.22,15.64,11.55,7.12,2.85,5.1)
roof(-4.94,-1.56,5.93,7.22,4.83,2.26)
roof(1.92,-1.66,3.98,6,7.26,1.53)
windowAt(-4.94,1.65,.55,2.53,4.84,true,0,4,6)
windowAt(1.92,.9,3.23,1.6,3.45,true,0,4,5)
for(let y of [.6,4.21])windowAt(5.16,.4,y,2.27,2.48,false,0,6,4)
windowAt(-1.01,-.8,3.21,1.07,2.36,true,0,2,3)
for(let x of [-2.26,.24]){box(x,3.48,-.26,.21,6.96,1.13,0xac7356);box(x,6.74,-.26,.36,.28,1.35)}
for(let x of [-1.93,-.078]){
box(x,2.33,-.65,.18,.48,.17,wood)
box(x,2.33,-.49,.15,.29,.15,0xffda93,0,bright)
bulb(x,2.35,-.39,0xffba60,.103)
box(x,2.52,-.49,.245,.065,.24,wood)}
box(-1,6.93,-.13,2.75,.25,1.6)
box(-1,1.55,-.69,1.34,2.93,.22,0x402f2a)
box(-1,1.54,-.55,1.11,2.8,.1,0x24436b)
for(let x of [-1.25,-.75])for(let y of [.64,1.92]){
box(x,y,-.48,.417,y<1?.64:1.55,.066,0x142e54)
box(x,y,-.44,.33,y<1?.54:1.44,.055,0x365779)}
blob(-1.44,1.37,-.38,.06,.06,.08,gold)
function wreath(x,y,z,r){for(let i=0;i<44;i++){let t=i*2*pi/44,u=x+r*cos(t),v=y+r*sin(t);blob(u,v,z,r*.37,r*.34,.11,green)
if(i%3===0)bulb(u,v,z+.12,i%2?red:gold,.024)}
for(let s of [-1,1])blob(x+s*.12,y-r,z+.14,.14,.094,.056,red)}
layer=winterLayer
wreath(-1,2.12,-.31,.31)
layer=scene
box(-2.69,1.92,1.69,.55,.28,.1,trim)
const number=texture((c,s)=>{c.fillStyle='#fff0cf';c.fillRect(0,0,s,s);c.fillStyle='#241712';c.font='bold 178px Georgia';c.scale(1,1.85);c.fillText('4108',60,200)})
put(quad,new T.MeshBasicMaterial({map:number}),0xffffff,-2.69,1.92,1.75,.49,.24,1)
lamp(1.9,4.6,2.32,2.5);lamp(5.1,5.2,1.48,1.9);lamp(-1,2.6,.39,5);lamp(-4.8,1.4,2.72,4);lamp(5,1.5,1.56,5)
for(let i=0;i<3;i++)box(-1,.05+i*.079,.4-i*.21,2.02,.1,2.24-i*.42,0xb1a9ae)
// Courtyard, bay and rear wing
block(4.48,-13.8,5.85,7,3.44)
roof(4.48,-13.72,6.6,7.95,3.57,2.35,3.25)
roof(4.65,-9,3.46,3.9,7.2,1.2)
windowAt(4.65,-10.96,4,1.83,2.87,true,pi)
block(-.92,-10.93,1.9,1.3,7)
for(let s of [-1,1]){
let a=pi-s*.83,x=-.92+s*1.49
for(let y of [.54,4.11])windowAt(x,-10.99,y,1.21,2.26,false,a,2,2)
box(x-s*.1,3.5,-10.87,1.66,7,.26,0xa3654e,a)}
roof(-.92,-10.25,2.35,3.5,7.12,.79)
for(let y of [.54,4.11]){windowAt(-.92,-11.58,y,1.52,2.26,false,pi,2,2);windowAt(-3.24,-10.4,y,1.24,2.24,false,pi,2,2)}
windowAt(-5.68,-10.4,.52,2.18,5.35,true,pi,6,6)
for(let z of [-12.3,-14.5,-16.36])windowAt(1.55,z,.32,1.54,2.52,false,-pi/2,4,5)
lamp(-1,2,-12.65,5);lamp(0,1.7,-14.7,5)
for(let z of [-3,-7])windowAt(7.4,z,1,1.7,2,false,pi/2)
box(4.46,1.52,-17.36,5.25,2.91,.11,0x776559)
for(let j=0;j<6;j++)for(let i=0;i<4;i++){
let X=2.53+i*1.286,Y=.46+j*.42
box(X,Y,-17.443,1.15,.302,.052,0x453934)
box(X,Y,-17.47,1.07,.244,.043,j===5?0x283546:0x806d5b)}
for(let X of [1.79,7.13])box(X,1.58,-17.47,.125,3.08,.16,trim)
box(4.46,3.05,-17.47,5.45,.14,.16,trim)
for(let y=.25;y<3;y+=.41)box(4.46,y,-17.44,5.25,.013,.04,wood)
// Continuous drifts slope down to the path, foundations and coping.
const ground=new T.PlaneGeometry(52,60,380,440).rotateX(-pi/2)
const xyz=ground.attributes.position, groundColors=[]
const gauss=(x,w)=>Math.exp(-x*x/(w*w))
for(let i=0;i<xyz.count;i++){
let x=xyz.getX(i),z=xyz.getZ(i)-5
let drift=.18+.05*sin(x*1.15+z*.5)+.045*cos(z*1.6-x*.72)+.016*sin(x*3.3+sin(z*5))+.011*cos(z*6.3+x*2)+rand()*.011
let dist=Math.abs(x-path(z))
if(z>0&&z<11.5)drift*=T.MathUtils.smoothstep(dist,.58,1.21)+.32*gauss(dist-1.18,.23)
if(z<=1.7&&z>-18&&Math.abs(x)<7.6)drift*=.22
if(z<-9)drift*=.55
let shade=1
for(let [X,Z,R] of [[3.03,3.42,1],[-8,3.53,1],[8.18,3.64,1.53],[-8.32,-13,1.4]]){
let r=Math.hypot(x-X,z-Z)
shade*=1-.83*gauss(r,R)
drift+=.116*gauss(r,.62)}
if(dist>1.05&&Math.abs(x)<8.2)shade*=1-.81*gauss(z-2.1,1.07)
shade*=1-.68*gauss(Math.abs(x)-9.5,.49)
shade*=1-.48*gauss(z+10.6,.53)
let c=new T.Color(0xe8f2ff).multiplyScalar(shade)
if(z>1&&z<11){
let v=gauss(dist-.93,.63)*Math.pow(.5+.5*cos((z-2.112)*3.014),1.6)
c.r+=v*1.28;c.g+=v*.38
}
groundColors.push(c.r,c.g,c.b)
xyz.setXYZ(i,x,drift,z)
ground.attributes.uv.setXY(i,x/4,z/4)}
ground.setAttribute('color',new T.Float32BufferAttribute(groundColors,3))
snowfield.vertexColors=true
ground.computeVertexNormals()
const field=mesh(ground,snowfield);field.receiveShadow=true
box(0,-.24,0,130,.46,130,snow)
layer=summerLayer
box(0,-.24,0,130,.46,130,0x507a38)
box(-3.3,.015,-16.5,11,.045,10,0xb7a98c)
layer=scene
spot(0,-4,27,21);spot(0,1,23,7)
function fence(x,z,n,a=0){
for(let i=-n;i<=n;i++){let X=x+.2*i*cos(a),Z=z-.2*i*sin(a)
box(X,1.03,Z,.19,2.06,.13,i%9===0?0x543332:0x775448,a)}
box(x,2.08,z,n*.4+.3,.135,.23,snow,a)}
fence(-9.45,-10.4,62,pi/2);fence(9.5,-10.4,62,pi/2);fence(-3.99,-22.8,27);fence(4.4,-22.8,15)
fence(-8.5,1,5);fence(8.5,1,5)
import {Reflector} from 'three/addons/objects/Reflector.js'
import {reflectionShader} from './water.js'
const waterShader=reflectionShader(Reflector.ReflectorShader)
const pool=new Reflector(new T.RingGeometry(0,1,160,72),{shader:waterShader,textureWidth:768,textureHeight:512,multisample:0,clipBias:.001})
pool.rotation.x=-pi/2;pool.position.set(-3.3,.248,-16.5);pool.scale.set(4.31,3.54,1)
scene.add(pool)
// Sample the same reflected image for the raised spa, aligned in pool coordinates.
let spaGeometry=new T.RingGeometry(0,1,96,40)
let pos=spaGeometry.attributes.position
for(let i=0;i<pos.count;i++)pos.setXYZ(i,(pos.getX(i)*1.57-1)/4.31,(pos.getY(i)*1.44+2.8)/3.54,.312)
const spa=mesh(spaGeometry,pool.material)
spa.position.copy(pool.position);spa.rotation.copy(pool.rotation);spa.scale.copy(pool.scale)
pool.renderOrder=-1
const reflect=pool.onBeforeRender
let mirrorView=new T.Matrix4()
pool.onBeforeRender=function(r,s,c,...rest){
if(mirrorView.equals(c.projectionMatrix.clone().multiply(c.matrixWorldInverse)))return
mirrorView.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
spa.visible=false
reflect.call(pool,r,s,c,...rest)
spa.visible=true
}
T.DefaultLoadingManager.onLoad=()=>mirrorView.identity()
const basin=new T.CylinderGeometry(1,1,1,70)
function oval(x,z,w,d,y,c){put(basin,lit,c,x,y,z,w,.16,d)}
for(let [x,z,w,d,y] of [[-3.3,-16.5,4.31,3.54,.085],[-4.3,-19.3,1.57,1.44,.4]]){
oval(x,z,w+.32,d+.32,y,0xb2aa9d);oval(x,z,w+.19,d+.19,y+.041,snow)
if(y>.3)put(basin,lit,0xc0997c,x,y/2,z,w+.31,y,d+.31)

}
// Layered evergreen sprays. Each card carries hundreds of tapered needles.
function foliage(frost){
const map=texture((c,s)=>{
function line(x,y,u,v,w,color){
c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
for(let j=0;j<39;j++){
let t=j/39,y=497-t*460,side=j%2?1:-1
let dx=side*(1-t*.84)*(145+rand()*75),dy=-55-rand()*60
line(256,y,256+dx,y+dy,9,'#304336')
for(let k=0;k<48;k++){
let a=rand(),x=256+a*dx,v=y+dy*a
line(x,v,x+side*(10+rand()*36),v-38+rand()*60,3+rand()*5,['#152f26','#385749','#203932','#647559'][k%4])}
if(frost){
for(let k=0;k<32;k++){
let a=rand()*.96,x=256+a*dx,v=y+dy*a-9
c.fillStyle=['#afc3ce','#d1dcea','#ebf3fe'][k%3];c.beginPath();c.ellipse(x,v,6+rand()*15,6+rand()*11,0,0,pi*2);c.fill()}}
}
},512)
return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.34})}
const sprays=[foliage(false),foliage(true)]
function spray(p,q,w,white,roll){
let a=V(...p),b=V(...q),center=a.clone().lerp(b,.5)
let r=new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
r.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),roll))
put(quad,sprays[+white],0xffffff,...center.toArray(),w,a.distanceTo(b),1,r)}
function crust(x,y,z,r,depth,width){
for(let i=0;i<24;i++){
let a=i*2.4,b=Math.sqrt(i/24)
let u=x+cos(a)*r*b,v=y-depth*.8*b*b+.024*cos(23*i),w=z+sin(a)*width*b
put(ball,lit,i>14?0xcad8e6:snow,u,v,w,r*.31,depth*(.48+.17*sin(i)),width*.32)}
}
const leaves=[],flowers=[]
function bush(x,z,r,h){
flowers.push([x,z,r,h])
crust(x,h*.995,z,r*.76,.165,r*.59)
blob(x,h*.47,z,r*.84,h*.42,r*.68,0x0e2b20)
for(let i=0;i<110;i++){
let a=rand()*pi*2,v=rand()*1.43,d=sin(v)
let u=x+r*d*cos(a),y=h*(.39+.59*cos(v)),w=z+r*d*sin(a)*.82
spray([x+.61*(u-x),y-.34,z+.61*(w-z)],[u,y+.135*rand(),w],.37,v<.95+rand()*.32,a)
if(i%11===0)bulb(u,y,w,festive[i%7],.027)
}}
for(let i=0;i<7;i++)bush(-7.65+i*.79,2.44,.59,.69+rand()*.36)
for(let i=0;i<9;i++)bush(.34+i*.88,1.98+.45*cos(i*.64),.66,.8+rand()*.39)
function tree(x,z,h){
function branch(p,dir,len,r,n){
let start=p
for(let i=1;i<=3;i++){
dir=dir.clone().add(V(rand()*.34-.17,.06,rand()*.34-.17)).normalize()
let q=p.clone().addScaledVector(dir,len/3)
if(n===0&&i===3)leaves.push(q)
let w=r*(1-i*.12)
rod(p.toArray(),q.toArray(),w,wood,stick)
if(n>=2&&dir.y<.97)rod(p.clone().add(V(0,w*.89,0)).toArray(),q.clone().add(V(0,w*.88,0)).toArray(),w*.5,snow,taper)
if(n>=4){
let side=V(1,0,0).cross(dir).normalize(),other=side.clone().cross(dir)
for(let j=0;j<len*5;j++){
let a=j*1.06+i*2
bulb(...p.clone().lerp(q,j/(len*5)).addScaledVector(side,w*1.16*cos(a)).addScaledVector(other,w*1.16*sin(a)).toArray(),0xffc376,.017)}}
if(n&&i>1){
let a=rand()*pi*2
branch(q,dir.clone().multiplyScalar(.84).add(V(.76*cos(a),rand()*.65-.27,.76*sin(a))).normalize(),len*(.51+rand()*.23),r*.526,n-1)}
p=q}
if(n>0)branch(p,dir,len*(.58+rand()*.23),r*.59,n-1)}
for(let i=0;i<3;i++)branch(V(x,0,z),V(cos(i*2.1)*.24,1,sin(i*2.1)*.24),h*.357,.113,5)}
tree(3.03,3.42,8.7);tree(-8,3.53,6.3)
function pine(x,z,h,decor=false){
rod([x,0,z],[x,h,z],h*.021,wood,taper)
const count=decor?245:66
for(let j=0;j<count;j++){
let t=j/count,y=h*(.096+t*.89),r=h*(1-t*.92)*(.22+.094*rand())
let a=j*2.399+rand()*.35
let p=[x,y+h*.065,z],q=[x+r*cos(a),y+r*(rand()-.55)*.33,z+r*sin(a)]
let w=r*(decor?.78:1.21)
spray(p,q,w,rand()>.24,a+.5)
if(decor){
spray(p,q,w*.78,rand()>.35,a+1.94)
for(let j of [-1,1]){
let b=a+j*.46
let end=[x+cos(b)*r*.88,y+.18*r,z+sin(b)*r*.88]
spray([x+.46*r*cos(a),y+.1*r,z+.46*r*sin(a)],end,w*.47,rand()>.41,b)}
if(j%2===0)bulb(...q,festive[j%7],.033)
if(j%4===0)blob(q[0],q[1]-.041,q[2],.056,.064,.056,j%8?red:gold)}
}
if(decor){
for(let i=0;i<5;i++){let a=i*pi*.4;rod([x,h,z],[x+.212*sin(a),h+.212*cos(a),z],.019,gold)}
bulb(x,h,z,gold,.089)}}
pine(8.18,3.64,5.45,true);pine(-8.32,-13,4.84,true)
for(let i=0;i<125;i++){let a=i*2.4,r=29+rand()*17
pine(r*cos(a),-7+r*sin(a),6+rand()*11)}
function path(z){return -1-1.45*(1-cos(Math.max(0,z-1)*.41))*.5}
for(let i=0;i<75;i++){
let z=1+i*.139,x=path(z)
let next=z+.139
face([[x-.93,.042,z],[x+.93,.042,z],[path(next)+.93,.042,next],[path(next)-.93,.042,next]],powder,0x898b94,[0,z/2,1,z/2,1,next/2,0,next/2])
for(let s of [-1,1]){
let u=x+s*.98

if(i%15===8){
box(u,.074,z,.145,.126,.145,wood);box(u,.32,z,.067,.62,.067,wood);box(u,.65,z,.16,.24,.16,0xffdc88,0,bright)
box(u,.8,z,.23,.06,.23,wood);blob(u,.85,z,.16,.07,.16)
bulb(u,.65,z,gold,.08);spot(u,z,2.1,2.1,.048,0x905937,shine)
for(let dx of [-1,1])for(let dz of [-1,1])box(u+dx*.08,.65,z+dz*.08,.019,.256,.019,wood)
box(u,.521,z,.212,.034,.214,wood)}
}}

const leafMap=texture((c,s)=>{
  for(let j=0;j<260;j++){
    const a=rand()*pi*2,r=rand()**.54*s*.43
    c.fillStyle=['#777','#bbb','#eee','#fff'][j%4]
    c.beginPath();c.ellipse(s*.5+r*cos(a),s*.5+r*sin(a),s*.044,s*.022,a*5,0,2*pi);c.fill()
  }
},256)
const canopy=new T.MeshLambertMaterial({map:leafMap,alphaTest:.4,side:T.DoubleSide})
layer=summerLayer
for(const p of leaves){
  for(let j=0;j<2;j++){
    const w=.8+rand()*.94
    put(quad,canopy,rand()<.38?0xffd39a:0xffffff,p.x,p.y,p.z,w,w*.86,1,
      new T.Quaternion().setFromEuler(new T.Euler(rand()*2,pi*j/2+rand(),rand())))
  }
}
layer=springLayer
for(const [x,z,r,h] of flowers)for(let j=0;j<70;j++){
 const a=rand()*pi*2,v=rand()*1.2
 blob(x+r*cos(a)*sin(v),h*(.49+.62*cos(v)),z+r*.89*sin(a)*sin(v),.064,.055,.064,j%3?0xff609c:0xffeee4)
}
layer=scene
for(const {g,m,group,list} of batches.values()){
let inst=new T.InstancedMesh(g,m,list.length)
list.forEach(([t,c],i)=>{inst.setMatrixAt(i,t);inst.setColorAt(i,c)})
inst.castShadow=!m.transparent&&!rooms.includes(m)&&m!==bright;inst.receiveShadow=true;group.add(inst)}
batches.clear()
const scale={value:1}
function lightPoints(data){
let g=new T.BufferGeometry()
for(let [name,v] of [['position',data.flatMap(p=>p.slice(0,3))],['tint',data.flatMap(p=>new T.Color(p[3]).toArray())],['size',data.map(p=>p[4])]])g.setAttribute(name,new T.Float32BufferAttribute(v,name==='size'?1:3))
const m=new T.ShaderMaterial({uniforms:{scale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:`attribute float size;attribute vec3 tint;uniform float scale;varying vec3 c;varying float s;
void main(){c=tint;s=size;
vec4 mv=modelViewMatrix*vec4(position,1.);
gl_Position=projectionMatrix*mv;
gl_PointSize=clamp(scale*size*17./max(.2,-mv.z),1.,850.);}`,
fragmentShader:`varying vec3 c;varying float s;void main(){
float d=length(gl_PointCoord-.5)*2.;
float core=1.-smoothstep(.05,.148,d);gl_FragColor=s>.2?vec4(c,.19*exp(-d*d*6.)):vec4(c*(.92*exp(-d*4.9)+core)+vec3(.67*core),1.);
}`})
let p=new T.Points(g,m);p.frustumCulled=false;winterLayer.add(p)}
lightPoints(lights)
const weatherFX=precipitation(scene,true)
Object.assign(pool.material.uniforms,weatherFX.impacts)
const frost=sprays[1].map,christmas=rooms[0].map
const walkway=powder.clone()
for(const mesh of scene.children)if(mesh.material===powder&&mesh.geometry.attributes.position.getY(0)<1)mesh.material=walkway
weatherPanel(settings=>{
  weatherFX.set(settings)
  if(!settings.changed)return
  const {name,snow:winter,rain}=settings
  const mode=['Winter','Spring','Summer','Fall','Rainy'].indexOf(name)
  skyMode.value=mode
  winterLayer.visible=winter
  summerLayer.visible=!winter
  springLayer.visible=mode===1
  canopy.color.set([0xffffff,0x98c547,0x508224,0xf4891f,0x3e7839][mode])
  sprays[1].map=winter?frost:sprays[0].map
  rooms[0].map=winter?christmas:rooms[1].map
  for(const room of rooms)room.color.set(winter||rain?0xffffff:0x7290ac)
  field.scale.y=winter?1:.11
  field.material.color.set([0xffffff,0x78af43,0x5d8e33,0xb39b49,0x42683b][mode])
  powder.color.set(winter?0xffffff:0x555353)
  powder.roughness=rain?.32:.83
  walkway.roughness=rain?.15:.83
  scene.fog.color.set(winter?0x758ba7:rain?0x697f8c:0xd5e7ff)
  scene.fog.density=rain?.024:.011
  ambient.color.set(winter?0x91b6e3:rain?0xbbcce4:0xd8edff)
  ambient.intensity=[.85,1.68,1.8,1.55,.93][mode]
  sun.position.set(...[[9,16,-10],[12,16,8],[-7,19,7],[-15,9,8],[5,18,4]][mode])
  sun.color.set([0xc2dcff,0xfff5db,0xfff3da,0xffbc70,0xabbcd8][mode])
  sun.intensity=[1.08,2.15,2.5,2.42,.58][mode]
  scene.children.forEach(o=>{if(o.isPointLight)o.visible=winter||rain})
  sun.shadow.needsUpdate=true
  mirrorView.identity()
})
let view=0
function setView(i){
view=i
controls.enableDamping=false
controls.update()
controls.enableDamping=true
let extra=Math.min(.18,Math.max(0,1.46/camera.aspect-1))
camera.fov=Math.min(85,2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(21))*Math.max(1,1.33/camera.aspect))))
camera.updateProjectionMatrix()
controls.target.set(...[[0,3.82,1],[-2,2.54,-13],[0,1,-6]][i])
camera.position.set(...[[-3,2.26,21+extra*14],[-5.6,7.1,-30.5-extra*10],[-17,26,19+extra*27]][i])
controls.update()
document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('active',i===j))}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(8294400/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)
camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();scale.value=renderer.domElement.height*1.3;setView(view)}
resize();window.onresize=resize
let prev=performance.now(),timer
document.querySelectorAll('nav button:not(#snow)').forEach((b,i)=>b.onclick=()=>{setView(i);b.blur()})
function show(){document.body.classList.remove('idle');clearTimeout(timer);timer=setTimeout(()=>document.body.classList.add('idle'),3700)}
show();window.onpointermove=window.onpointerdown=show
renderer.setAnimationLoop(t=>{pool.material.uniforms.waterTime.value+=Math.min(.09,(t-prev)*.001);weatherFX.frame(Math.min(.09,(t-prev)*.001),scale.value);prev=t;controls.update();spa.visible=pool.visible=camera.position.z<-5||camera.position.y>8||Math.abs(camera.position.x)>10;sky.position.copy(camera.position);renderer.render(scene,camera)})
