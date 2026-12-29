import {random,trajectory} from './shells.js';
import {samplePath} from './particles.js';
import {featuredStart} from './collection.js';

const gold=[1,.53,.18], copper=[1,.36,.085], ivory=[1,.88,.65];
const ice=[.63,.88,1], white=[1,.98,.91], red=[1,.045,.086], mint=[.58,1,.84];
const tau=Math.PI*2;

export function featuredBloom(shot,aspect,density){
  const radius=shot.size*Math.min(1,aspect*1.28);
  const list=shot.stars=[];
  const rotation=random(0,tau);
  // Each cluster has its own origin and fuse. Its stars share the same drag
  // and gravity model as the shells that carry it up into the sky.
  function spray(amount,speed,color,life,trail,options={}){
    const n=Math.round(amount*density);
    const {x=0,y=0,delay=0,gravity=.23,spread=1,tilt=0,drag=1.85,
      glitter=false,strobe=false,width=1,power=1,tail=color}=options;
    for(let i=0;i<n;i++){
      const z=1-2*(i+Math.random())/n;
      const a=rotation+i*2.399963+random(-.06,.06);
      const length=speed*radius*random(.89,1.1);
      const r=length*Math.sqrt(1-z*z);
      const st={
        x:r*Math.cos(a),y:r*Math.sin(a)*spread+tilt*length,z:length*z,
        delay:delay+random(0,.042),life:life*random(.82,1.11),trail:trail*random(.84,1.15),
        width:width*random(.73,1.21),power:power*random(.72,1.19),
        color,tail,glitter,strobe,long:trail>.69,drag:drag*random(.9,1.08),
        g:radius*gravity*random(.85,1.18),wiggle:random(-.001,.001),sway:random(-.001,.001),seed:random(0,60)
      };
      samplePath(st,x,y);
      list.push(st);
    }
  }

  switch(shot.kind-featuredStart){
    case 0:{
      spray(144,1,gold,2.15,1.25,{glitter:true,tail:copper,gravity:.32,drag:1.55});
      // Secondary flowers open exactly at the ends of the carrier trails.
      for(let i=0;i<8;i++){
        const a=rotation+tau*(i+random(-.15,.15))/8;
        const delay=random(.64,.92), distance=radius*random(.87,1.09);
        const carrier={x:distance*Math.cos(a),y:distance*Math.sin(a),z:0,
          g:radius*.23,drag:2,seed:i,sway:0,wiggle:0,delay:0,life:delay,trail:.72,
          color:ivory,tail:gold,width:1.17,glitter:true,long:true,power:1.15};
        samplePath(carrier);
        list.push(carrier);
        const origin={};
        trajectory(carrier,delay,origin);
        spray(31,.16,i%3?ivory:gold,.72,.29,{...origin,delay,drag:4,gravity:.31,width:.81});
      }
      break;
    }
    case 1:{
      spray(133,1.05,ivory,2.65,1.1,{glitter:true,gravity:.51,spread:.73,tilt:-.18,drag:1.38});
      const colors=[ice,[.91,.62,1],red,white,ice,[1,.35,.51],white];
      colors.forEach((color,i)=>{
        const dx=(i-3)*.29;
        spray(44,random(.13,.23),color,1.03,.25,{
          x:radius*dx,y:radius*(.36+Math.abs(dx)*.37+random(-.14,.18)),
          delay:random(.34,.89),drag:3.1,strobe:i%2===0,width:.92
        });
      });
      break;
    }
    case 2:
      spray(101,.37,red,1.36,.44,{power:1.23,glitter:true});
      spray(52,1.08,white,1.63,.91,{width:1.32,glitter:true,tail:[.89,.74,.71],drag:1.65});
      spray(43,1.05,mint,1.47,.12,{delay:.12,width:1.4,strobe:true});
      spray(61,.25,ivory,.68,.3,{delay:.27,drag:3.3});
      break;
    case 3:
      spray(112,1,copper,1.97,1.17,{glitter:true,gravity:.26,drag:1.74});
      spray(154,.88,white,1.85,.069,{delay:.165,strobe:true,width:1.07,gravity:.16});
      spray(29,.19,ivory,.73,.46,{x:radius*.6,y:radius*.7,delay:.78,drag:3.6});
      break;
  }
}
