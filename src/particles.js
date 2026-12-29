import * as T from 'three';
import { trajectory, stars, random, rocketPath, clamp } from './shells.js';

const ribbonVertex=`
attribute vec4 ends;
attribute vec4 pigment;
uniform vec2 resolution;
varying vec4 shade;
void main(){
  vec2 dir=(ends.zw-ends.xy)*resolution.y;
  vec2 normal=normalize(vec2(-dir.y,dir.x)+0.00001);
  vec2 p=mix(ends.xy,ends.zw,position.x)*resolution.y;
  p+=normal*position.y*pigment.a;
  gl_Position=vec4((p/resolution*2.-1.)*vec2(1,-1),0,1);
  shade=vec4(pigment.rgb,position.y);
}`;
const ribbonFragment=`
varying vec4 shade;
void main(){ gl_FragColor=vec4(shade.rgb*exp(-5.5*shade.a*shade.a),1.); }`;
const emberVertex=`
attribute vec4 pigment;
uniform vec2 resolution;
varying vec4 shade;
void main(){
  gl_Position=vec4((position.xy*resolution.y/resolution*2.-1.)*vec2(1,-1),0.,1.);
  gl_PointSize=position.z;
  shade=pigment;
}`;
const emberFragment=`
varying vec4 shade;
void main(){
  vec2 v=gl_PointCoord*2.-1.;
  float q=dot(v,v);
  float l=exp(-q*shade.a)+.088*exp(-q*6.0);
  gl_FragColor=vec4(l*shade.rgb,1.);
}`;

// One dynamic draw for the fine burning filaments, one for the sparks and halos.
function batch(scene, resolution, isLine, capacity) {
  const stride=isLine?8:7;
  const data=new Float32Array(capacity*stride);
  const buffer=isLine?new T.InstancedInterleavedBuffer(data,stride):new T.InterleavedBuffer(data,stride);
  buffer.setUsage(T.DynamicDrawUsage);
  const geo=isLine ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
  if(isLine){
    geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,1,0,1,-1,0],3));
    geo.setIndex([0,1,2,0,2,3]);
  }
  geo.setAttribute(isLine?'ends':'position',new T.InterleavedBufferAttribute(buffer,stride-4,0));
  geo.setAttribute('pigment',new T.InterleavedBufferAttribute(buffer,4,stride-4));
  const material=new T.ShaderMaterial({
    uniforms:{resolution:{value:resolution}},vertexShader:isLine?ribbonVertex:emberVertex,
    fragmentShader:isLine?ribbonFragment:emberFragment,depthWrite:false,depthTest:false,
    blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,forceSinglePass:true
  });
  const mesh=isLine ? new T.Mesh(geo,material) : new T.Points(geo,material);
  mesh.frustumCulled=false;
  scene.add(mesh);
  return {data,flush(n){
    const count=Math.min(n,data.length)/stride;
    if(isLine)geo.instanceCount=count;
    else geo.setDrawRange(0,count);
    if(count){buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*stride);buffer.needsUpdate=true;}
  }};
}

// Cache positions and imperfect ignition along each fuse. The head is interpolated
// at draw time so its velocity is independent of the refresh rate.
export function samplePath(st,x=0,y=0){
  const p={};
  st.count=Math.ceil(st.life*42);
  st.dt=st.life/st.count;
  const path=st.path=new Float32Array((st.count+1)*6);
  for(let i=0;i<=st.count;i++){
    trajectory(st,i*st.dt,p);
    const k=i*6;
    path[k]=p.x+x; path[k+1]=p.y+y;
    path[k+2]=random(.19,1.17);path[k+3]=random(-1,1);
    path[k+4]=random(-1,1);path[k+5]=random(.45,1.46);
  }
}
export function prepare(s,scale,density){
  s.stars=stars(s.type,s.size*scale,density);
  for(const st of s.stars)samplePath(st);
}

