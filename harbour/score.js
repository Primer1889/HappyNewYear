import {shell, shells, clamp, random} from '../src/shells.js';
import {more,featured,featuredStart,baseKind,ground} from '../src/collection.js';

export const fleet=[.102,.295,.50,.699,.891];
export const depth=[.061,.094,.074,.11,.079];
export const names=shells.map(s=>s.name).concat(['双环','棕榈','心语','星芒','金扇','游星','霓虹','蜂巢'],more,featured);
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

// Draw without replacement, keeping only the remaining kinds, never a timeline.
function drawKind(pool){
  const remaining=[];
  return ()=>{
    if(!remaining.length)remaining.push(...pool);
    const i=Math.floor(Math.random()*remaining.length);
    const kind=remaining[i];
    remaining[i]=remaining[remaining.length-1];
    remaining.pop();
    return kind;
  };
}

const spacing=[1.88,1.32,.93,.67,.47];
const pick=list=>list[Math.floor(Math.random()*list.length)];
const columns=[0,1,2,3,4];

export function createShow(){
  const kinds=Array.from(names.keys());
  const aerial=drawKind(kinds.filter(k=>!ground(k)));
  const fountain=drawKind(kinds.filter(ground));
  let active=[], nextLaunch=0, untilFountain=3, energy=.5, initialized=false;

  function ignite(now,boat,x,y,kind,size,delay=0){
    const shot=makeShot(x,y,kind,size,0,boat);
    shot.burst=now+shot.flight+delay;
    active.push(shot);
    return shot;
  }
  function manual(now,x,y,kind,size,delay=0){
    if(active.length>=36)return;
    const boat=columns.reduce((best,i)=>Math.abs(fleet[i]-x)<Math.abs(fleet[best]-x)?i:best);
    ignite(now,boat,clamp(x,.07,.93),clamp(y,.137,.492),kind,size,delay);
  }
  function opening(now,portrait){
    // Start in the middle of a bloom rather than waiting through a dark sky.
    const center=random(.46,.54);
    const seed=(boat,x,y,kind,size,age)=>{
      const shot=makeShot(x,y,kind,size,now-age,boat);
      active.push(shot);
    };
    seed(2,center,portrait?.25:.299,featuredStart,portrait?.231:.26,random(1.02,1.19));
    seed(1,portrait?.27:.186,portrait?.422:.34,pick([1,3,5]),portrait?.156:.196,random(.71,.94));
    seed(3,portrait?.73:.797,portrait?.485:.35,pick([2,3,16]),portrait?.139:.197,random(.55,.73));
    if(!portrait)seed(3,.647,.449,pick([1,2,5]),.115,.65);
  }
  function launch(now,portrait,tempo){
    // Score available launch sites against recent blooms, including manual shots.
    const lanes=portrait?[1,2,3]:columns;
    const cost=lanes.map(i=>{
      let occupied=random(0,.32);
      for(const s of active){
        if(s.ground)continue;
        const dx=(s.x-fleet[i])/(s.size+.06);
        occupied+=Math.max(0,1-Math.abs(dx))*clamp(1-(now-s.burst)/2.6);
      }
      return {boat:i,occupied};
    }).sort((a,b)=>a.occupied-b.occupied);
    const boat=cost[0].boat;
    const size=random(.165,.242)*(portrait?.86:1);
    const altitude=clamp(.5-size+random(-.025,.115),.225,.425);
    const kind=aerial();
    const offset=random(-.052,.052);
    ignite(now,boat,fleet[boat]+offset,altitude,kind,size);
    const pair=cost.find(site=>Math.abs(site.boat-boat)>=2 && site.occupied<.58);
    if(pair && Math.random()<(portrait?.11:.22)+.22*energy){
      ignite(now,pair.boat,fleet[pair.boat]-offset,altitude+.044,kind,size*.83,random(.08,.25));
    }
    if(--untilFountain<=0){
      const side=pick(lanes);
      ignite(now,side,fleet[side],.46,fountain(),random(.12,.18));
      untilFountain=3+Math.floor(Math.random()*3);
    }
    energy=clamp(energy*.8+random(-.18,.38));
    nextLaunch=now+spacing[tempo]*random(.85,1.15)*(1.21-.43*energy)*(portrait?1.12:1);
  }
  function update(now,portrait,tempo){
    active=active.filter(s=>s.burst>now-5.2);
    if(!initialized){
      opening(now,portrait);
      initialized=true;
    }
    // Never catch up missed frames with a backlog of volleys.
    if(now>=nextLaunch && active.length<23)launch(now,portrait,tempo);
    return active.filter(s=>now>=s.burst-s.flight).sort((a,b)=>b.burst-a.burst);
  }
  return {update,manual};
}

