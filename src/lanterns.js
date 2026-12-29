import * as T from 'three';
import {clamp} from './shells.js';

// One instanced draw, back to front. Distance controls apparent size, speed
// and the launch line, so the nearest lamps enter from below the camera.
export function createLanterns(scene,{clock,horizon,aspect}){
  const count=268;
  const geo=new T.InstancedBufferGeometry();
  const quad=new T.PlaneGeometry(2.8,2.8);
  geo.setAttribute('position',quad.getAttribute('position'));
  geo.setIndex(quad.index);
  const seed=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    seed.set([Math.random(),Math.random(),(i+.5)/count,Math.random()*62],i*4);
  }
  geo.setAttribute('lamp',new T.InstancedBufferAttribute(seed,4));
  geo.instanceCount=count;
  const opacity={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{clock,horizon,aspect,opacity},
    vertexShader:`
      attribute vec4 lamp;
      uniform float clock,horizon,aspect,opacity;
      varying vec2 p;
      varying vec3 lighting;
      void main(){
        float z=pow(lamp.z,4.);
        float seed=lamp.w;
        float t=fract(lamp.y+clock*(.022+.012*z+.005*sin(seed)));
        float start=horizon+.035+.34*z;
        float h=(.005+.008*lamp.z+.066*z*z)*(.94+.2*cos(seed))*(1.-.53*t);
        h*=mix(.7,1.,smoothstep(.45,1.2,aspect));
        float gust=sin(.31*clock+seed)+.48*sin(.79*clock+seed*4.);
        float x=lamp.x*1.12-.075+(.065*t+.009*gust)*(1.+1.5*z)/aspect;
        float y=mix(start,-.08,t);
        float sway=gust*.095+.07*sin(seed*2.);
        p=position.xy;
        vec2 offset=mat2(cos(sway),sin(sway),-sin(sway),cos(sway))*p*h;
        gl_Position=vec4(2.*(vec2(x,1.-y)+vec2(offset.x/aspect,offset.y))-1.,0.,1.);
        float fade=smoothstep(0.,.075,t)*(1.-smoothstep(.83,1.,t));
        lighting=vec3(opacity*fade*(.69+.31*lamp.z),seed,
          1.+.055*sin(clock*6.+seed)+.048*sin(clock*15.+seed*3.));
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec3 lighting;
      void main(){
        float seed=lighting.y;
        float aa=max(fwidth(p.x)*.62,.004);
        float y=p.y;
        float width=.357+.032*sin(seed)+.041*y-.037*y*y;
        float u=p.x/width;
        float rim=length(vec2(p.x/(width*.964),(y+.414)/.077));
        float top=.48-.042*u*u-.074*pow(min(1.,abs(u)),8.);
        float edge=max(abs(p.x)-width,max(y-top,-.42-y));
        float paper=1.-smoothstep(-aa,aa,edge);
        float mouth=1.-smoothstep(1.-aa*3.,1.+aa*3.,rim);
        float mask=max(paper,mouth);
        float heat=exp(-length(vec2(p.x*1.9,y+.41))*2.55)*lighting.z;
        float fold=.93+.044*cos(9.*u+seed)+.018*sin(24.*u+seed+.34*y);
        vec3 c=(vec3(.63,.219,.046)+vec3(.96,.73,.14)*heat)*fold;
        c*=1.-.16*u*u;
        c=mix(c,vec3(.98,.43,.054)+vec3(.39,.54,.35)*heat,mouth);
        c+=vec3(.35,.37,.24)*exp(-abs(rim-1.)*13.);
        vec2 flame=vec2(p.x+.01*sin(seed),y+.392);
        c+=vec3(.82,.63,.74)*exp(-length(flame*vec2(26.,12.)))*lighting.z;
        float glow=.39*exp(-dot(p,p)*3.2)*lighting.z;
        float alpha=mask+(1.-mask)*glow;
        vec3 color=mix(vec3(1.,.45,.065),c,mask/max(alpha,.001));
        gl_FragColor=vec4(color,alpha*lighting.x);
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=false;
  mesh.visible=false;
  scene.add(mesh);
  let enabled=false;
  return {
    set(on){enabled=on;},
    update(dt){
      opacity.value=clamp(opacity.value+dt*(enabled?1.2:-1.7));
      mesh.visible=opacity.value>0;
    }
  };
}
