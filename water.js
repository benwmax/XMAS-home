import * as T from 'three'

// Shared gravity-wave field. Position is in metres and time in seconds.
// Return horizontal slopes and surface height for each travelling wave.
const waves = `
uniform float waterTime;
vec3 wave(vec2 p, vec2 k, float amplitude, float phase) {
  float a = dot(k,p) - sqrt(9.81*length(k))*waterTime + phase;
  return vec3(k*cos(a),sin(a))*amplitude;
}
vec3 surfaceWave(vec2 p, float spa) {
  vec3 w = wave(p, vec2(2.6,5.2), .0041, .4)
         + wave(p, vec2(-4.1,7.8), .0027, 2.7)
         + wave(p, vec2(9.8,-3.7), .0017, 1.1);
  vec2 q = p + .91*w.xy;
  w += wave(q, vec2(-7.4,-14.6), .0011, .61)
     + wave(q, vec2(15.1,19.4), .00058, 3.8)
     + wave(q, vec2(-23.1,26.9), .00035, 1.3)
     + wave(q, vec2(5.2,48.3), .00022, 2.2);
  if(spa>.5){
    float radius=length(q);
    float phase=radius*24.-waterTime*12.8+sin(radius*9.-waterTime*4.1);
    w+=vec3(q/(radius+.05)*.071*cos(phase),.0029*sin(phase))*exp(-radius*.85);
  }
  return w;
}
`

// Each water-space cell emits drops at staggered times and new random
// locations. A spreading crest, trough and secondary ring perturb reflections.
const splashes = `
uniform float rainClock,rainRate;
vec3 dropHash(vec3 p) {
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}
vec3 rainRipples(vec2 p){
  if(rainRate<=0.)return vec3(0.);
  vec2 grid=p*3.68;
  vec2 cell=floor(grid);
  vec3 sum=vec3(0.);
  float rate=.03+.97*rainRate;
  float t=rainClock*1.48;
  // Short-lived points of spray between the larger ripples.
  vec2 micro=grid*2.15;
  vec2 site=floor(micro);
  float eventTime=rainClock*4.5+dropHash(vec3(site,13.)).x;
  vec3 impact=dropHash(vec3(site,floor(eventTime)));
  if(impact.z<rainRate*rainRate){
    vec2 v=fract(micro)-(.2+.6*impact.xy);
    float age=fract(eventTime);
    float pulse=exp(-100.*dot(v,v)-7.*age);
    sum.z+=pulse*.72;
    sum.xy+=v*pulse*1.5;
  }
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 id=cell+vec2(float(i),float(j));
    float tick=t+dropHash(vec3(id,2.4)).z;
    vec3 hash=dropHash(vec3(id,floor(tick)+37.));
    if(hash.z>rate)continue;
    vec2 delta=grid-id-hash.xy;
    float d=length(delta);
    float age=fract(tick);
    float radius=(.41+.29*hash.y)*age*(1.25-.25*age);
    float x=d-radius;
    if(x>.12||x<-.26)continue;
    float fade=(1.-smoothstep(.05,.94,age))*(.47+.53*hash.x)*(.6+.4*rainRate);
    float outer=exp(-x*x*490.);
    float inner=exp(-(x+.082)*(x+.082)*420.);
    float tail=exp(-(x+.16)*(x+.16)*520.);
    float slope=outer-inner+.45*tail;
    vec2 direction=delta/max(d,.001);
    float sparkle=exp(-d*d*95.-age*16.);
    sum.xy+=direction*slope*fade*.084;
    sum.z+=fade*(.21*outer-.15*inner+.065*tail+.17*slope*direction.y+sparkle);
  }
  return sum;
}
`

// Trace the waterline in the original 1536 x 1024 tour frames.
// A soft inner boundary keeps the coping, snow and furniture still.
function waterMask(view) {
  const c=document.createElement('canvas')
  c.width=1536;c.height=1024
  const ctx=c.getContext('2d')
  ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height)
  const paths=view===3?[
    'M12 801 Q42 732 171 696 L307 667 Q384 648 403 618 L870 557 Q948 548 1024 558 L1255 603 Q1250 642 1350 664 L1472 703 L1405 758 L1071 651 Q1020 644 1006 673 Q934 662 861 673 Q843 636 778 652 L535 696 Q486 704 496 744 L500 789 Q55 910 12 806 Z',
    'M670 749 L865 698 Q931 685 1003 702 L1271 795 L1145 860 Q1015 903 803 855 Z'
  ]:['M-28 712 Q387 688 675 670 Q917 659 1041 727 Q1027 738 983 757 L952 780 Q742 847 524 1046 L-28 1046 Z']
  paths.forEach((d,i)=>{
    const path=new Path2D(d)
    ctx.fillStyle=i?'#00ff00':'#ff0000'
    ctx.fill(path)
    ctx.lineWidth=10;ctx.strokeStyle='black';ctx.stroke(path)
    ctx.filter='blur(5px)';ctx.drawImage(c,0,0);ctx.filter='none'
  })
  const texture=new T.CanvasTexture(c)
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  return texture
}

