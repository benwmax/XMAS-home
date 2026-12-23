import * as T from 'three'

const presets={
  Spring:['#f4a7c3','M12 9C4 0 20 0 12 9M15 12C24 4 24 20 15 12M12 15C20 24 4 24 12 15M9 12C0 20 0 4 9 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  Summer:['#ffd581','M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'],
  Fall:['#ff9659','M20 3C18 6 2 3 5 16C18 23 22 10 20 3ZM3 21l12-12M10 14h5'],
  Winter:['#a8dbff','M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4'],
  Rainy:['#81bbff','M6 15a5 5 0 0 1 0-10 7 7 0 0 1 13 3 3.5 3.5 0 0 1 0 7M9 14l-2 6m7-6-2 7m7-4-1 3']
}
const storms={
  Blizzard:['#c2e8ff','M2 7h11a3 3 0 1 0-3-3M2 11h17a2 2 0 1 1-2 2M3 15h6a3 3 0 1 1-3 3M17 16v7m-3-5 6 3m-6 0 6-3'],
  Downpour:['#80c7ff','M5 13a4 4 0 0 1 0-8 7 7 0 0 1 13 2 3 3 0 0 1 2 6M7 12l-4 9m9-8-4 9m9-10-4 9m8-5-2 5']
}
const symbols={...presets,...storms}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" style="color:'+symbols[name][0]+'"><path d="'+symbols[name][1]+'"/></svg>'
const state={name:'Winter',Winter:45,Rainy:55,storm:null}
try{Object.assign(state,JSON.parse(sessionStorage.getItem('briarbend.weather')))}catch{}
const get=id=>document.getElementById(id)
export function weatherPanel(update){
  const trigger=get('forecast'),panel=get('conditions'),range=get('intensity'),menu=get('presets')
  const pause=get('weather')||get('snow')
  let paused=false,previous
  function expand(open){
    panel.hidden=!open
    trigger.setAttribute('aria-expanded',open)
  }
  function apply(){
    const {name}=state,rain=name==='Rainy',snow=name==='Winter',wet=rain||snow
    const active=state.storm||name
    const value=state.storm?100:wet?state[name]:0
    let video=name.toLowerCase()
    if(wet){
      if(paused||!value)video='still-'+video
      else if(value>=80)video=rain?'downpour':'blizzard'
    }
    get('cast').href='tv.html?weather='+video+(location.hash==='#model'?'&mode=model':'')
    const type=rain?'rain':'snow'
    const label=value===0?'Off':value<26?(rain?'Drizzle':'Flurries'):value<50?'Light':value<75?'Moderate':value<92?'Heavy':(rain?'Downpour':'Blizzard')
    const action=(paused?'Resume ':'Pause ')+type
    pause.hidden=!wet||!value
    pause.title=action
    pause.setAttribute('aria-label',action)
    if(pause.id==='snow')pause.textContent=action
    else pause.innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14" stroke-width="3"/></svg>'
    trigger.innerHTML=icon(active)+'<span>'+active+'</span><span aria-hidden="true">⌄</span>'
    get('amount').hidden=!wet
    get('kind').textContent=rain?'Rainfall':'Snowfall'
    get('strength').textContent=(paused?'Paused':label)+' · '+value+'%'
    range.value=value
    range.setAttribute('aria-valuetext',label+' '+value+'%')
    for(const b of panel.querySelectorAll('[data-name]'))b.setAttribute('aria-pressed',b.dataset.name===active)
    try{sessionStorage.setItem('briarbend.weather',JSON.stringify(state))}catch{}
    update({name,rain,snow,paused,amount:value/100,changed:previous!==name})
    previous=name
  }
  for(const name of Object.keys(symbols)){
    const b=document.createElement('button')
    b.innerHTML=icon(name)+name;b.dataset.name=name
    b.onclick=()=>{
      state.storm=name in storms?name:null
      state.name=name==='Blizzard'?'Winter':name==='Downpour'?'Rainy':name
      paused=false;apply()
    }
    const container=name in storms?get('storms'):menu
    container.append(b)
  }
  pause.onclick=()=>{paused=!paused;apply();pause.blur()}
  range.oninput=()=>{state.storm=null;state[state.name]=+range.value;paused=false;apply()}
  trigger.hidden=false
  trigger.onclick=()=>expand(panel.hidden)
  get('closeWeather').onclick=()=>{expand(false);trigger.focus()}
  document.addEventListener('pointerdown',e=>{if(!get('climate').contains(e.target))expand(false)})
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){expand(false);trigger.focus();e.stopImmediatePropagation()}
    if(get('climate').contains(e.target))e.stopImmediatePropagation()
  },true)
  apply()
}

