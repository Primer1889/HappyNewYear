import * as T from 'three';
import { particles } from './particles.js';
import { shells } from './shells.js';
import panorama from '../assets/shore.webp';
import noise from '../assets/noise.webp';
import fragmentShader from './lake.glsl';

export async function renderer(canvas) {
  const gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  const loader=new T.TextureLoader();
  const [bank,noiseMap]=await Promise.all([loader.loadAsync(panorama),loader.loadAsync(noise)]);
  noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
  const camera=new T.Camera();
  const resolution=new T.Vector2();
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
  const fireworks=particles(resolution);
  const composite=new T.Scene();
  const vectors=()=>Array.from({length:12},()=>new T.Vector4());
  const uniforms={
    embers:{value:target.texture},shore:{value:bank},noiseMap:{value:noiseMap},
    aspect:{value:1},clock:{value:0},horizon:{value:.78},exposure:{value:1},smoke:{value:1},
    centers:{value:vectors()},colors:{value:vectors()},count:{value:0}
  };
  const material=new T.ShaderMaterial({uniforms,fragmentShader,vertexShader:`
    varying vec2 uvScreen;
    void main(){
      uvScreen=vec2(uv.x,1.-uv.y);
      gl_Position=vec4(position.xy,0.,1.);
    }`,depthTest:false,depthWrite:false});
  composite.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  let factor=1,quality='auto',slow=0,fast=0;
  function resize(){
    const area=innerWidth*innerHeight;
    const cap=quality==='high'?6000000:quality==='low'?970000:2900000;
    const dpr=Math.min(devicePixelRatio,Math.sqrt(cap/area),quality==='low'?1:2.25)*(quality==='auto'?factor:1);
    gl.setSize(Math.round(innerWidth*dpr),Math.round(innerHeight*dpr),false);
    gl.getDrawingBufferSize(resolution);
    uniforms.aspect.value=resolution.x/resolution.y;
    uniforms.horizon.value=innerWidth<690 && innerHeight>560 ? .72 : .777;
    target.setSize(resolution.x,resolution.y);
  }
  resize();
  window.addEventListener('resize',resize);
  return {
    get horizon(){return uniforms.horizon.value;},
    set quality(v){quality=v;factor=1;resize();},
    set smoke(v){uniforms.smoke.value=+v;},
    draw(shots,time,dt){
      if(quality==='auto'){
        slow=dt>.033?slow+1:Math.max(0,slow-1);
        fast=dt<.019?fast+1:0;
        if(slow>30 && factor>.68){factor*=.86;slow=0;resize();}
        if(fast>230 && factor<1){factor=Math.min(1,factor*1.05);fast=0;resize();}
      }
      let n=0,brightness=0;
      uniforms.clock.value=time;
      for(let i=shots.length-1;i>=0 && n<12;i--){
        const s=shots[i];
        const age=time-s.burst;
        if(age<-s.flight)continue;
        if(age>=0)brightness+=Math.exp(-age*2.8);
        uniforms.centers.value[n].set(s.x*uniforms.aspect.value,s.y,age,s.size);
        uniforms.colors.value[n++].set(...shells[s.type].rgb[0],s.flight);
      }
      uniforms.count.value=n;
      uniforms.exposure.value=1/(1+.22*Math.max(0,brightness-.77));
      fireworks.update(shots,time,quality==='low'?.64:1);
      gl.setRenderTarget(target);
      gl.render(fireworks.scene,camera);
      gl.setRenderTarget(null);
      gl.render(composite,camera);
    }
  };
}
