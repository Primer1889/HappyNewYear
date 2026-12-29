import * as T from 'three';
import {particles} from '../src/particles.js';
import {createLanterns} from '../src/lanterns.js';
import {shells,rocketPath,clamp} from '../src/shells.js';
import {shape} from './effects.js';
import {fleet,depth} from './score.js';
import fragmentShader from './harbour.glsl';
import {places} from '../src/places.js';
import waves from '../assets/noise.webp';

export async function createView(canvas){
  const gl=new T.WebGLRenderer({canvas,powerPreference:'high-performance'});
  const load=new T.TextureLoader();
  const [panorama,noiseMap]=await Promise.all([load.loadAsync(places[0].image),load.loadAsync(waves)]);
  noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
  const camera=new T.Camera(),scene=new T.Scene(),screen=new T.Vector2();
  const trails=particles(screen);
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const lights=()=>Array.from({length:16},()=>new T.Vector4());
  const uniforms={
    sceneMode:{value:0},focus:{value:.74},
    fire:{value:target.texture},panorama:{value:panorama},noiseMap:{value:noiseMap},
    aspect:{value:1},angle:{value:.6},clock:{value:0},smoke:{value:true},
    horizon:{value:.69},count:{value:0},exposure:{value:1},
    fleet:{value:fleet.map(()=>new T.Vector2())},colors:{value:lights()},centers:{value:lights()}
  };
  const material=new T.ShaderMaterial({uniforms,fragmentShader,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 uvScreen; void main(){uvScreen=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}'});
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  const lanterns=createLanterns(scene,uniforms);
  let factor=1,slow=0,fast=0,quality='auto',activePlace=0,request=0;
  function resize(){
    const cap=quality==='high'?6200000:quality==='low'?950000:2680000;
    const ratio=Math.min(devicePixelRatio,quality==='low'?1:2.2,Math.sqrt(cap/(innerWidth*innerHeight)))*factor;
    gl.setSize(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio),false);
    gl.getDrawingBufferSize(screen);
    target.setSize(screen.x,screen.y);
    uniforms.aspect.value=screen.x/screen.y;
  }
  resize();
  window.addEventListener('resize',resize);
  const tip={};
  async function place(i){
    const ticket=++request;
    const info=places[i], texture=await load.loadAsync(info.image);
    if(ticket!==request){texture.dispose();return false;}
    uniforms.panorama.value.dispose();
    uniforms.panorama.value=texture;
    uniforms.sceneMode.value=info.mode;
    uniforms.focus.value=info.center;
    activePlace=i;
    return true;
  }
  function draw(active,time,angle,smoke,dt,brightness){
    if(dt>0 && quality==='auto'){
      slow=dt>.031?slow+1:Math.max(0,slow-1);
      fast=dt<.019?fast+1:0;
      if(slow>26 && factor>.69){factor*=.865;resize();slow=0;}
      if(fast>190 && factor<1){factor=Math.min(1,factor*1.06);resize();fast=0;}
    }
    const aspect=uniforms.aspect.value;
    const horizon=(aspect<.92?.701:.747)-angle*.104;
    uniforms.horizon.value=horizon;
    uniforms.angle.value=angle;
    uniforms.clock.value=time;
    lanterns.update(dt);
    uniforms.smoke.value=smoke;
    for(let b=0;b<fleet.length;b++){
      uniforms.fleet.value[b].set(fleet[b],horizon+depth[b]*(.42+angle*.89));
    }
    let n=0,flash=0;
    for(const s of active){
      const boat=uniforms.fleet.value[s.boat], t=time-s.burst;
      const info=places[activePlace];
      s.base=info.mode===0?boat.y-.002:horizon+.09;
      s.y=s.ground?s.base:s.height+(horizon-.685)*.67;
      // Keep the launch flash on deck in the harbour, even for a wide fan.
      const deckOffset=.012*Math.min(1.3,1/aspect);
      const origin=s.salvo && info.mode===0
        ?boat.x+clamp((s.launchX-boat.x)*.16,-deckOffset,deckOffset)
        :s.launchX??boat.x;
      s.lean=(s.x-origin)*aspect*(s.salvo || info.mode===0?1:.32);
      if(t>=0){
        shape(s,aspect,factor);
        flash+=Math.exp(-t*2.32);
      }
      if(n>=16)continue;
      rocketPath(s,s.ground?1:Math.min(1,1+t/s.flight),aspect,tip);
      uniforms.centers.value[n].set(tip.x,tip.y,t,s.size*Math.min(1,aspect*1.28));
      uniforms.colors.value[n++].set(...(s.stars?.[0]?.color||shells[s.type].rgb[0]),s.flight);
    }
    uniforms.count.value=n;
    uniforms.exposure.value=brightness/(1+.18*Math.max(0,flash-.8));
    trails.update(active,time,factor);
    gl.setRenderTarget(target);
    gl.render(trails.scene,camera);
    gl.setRenderTarget(null);
    gl.render(scene,camera);
  }
  return {draw,place,lanterns:lanterns.set,quality(q){quality=q;factor=q==='low'?.86:1;resize();}};
}