export function tourWater(view,map,waterTime,impacts) {
  const material=new T.MeshBasicMaterial({map})
  const waterline=waterMask(view)
  material.addEventListener('dispose',()=>waterline.dispose())
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,impacts,{waterTime,waterline:{value:waterline},patio:{value:view===4}})
    shader.fragmentShader=waves+splashes+`
      uniform sampler2D waterline;
      uniform bool patio;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      vec3 original=texture2D(map,uv).rgb;
      vec2 region=texture2D(waterline,uv).rg;
      float wet=region.r+region.g;
      vec3 color=original;
      if(wet>.001){
        // Inverse perspective compresses waves toward the far bank.
        float nearSide=clamp((1.-uv.y-(patio?.64:.53))*2.4,0.,1.);
        float depth=1./(.55+nearSide);
        float spa=step(.5,region.g);
        vec2 p=vec2((uv.x-.5)*8.8,3.8)*depth;
        if(spa>.5)p=(uv-vec2(.61,.19))*vec2(6.8,11.5);
        vec3 w=surfaceWave(p,spa);
        vec2 splashPos=vec2(p.x,1.47*p.y);
        if(spa>.5)splashPos=(uv-vec2(.61,.19))*vec2(7.8,16.8);
        vec3 drop=rainRipples(splashPos);
        w.xy+=drop.xy;
        vec2 offset=w.xy*vec2(.066,.025)*(.63+.87*nearSide);
        float edge=smoothstep(.02,.97,wet);
        vec2 tap=uv+edge*offset;
        float valid=dot(texture2D(waterline,tap).rg,vec2(1.));
        vec3 moved=texture2D(map,tap).rgb;
        vec3 refracted=texture2D(map,uv-offset*.28*edge).rgb;
        float spec=smoothstep(.08,.7,max(original.r,moved.r));
        float shimmer=clamp(1.+w.y*4.5+w.x*1.6,.6,1.5);
        vec3 lit=mix(refracted,moved,.58+.42*spec);
        lit*=mix(1.,shimmer,.32+.68*spec);
        lit+=vec3(.98,.76,.42)*spec*.25*smoothstep(.035,.09,w.y);
        lit+=max(0.,drop.z)*vec3(.52,.69,.81);
        lit*=1.+min(drop.z,0.)*.9;
        color=mix(original,lit,edge*smoothstep(.12,.88,valid));
      }
      diffuseColor.rgb*=color;
    `)
  }
  return material
}

export function reflectionShader(base){
  return {...base,uniforms:{...base.uniforms,waterTime:{value:0},rainRate:{value:0},rainClock:{value:0}},
    vertexShader:waves+`
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec3 world;
      varying float spa;
      void main(){
        spa=step(.15,position.z);
        vec3 vertex=position;
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec2 p=world.xz+spa*vec2(4.3,19.3);
        vertex.z+=surfaceWave(p,spa).z;
        vUv=textureMatrix*vec4(vertex,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(vertex,1.);
      }`,
    fragmentShader:waves+splashes+`
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      varying vec3 world;
      varying float spa;
      void main(){
        vec2 p=world.xz+spa*vec2(4.3,19.3);
        vec3 w=surfaceWave(p,spa);
        vec3 drop=rainRipples(p);
        w.xy+=drop.xy;
        vec3 normal=normalize(vec3(-w.x,1.,-w.y));
        vec3 eye=normalize(cameraPosition-world);
        float fresnel=.14+.8*pow(1.-clamp(dot(normal,eye),0.,1.),4.);
        vec2 st=vUv.xy/vUv.w;
        vec2 wobble=(mat3(viewMatrix)*vec3(w.x,0.,w.y)).xy*.20;
        wobble.y+=w.y*.34;
        vec3 light=texture2D(tDiffuse,st+wobble).rgb*.56
                  +texture2D(tDiffuse,st+wobble*.81).rgb*.27
                  +texture2D(tDiffuse,st+wobble*1.16).rgb*.17;
        vec3 base=vec3(.004,.115,.145)*(1.+w.x*2.+w.y*2.);
        if(spa>.5)base+=vec3(.025,.26,.27)*exp(-3.*dot(p,p))*(1.+w.y*4.);
        vec3 water=mix(base,light,fresnel);
        water+=max(0.,drop.z)*vec3(.49,.64,.79);
        gl_FragColor=vec4(water*(1.+min(drop.z,0.)*.9),1.);
        #include <colorspace_fragment>
      }`}
}
