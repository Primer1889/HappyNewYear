import {shell, shells, clamp, random} from '../src/shells.js';
import {more,baseKind,ground} from '../src/collection.js';

export const acts=['海港初璀','流光追月','星际漫游','心映香江','霓彩交响','金雨迎新'];
export const duration=720;
export const fleet=[.102,.295,.50,.699,.891];
export const depth=[.061,.094,.074,.11,.079];
export const names=shells.map(s=>s.name).concat(['双环','棕榈','心语','星芒','金扇','游星','霓虹','蜂巢'],more);
const base=[0,1,2,3,4,5,2,0,1,4,0,3,5,4];
const palette=[
  [0,1,4,7,1,0],[2,4,6,0,9,2],[9,6,11,13,3,4],
  [8,1,3,8,6,0],[12,5,3,2,11,13],[0,1,7,4,10,0]
];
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

// Each 20-second phrase has a different flight formation. Times refer to
// bursts, so rockets with unequal climbs still arrive on the same beat.
export function score(portrait){
  const events=[];
  const fire=(time,boat,k,y,r,dx=0)=>{
    if(time>=duration-2.7)return;
    let x=fleet[boat]+dx;
    if(portrait){
      x=.5+(x-.5)*.81;
      y+=.062*Math.abs(boat-2);
      r*=.86;
    }
    events.push(makeShot(clamp(x,.067,.933),y,k,r,time,boat));
  };
  if(portrait) {
    fire(-.98,3,0,.235,.238,-.05);fire(-.69,1,1,.33,.172,-.105);fire(-.59,3,2,.398,.126,.088);
  }else{
    fire(-.82,0,1,.331,.188,.084);fire(-1.02,2,0,.276,.245,-.008);
    fire(-.63,4,3,.302,.18,-.103);fire(-.83,3,2,.436,.103,-.052);
  }
  fire(.78,1,4,.39,.136,.016);fire(1.29,4,7,.384,.148,-.03);
  const motifs=[
    [0,1,2,3,4,5],[3,0,4,1,5,2],[4,3,2,1,0,5],
    [1,2,0,3,4,5],[2,4,5,3,0,1],[4,3,5,2,1,5]
  ];
  for(let phrase=0;phrase<36;phrase++){
    const act=Math.floor(phrase/6);
    const mode=motifs[act][phrase%6], colors=palette[act];
    const steps=[19,17,18,15,22,23][act]+phrase%3;
    for(let i=0;i<steps;i++){
      const t=phrase*20+i*20/steps;
      if(t<2.15 || t>702)continue;
      const color=colors[(i+phrase)%6], alternate=colors[(i+3+phrase)%6];
      const small=.112+.029*Math.sin(t*.83), high=.204+.03*Math.cos(t*1.65);
      const side=(i+act)%2;
      const column=4-Math.abs(4-(i+phrase)%8);
      const pair=(outer,type,r,y,lag)=>{
        const b=outer?0:1;
        fire(t,b,type,y,r,.04);
        fire(t+lag,4-b,type,y,r,-.04);
      };
      switch(mode){
        case 0: // solo high shells, paired lower responses
          if(i%3===2)pair(true,alternate,.116,.432,.12);
          else fire(t,1+(i+phrase)%3,color,.264+.064*side,high,.068*Math.sin(i));
          break;
        case 1:
          if(i%3===0)fire(t,2,color,.264,.23);
          else pair(i%3===2,alternate,.138+.02*side,.36+side*.056,.24);
          break;
        case 2:
          fire(t,column,color,.274+Math.abs(2-column)*.068,.178,.064*Math.sin(i));
          if(i%3===1)fire(t+.38,4-column,alternate,.47,small);
          break;
        case 3:
          if(i%4===0){
            for(const b of (portrait?[1,3]:[0,1,2,3,4]))fire(t+b*.105,b,10,.496,.105);
          }else fire(t,side?3:1,color,.267+.07*(i%3),high,.105*(side?-1:1));
          break;
        case 4:
          if(i%4===0)fire(t,2,act===3?8:color,.28,.25);
          else {
            fire(t,side?0:4,alternate,.384,.164,side?.175:-.175);
            if(i%3===2)fire(t+.16,side?4:0,color,.35,.171,side?-.175:.175);
          }
          break;
        case 5:
          if(i%3===0)pair(true,color,.146,.36,.06);
          else if(i%3===1)pair(false,alternate,.167,.305,.12);
          else fire(t,2,color,.26,.241);
      }
      if(i===steps-1 && !portrait)fire(t+.29,2,act%2?4:0,.256,.223);
    }
  }
  for(let i=0;i<6;i++){
    for(let b=0;b<5;b++){
      if(portrait && (b+i)%2===1)continue;
      const d=Math.abs(b-2);
      fire(703+i*2.27+d*.215,b,[4,1,10,7,5,0][i],.27+.091*d,.22-.047*d);
    }
  }
  fire(716.2,1,4,.335,.177);fire(716.2,3,4,.335,.177);
  fire(716.8,2,0,.266,.274);
  // Accent shells broaden the repertoire without losing the main beats.
  let variation=0;
  for(let i=5;i<events.length && variation<more.length;i+=8){
    const e=events[i],k=14+variation++*37%more.length;
    events[i]=makeShot(e.x,e.height,k,e.size,e.burst,e.boat);
  }
  return events.sort((a,b)=>a.burst-b.burst);
}

