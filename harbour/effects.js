import {random, stars, trajectory, shells} from '../src/shells.js';
import {pattern,featuredStart} from '../src/collection.js';
import {featuredBloom} from '../src/featured.js';

// Special effects share the project's ribbon renderer and its packed path format.
export function shape(s,aspect,density){
  if(s.kind<6 || s.stars)return;
  if(s.kind>=featuredStart)return featuredBloom(s,aspect,density);
  if(s.kind>=14)return pattern(s,aspect,density);
  const r=s.size*Math.min(1,aspect*1.28);
  const amount=[150,116,145,148,131,84,180,166][s.kind-6];
  const n=Math.floor(amount*density), ring=random(-.46,.46);
  const list=s.stars=stars(s.type,r,1).slice(0,n);
  const p={};
  for(let i=0;i<n;i++){
    const st=list[i], angle=i/n*Math.PI*2;
    let a=angle, speed=1,curve=0,delayed=0;
    const cluster=Math.floor((i%n)*7/n);
    switch(s.kind){
      case 6: { // Two canted rings
        const side=i%2?1:-1;
        st.x=r*(.89*Math.cos(a)+.20*side*Math.sin(a));
        st.y=r*(.52*Math.sin(a)-.33*side*Math.cos(a));
        st.z=r*.37*Math.sin(a);
        st.color=side>0?[1,.50,.16]:[.12,.97,1];
        st.trail=.165;st.wiggle*=.4;st.g=.023;st.drag=1.89;st.delay=.042*(side+1);
        break;
      }
      case 7:
        a=cluster*2*Math.PI/7+ring+random(-.038,.038);
        speed=random(.79,1.1);st.width*=1.24;st.g=.123;st.sway*=.5;
        break;
      case 8:
        st.x=r*Math.sin(a)**3;
        st.y=r*(-13*Math.cos(a)+5*Math.cos(2*a)+2*Math.cos(3*a)+Math.cos(4*a))/16;
        st.z=0;st.delay=random(0,.05);st.g=.021;st.drag=1.92;
        st.color=i%4?[1,.025,.17]:[1,.28,.53];st.trail=.167;st.life=random(1.38,1.94);
        st.glitter=false;st.width*=.92;
        break;
      case 9:
        a=ring+Math.floor(i/n*12)*Math.PI/6+random(-.014,.014);
        speed=random(.44,1.18);st.life*=.71;st.g=.03;
        st.strobe=false;st.color=i%2?[1,.71,.34]:[.82,.94,1];
        break;
      case 10:
        a=-Math.PI/2+random(-1.22,1.22);
        speed=random(.58,1.23);st.g=.077;st.life*=.58;st.delay+=random(0,.18);
        break;
      case 11:
        curve=random(-1.4,1.4);st.delay+=random(0,.2);st.glitter=true;
        st.wiggle*=2.8;st.color=i%2?[.48,.41,1]:[1,.2,.7];
        break;
      case 12:
        a+=ring;speed=i%3===0?.61:.996;
        st.color=shells[5].rgb[Math.floor(i/n*6)];st.strobe=false;
        st.delay+=i/n*.42;st.trail=.39;st.life=1.74;
        break;
      case 13:
        delayed=1;st.delay=.02;st.life=random(1.56,2.2);st.glitter=true;
        st.strobe=false;st.trail=.44;
        st.color=cluster%2?[1,.32,.21]:[1,.93,.72];break;
    }
    if(![6,8,11,13].includes(s.kind)){
      st.x=Math.cos(a)*r*speed;st.y=Math.sin(a)*r*speed;st.z=0;
    }
    st.tail=s.kind===7||s.kind===10?[1,.5,.13]:st.color;
    st.count=Math.ceil(st.life*42);st.dt=st.life/st.count;
    const path=st.path=new Float32Array((st.count+1)*6);
    for(let j=0;j<=st.count;j++){
      const t=j*st.dt,k=j*6;
      trajectory(st,t,p);
      if(delayed){
        const parent=cluster*Math.PI*2/7+ring;
        const travel=r*.72*(1-Math.exp(-t*2.9));
        const split=.33*r*(1-Math.exp(-Math.max(0,t-.69)*4.5));
        p.x=Math.cos(parent)*travel+Math.cos(a*7)*split;
        p.y=Math.sin(parent)*travel+Math.sin(a*7)*split+.027*t*t;
      }
      const rotation=curve*t*t*.43;
      path[k]=p.x*Math.cos(rotation)-p.y*Math.sin(rotation);
      path[k+1]=p.x*Math.sin(rotation)+p.y*Math.cos(rotation);
      path[k+2]=random(.19,1.17);path[k+3]=random(-1,1);
      path[k+4]=random(-1,1);path[k+5]=random(.45,1.46);
    }
  }
}

export function thumbnail(s){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.translate(96,s.ground?147:s.kind===10?132:89);
  ctx.globalCompositeOperation='lighter';
  shape(s,1,1);
  for(const [index,st] of s.stars.entries()){
    const age=s.kind>=featuredStart?Math.max(0,1.21-st.delay):
      s.ground?.24+.67*((index*37)%101)/100:s.kind===37?.78:1.03;
    const k=Math.floor(Math.min(st.count,age/st.dt))*6;
    const path=st.path, scale=(s.ground?93:s.kind===37?56:74)/s.size;
    const rgb=st.color.map(v=>Math.round(v*255)).join(',');
    ctx.beginPath();
    const begin=Math.max(0,k-6*Math.ceil(st.trail*.92/st.dt));
    for(let i=begin;i<=k;i+=6)ctx.lineTo(path[i]*scale,path[i+1]*scale);
    ctx.strokeStyle='rgba('+rgb+',.24)';ctx.lineWidth=1.5;ctx.stroke();
    const x=path[k]*scale,y=path[k+1]*scale;
    const halo=ctx.createRadialGradient(x,y,0,x,y,8);
    halo.addColorStop(0,'rgba('+rgb+',.54)');halo.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=halo;ctx.fillRect(x-11,y-11,22,22);
    ctx.fillStyle='#fff1dbb0';ctx.fillRect(x-1,y-1,2,2);
  }
  return canvas;
}