// Wind is integrated in world space so adjusting the intensity does not
// teleport existing particles. Project velocity to orient the streaks.
export function precipitation(scene,orbit=false){
  const geo=new T.BufferGeometry(),data=[],limit=orbit?68000:51000
  for(let i=0;i<limit;i++){
    if(orbit)data.push(Math.random()*48-24,Math.random()*19,Math.random()*62-36)
    else data.push(Math.random()*24-12,Math.random()*16-8,-.8-Math.random()*12)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  const u={phase:{value:0},focal:{value:1},amount:{value:0},rain:{value:false},
    wind:{value:new T.Vector2()},travel:{value:new T.Vector2()},seconds:{value:0}}
  const impacts={rainClock:u.seconds,rainRate:{value:0}}
  const mat=new T.ShaderMaterial({uniforms:u,depthWrite:false,transparent:true,
    vertexShader:`
      uniform float phase,focal,amount,seconds;
      uniform vec2 wind,travel;
      uniform bool rain;
      varying float pixelSize,alpha,blur;
      varying vec2 direction;
      void main(){
        vec3 p=position;
        float r=fract(p.x*84.33+p.z*4.65);
        float seed=fract(p.z*7.63+p.y*29.11);
        float h=${orbit?'19.':'16.'};
        float offset=${orbit?'0.':'8.'};
        float span=${orbit?'48.':'24.'};
        float speed=rain?4.6+4.3*r:.45+.66*r;
        float storm=smoothstep(.5,1.,amount);
        p.y=mod(p.y+offset-phase*speed,h)-offset;
        float response=.76+.45*seed;
        vec2 drift=travel*response;
        float swirl=p.z*.87+seconds*1.42+r*3.1;
        drift.x+=sin(swirl)*(rain?.045:.47)+sin(swirl*1.8+p.y)*(rain?.019:.14);
        p.x=mod(p.x+drift.x+span*.5,span)-span*.5;
        float depthSpan=${orbit?'62.':'12.'};
        float endZ=${orbit?'26.':'-.8'};
        p.z=mod(p.z+drift.y-endZ,depthSpan)-depthSpan+endZ;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=max(.23,-mv.z);
        gl_Position=projectionMatrix*mv;
        vec3 v=mat3(viewMatrix)*vec3(wind.x*response,-speed*(rain?.73+.54*amount:.72+amount*.72),wind.y*response);
        vec2 tangent=v.xy+mv.xy*v.z/d;
        direction=normalize(vec2(tangent.x,-tangent.y)+vec2(.00001));
        blur=1.-smoothstep(.34,3.3,d);
        float band=.5+.5*sin(p.x*.77+p.z*.49-seconds*2.1+sin(p.z+seconds*.7));
        float size=rain?(.008+.012*amount)*length(tangent)*(.65+.65*seed):(.012+r*r*.022+.016*blur)*(1.+storm*.29);
        gl_PointSize=clamp(focal*size/d,1.,rain?63.:34.);
        pixelSize=gl_PointSize;
        float density=mix(1.,.48+.9*band,storm);
        alpha=(rain?(.14+.22*r)*(.65+.66*amount):(.34+.54*r))*smoothstep(.2,1.45,d)*(1.-.75*blur)*density;
      }`,
    fragmentShader:`
      uniform bool rain;
      uniform float amount;
      varying float pixelSize,alpha,blur;
      varying vec2 direction;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float along=dot(q,direction);
        float across=dot(q,vec2(direction.y,-direction.x));
        if(rain){
          float width=max(.043+.054*blur,1.85/pixelSize);
          float a=(1.-smoothstep(.0,width,abs(across)))*max(0.,1.-along*along);
          gl_FragColor=vec4(.79,.89,1.,alpha*a*(.87+.36*along));
        }else{
          float radius=length(vec2(along,across*(1.27+.64*amount*amount-.25*blur)));
          gl_FragColor=vec4(.94,.965,1.,alpha*(1.-smoothstep(.12,.99,radius)));
        }
      }`})
  const cloud=new T.Points(geo,mat)
  cloud.frustumCulled=false;cloud.renderOrder=12;scene.add(cloud)
  // A light veil of windblown spray reduces visibility during strong gusts.
  const haze=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
    uniform bool rain;
    uniform float seconds,amount;
    void main(){
      float x=st.x-.13*seconds+.27*st.y;
      float bank=.53+.25*sin(8.*x+sin(3.*st.y+seconds*.6))+.17*sin(14.*x-4.*st.y);
      float opacity=smoothstep(.54,1.,amount)*(.52+.48*bank);
      gl_FragColor=rain?vec4(.28,.39,.49,.24*opacity):vec4(.84,.9,1.,.53*opacity);
    }`
  }))
  haze.frustumCulled=false;haze.renderOrder=11;scene.add(haze)
  let stopped=false
  return {
    impacts,
    set({rain,amount,paused}){
      u.rain.value=rain;u.amount.value=amount;stopped=paused
      impacts.rainRate.value=rain?amount:0
      cloud.visible=amount>0
      haze.visible=amount>.54
      geo.setDrawRange(0,Math.round(limit*(.17*amount+.83*amount**2.6)))
    },
    frame(dt,focal){
      u.focal.value=focal
      if(stopped||!cloud.visible)return
      const a=u.amount.value,rain=u.rain.value
      const t=u.seconds.value+=dt
      const gust=.61+.22*Math.sin(t*1.28)+.12*Math.sin(t*2.63+.76)+.05*Math.sin(t*4.17)
      const push=(rain?6.4:4.1)*a*a
      u.wind.value.set(.16+push*gust,push*.25*Math.sin(t*.88))
      u.travel.value.addScaledVector(u.wind.value,dt)
      u.phase.value+=dt*(rain?.73+.54*a:.72+.72*a)
    }
  }
}