export function particles(resolution) {
  const scene=new T.Scene();
  const lines=batch(scene,resolution,true,85000), dots=batch(scene,resolution,false,125000);
  const l=lines.data, d=dots.data;
  let li,di,px,aspect;
  function dot(x,y,w,r,g,b,p=23){
    if(di>=d.length)return;
    d[di++]=x; d[di++]=y; d[di++]=w; d[di++]=r; d[di++]=g; d[di++]=b; d[di++]=p;
  }
  function line(x,y,X,Y,w,r,g,b){
    if(li>=l.length)return;
    l[li++]=x;l[li++]=y;l[li++]=X;l[li++]=Y;
    l[li++]=r;l[li++]=g;l[li++]=b;l[li++]=w;
  }
  const a={}, b={};
  function rocket(s,t){
    const tip=clamp(1+t/s.flight);
    const count=135;
    rocketPath(s,tip,aspect,a);
    if(t<0){
      const intensity=1+Math.sin(t*116)*.24;
      dot(a.x,a.y,px*17,3,2.4,1.3,43);
      dot(a.x,a.y,px*50,.8*intensity,.32,.068,14);
    }
    for(let i=Math.floor(tip*count);i>=0;i--){
      const u=i/count, age=t+(1-u)*s.flight;
      if(age>1.28)break;
      rocketPath(s,u,aspect,b);
      const seed=(i*71.172+s.seed)%17.13, m=Math.cos(seed*18.2);
      const glow=(1-age/1.28)**3*(.64+Math.sin(i*93.5)*.27)*(1-.63*u);
      const x=b.x+.005*age*(1+Math.sin(21*u+s.seed)), y=b.y+.042*age*age;
      line(a.x,a.y,x,y,1.56*px,glow*2.5,glow*1.45,glow*.53);
      const pow=glow*(2+1.2*Math.sin(seed+t*27));
      dot(x+age*.019*Math.sin(i*87),y+.014*age*m,px*randomSize(i),pow*1.65,pow*.88,pow*.29);
      dot(x+age*.009*Math.cos(60*i),y+.018*Math.sin(seed)*age,px*randomSize(i+8),pow,pow*.54,pow*.23);
      a.x=x;a.y=y;
    }
    const age=t+s.flight;
    if(age<.24)dot(s.x*aspect-s.lean,s.base,px*98,1.15*(1-age/.24),.38*(1-age/.24),.14*(1-age/.24),10);
  }
  function randomSize(i){return 4.4+2.2*Math.cos(i*100);}
  function bloom(s,t){
    const cx=s.x*aspect, cy=s.y;
    if(t<.48 && !s.ground){
      const hot=Math.exp(-t*15);
      dot(cx,cy,px*203,2*hot,1.15*hot,.54*hot,24);
      dot(cx,cy,px*48,4*hot,2.8*hot,1.7*hot,10);
    }
    const size=px*(1.09-.30*s.range)*(.57+.43*clamp(t*2.4));
    for(const st of s.stars){
      const now=t-st.delay;
      if(now<=0 || now>st.life+st.trail*1.5)continue;
      const path=st.path, c=st.color, f=st.tail;
      const head=Math.min(now,st.life);
      const tip=Math.min(st.count-1,Math.floor(head/st.dt));
      const end=Math.max(0,Math.floor((now-1.48*st.trail)/st.dt));
      const w=st.width*size;
      const tailpower=st.power*(st.long?1.0:.83);
      let k=tip*6;
      const frac=head/st.dt-tip;
      let x=cx+path[k]+(path[k+6]-path[k])*frac;
      let y=cy+path[k+1]+(path[k+7]-path[k+1])*frac;
      if(now<st.life){
        const glow=st.strobe?Math.max(.02,Math.sin(30*now+st.seed)):.9+.1*Math.sin(26*now+st.seed);
        const power=clamp((st.life-now)*5)*st.power*glow;
        const hot=Math.max(0,.34-now*.7);
        dot(x,y,w*(st.long?7.4:10.5),(c[0]+hot)*power*2.7,(c[1]+hot)*power*2.7,(c[2]+hot)*power*2.7,31);
        if(!st.long)dot(x,y,17*w,c[0]*power*.64,c[1]*power*.64,c[2]*power*.64,15);
      }
      for(let i=tip;i>=end;i--){
        k=i*6;
        const age=now-i*st.dt;
        const fade=1-age/st.trail;
        const fall=age*age;
        const X=cx+path[k]+fall*.006+path[k+3]*age*.0014;
        const Y=cy+path[k+1]+fall*.012+path[k+4]*age*.0014;
        const rnd=path[k+2];
        const energy=tailpower*clamp((st.count-i)*.14);
        if(fade>0){
          const strength=energy*fade*fade*(.38+.75*rnd);
          const mix=clamp(1-age*6.5);
          line(x,y,X,Y,w*(.94+.59*fade),
            strength*(f[0]+(c[0]-f[0])*mix),strength*(f[1]+(c[1]-f[1])*mix),strength*(f[2]+(c[2]-f[2])*mix));
        }
        if(st.glitter || rnd>.94){
          const spark=energy*(path[k+5]-age/st.trail);
          if(spark>0){
            const power=spark*(.6+.54*Math.sin(path[k+3]*40+now*23))*rnd*1.63;
            const jitter=.00065+age*.006;
            dot(X+path[k+3]*jitter,Y+path[k+4]*jitter,w*(3+2.8*rnd),power*f[0],power*f[1]*.92,power*f[2]*.83,18);
          }
        }
        x=X;y=Y;
      }
    }
  }
  return {scene,update(shots,time,density){
    di=li=0; aspect=resolution.x/resolution.y;
    px=Math.max(.78,resolution.y/880*Math.min(1,aspect*1.52));
    for(const s of shots){
      const t=time-s.burst;
      if(t < -s.flight)continue;
      if(t<1.28 && !s.ground)rocket(s,t);
      if(t<0)continue;
      if(!s.stars)prepare(s,Math.min(1,aspect*1.28),density);
      bloom(s,t);
    }
    lines.flush(li);dots.flush(di);
  }};
}
