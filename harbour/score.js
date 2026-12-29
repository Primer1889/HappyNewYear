import {shell, shells, clamp, random} from '../src/shells.js';
import {more,baseKind,ground} from '../src/collection.js';

export const acts=['海港初璀','流光追月','星际漫游','心映香江','霓彩交响','金雨迎新'];
export const duration=720;
export const fleet=[.102,.295,.50,.699,.891];
export const depth=[.061,.094,.074,.11,.079];
export const names=shells.map(s=>s.name).concat(['双环','棕榈','心语','星芒','金扇','游星','霓虹','蜂巢'],more);
const base=[0,1,2,3,4,5,2,0,1,4,0,3,5,4];
export function makeShot(x,y,kind,size,burst,boat){
  const s=shell(x,y,base[kind]??baseKind(kind),size,burst,0);
  s.kind=kind;
  s.boat=boat;
  s.height=y;
  s.range=clamp(.82-1.94*size+(depth[boat]-.08)*-4,.12,.91);
  s.flight=1.02+(.47-y)*1.28+random(-.09,.09);
  s.ground=ground(kind);
  if(s.ground)s.flight=0;
  return s;
}

function shuffledKinds(){
  const kinds=Array.from({length:names.length},(_,i)=>i);
  for(let i=kinds.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [kinds[i],kinds[j]]=[kinds[j],kinds[i]];
  }
  return kinds;
}

// Generate a fresh, non-repeating show. Timing, positions, colors, and shell
// families are all sampled at runtime so the sequence is not tied to chapters.
export function score(portrait){
  const events=[], kinds=shuffledKinds();
  let kindIndex=0, time=-.95;
  const fire=(burst,boat,kind,y,size,dx=0)=>{
    if(burst>=duration-1.2)return;
    let x=fleet[boat]+dx;
    if(portrait){
      x=.5+(x-.5)*.81;
      y+=.062*Math.abs(boat-2);
      size*=.86;
    }
    events.push(makeShot(clamp(x,.067,.933),clamp(y,.16,.52),kind,size,burst,boat));
  };
  const nextKind=()=>{
    if(kindIndex<kinds.length)return kinds[kindIndex++];
    return Math.floor(Math.random()*names.length);
  };
  while(time<duration-2){
    const count=1+Math.floor(Math.random()*2);
    for(let i=0;i<count;i++){
      const boat=Math.floor(Math.random()*fleet.length);
      const kind=nextKind();
      const y=.23+Math.random()*.25;
      const size=.105+Math.random()*.16;
      const offset=(i===0?0:Math.random()*.24+.05)*(i%2?-1:1);
      fire(time+offset,boat,kind,y,size,(Math.random()-.5)*.16);
    }
    time+=.82+Math.random()*1.08;
  }
  return events.sort((a,b)=>a.burst-b.burst);
}

