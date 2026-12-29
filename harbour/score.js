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
const portraitColumns=[1,2,3];
const nearestBoat=x=>columns.reduce((best,i)=>Math.abs(fleet[i]-x)<Math.abs(fleet[best]-x)?i:best);

export function createShow(){
  const kinds=Array.from(names.keys());
  const aerial=drawKind(kinds.filter(k=>!ground(k) && k<featuredStart));
  const special=drawKind(kinds.slice(featuredStart));
  const nextAerial=drawKind([special,special,aerial,aerial,aerial]);
  const fountain=drawKind(kinds.filter(ground));
  const formation=drawKind(['arch','bowl','slope','stagger']);
  // A volley never consumes the regular show's launch budget or lane slots.
  let active=[], volleys=[], nextLaunch=0, nextSalvo, untilFountain=3, energy=.5, initialized=false;

  function ignite(now,boat,x,y,kind,size,delay=0){
    const shot=makeShot(x,y,kind,size,0,boat);
    shot.burst=now+shot.flight+delay;
    active.push(shot);
    return shot;
  }
  function manual(now,x,y,kind,size,delay=0){
    if(active.length>=26)return;
    ignite(now,nearestBoat(x),clamp(x,.07,.93),clamp(y,.137,.492),kind,size,delay);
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
  function salvo(now,portrait){
    const half=portrait?1:2, profile=formation();
    const span=portrait?random(.20,.29):random(.30,.40);
    const axis=.5+random(-1,1)*Math.min(.10,.425-span);
    const mid=random(.285,.365), amplitude=random(.065,.108);
    const direction=Math.random()<.5?-1:1;
    const radius=random(.18,.22)*(portrait?.82:1);
    // Vary the firing line independently so the trails can converge or fan out.
    const launchAxis=.5+random(-.095,.095);
    const launchSpan=portrait?random(.095,.38):random(.21,.415);
    const center=special(), wings=Math.random()<.5?special():aerial();
    const kinds=[center,wings];
    if(!portrait)kinds.push(aerial());
    const flight=1.36+(.32-mid)*1.2+random(-.085,.085);
    for(let i=-half;i<=half;i++){
      const u=i/half, d=Math.abs(i);
      const arc=2*Math.abs(u)-1;
      const level=profile==='arch'?arc:profile==='bowl'?-arc:
        profile==='slope'?direction*u:direction*(d%2?1:-1);
      const x=axis+span*(u+random(-.15,.15)/half);
      const size=radius*(1-.12*d)*random(.9,1.06);
      const y=clamp(mid+level*amplitude+random(-.032,.032),Math.max(.18,size),.49);
      const origin=clamp(launchAxis+u*launchSpan+random(-.035,.035),.045,.955);
      const shot=makeShot(x,y,kinds[d],size,0,nearestBoat(origin));
      shot.salvo=true;
      shot.launchX=origin;
      shot.flight=flight+random(0,.085);
      shot.burst=now+shot.flight;
      volleys.push(shot);
    }
    nextSalvo=now+random(5,14.8);
  }
  function launch(now,portrait,tempo){
    // Score available launch sites against recent blooms, including manual shots.
    const lanes=portrait?portraitColumns:columns;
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
    const kind=nextAerial()();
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
    volleys=volleys.filter(s=>s.burst>now-5.2);
    if(!initialized){
      opening(now,portrait);
      nextSalvo=now+random(5,8);
      initialized=true;
    }
    // Never catch up missed frames with a backlog of volleys.
    if(now-nextSalvo>1)nextSalvo=now+random(5,8);
    if(now>=nextLaunch && active.length<18)launch(now,portrait,tempo);
    if(now>=nextSalvo)salvo(now,portrait);
    const visible=active.filter(s=>now+s.flight>=s.burst);
    return visible.concat(volleys).sort((a,b)=>b.burst-a.burst);
  }
  return {update,manual};
}

