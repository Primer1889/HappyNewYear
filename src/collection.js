// The original 14 shells retain their show cues. Every additional entry
// specifies a spatial formation, ignition sequence or secondary motion.
import {clamp,random} from './shells.js';
export const families=['经典','花球','流苏','天环','星图','花瓣','飞旋','二响','庭院','喷泉'];
const titles=[
  '牡丹双芯 彩珠三层 菊冠 千轮菊 半红半绿 水母 海胆 光芒十字 孔雀眼 宝石切面 星河球 雨打芭蕉',
  '龙爪柳 垂丝柳 八方瀑布 金椰树 羽毛扇 蛛网 珍珠雨 细雪 扇尾鱼 黄金麦穗 棕榈大道 流星雨',
  '满月 土星 三环相扣 双子星 日食 星轨 莲花环 戒指 旋转轮盘 五线谱 彩虹桥 波纹',
  '五角星 六芒星 方胜 笑脸 蝴蝶结 蝴蝶 四叶草 兔耳 爱心穿箭 皇冠 月牙 流星与星',
  '三瓣兰 四瓣海棠 梅花 雪绒花 七瓣堇 八瓣菊 太阳花 双层荷花 风铃草 蒲公英 荷塘并蒂 花开富贵',
  '双螺旋 涡轮 星云 蛇行 水袖 海浪 飞鸟 鱼群 纸风车 双龙戏珠 螺旋塔 卫星',
  '十字裂变 破壳花 追星 双层雷 鱼尾裂菊 星团 二段锦 连环套 繁星闪裂 天女散花 银河瀑布 金枝玉叶',
  '仙女棒 转盘花 双轮飞舞 火树银花 节节高 金蛇出洞 旋转地花 火花陀螺 追逐跑马 瀑布帘 串串红 步步莲花',
  '火山喷泉 松树喷花 拉丝喷泉 孔雀开屏 左右摇摆 双向交叉 迎宾拱门 竹林 喷泉三叠 冰柱群 麦浪 满堂彩'
];
export const more=titles.flatMap(t=>t.split(' '));
export const group=k=>k<14?0:1+Math.floor((k-14)/12);
export const ground=k=>group(k)>=8;
export const baseKind=k=>[0,1,0,2,1,3,5,4,0,0][group(k)];
const hues=[[1,.52,.1],[1,.12,.19],[.12,1,.77],[.46,.44,1],[1,.31,.65],[1,.81,.44],[.44,.78,1],[1,.94,.82],[.82,.24,1],[.3,1,.32]];
const tau=2*Math.PI,{sin,cos,floor,abs,pow,sqrt}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
function polygon(n,t,inner=1){
  const q=t*2*n, i=floor(q), a=tau*i/(2*n)-Math.PI/2, b=a+Math.PI/n;
  const r=i%2?inner:1,R=i%2?1:inner;
  return [lerp(r*cos(a),R*cos(b),q-i),lerp(r*sin(a),R*sin(b),q-i)];
}
function form(kind,i,n){
  const g=group(kind), id=(kind-14)%12,u=i/n,a=u*tau,theta=i*2.3999632;
  const z=1-2*u,r=sqrt(1-z*z),rand=Math.random(),side=i%2?1:-1;
  let x=r*cos(theta),y=r*sin(theta),delay=0,life=1.68,trail=.53,fall=.046;
  let second=null,spin=0,swirl=0,pulse=false,jet=false,glitter=false;
  let hue=(id+g)%10,sub=(id+g+3)%10;
  const ray=(d,l=1)=>{x=l*cos(d);y=l*sin(d);};
  const band=(b)=>{x*=b;y*=b;};
  const ring=(d,l=1,s=1)=>{x=l*cos(d);y=l*s*sin(d);};
  if(g===1){
    switch(id){
      case 0:if(i%3===0){band(.43);hue=7;delay=.19;}trail=.15;break;
      case 1:band([.35,.7,1][i%3]);hue=[1,2,5][i%3];delay=i%3*.097;break;
      case 2:ray(theta,.94+.095*cos(18*theta));trail=1.24;glitter=true;break;
      case 3:ray(theta,(.25+.75*abs(cos(9*theta)))*sqrt(rand));glitter=true;break;
      case 4:hue=x<0?1:9;delay=.18*abs(x);trail=.26;break;
      case 5:if(i%3){y=-abs(y)*.62;}else{x*=.57;y=rand*.93;swirl=.135;delay=.16;glitter=true;}break;
      case 6:ray(floor(u*32)*tau/32,.34+rand*.73);hue=i%3?5:7;break;
      case 7:if(i%3){ray(floor(u*4)*tau/4+random(-.03,.03),rand*1.11);}else band(.44);break;
      case 8:if(i%3){ring(theta,1,.65);}else{band(.38);hue=3;}glitter=true;break;
      case 9:[x,y]=polygon(8,u);if(i%2){x*=.78;y*=.54;}trail=.17;break;
      case 10:hue=i%10;delay=u*.72;swirl=.067;pulse=true;break;
      case 11:y=y*.54-.36;fall=.33;delay=rand*.86;trail=.23;life=2.25;glitter=true;break;
    }
  }else if(g===2){
    fall=.19;life=2.53;glitter=true;trail=1.09;hue=i%4?0:5;
    switch(id){
      case 0:ray(floor(u*6)*tau/6+rand*.17,.64+rand*.34);spin=side*.64;break;
      case 1:ray(a,.74+rand*.23);y=y*.56-.19;fall=.26;break;
      case 2:ray(floor(u*8)*tau/8+random(-.05,.05),.91+rand*.13);fall=.27;break;
      case 3:ray(-Math.PI*rand,.6+.45*rand);y*=.92;fall=.28;break;
      case 4:ray(-2.63+u*2.1,.92+rand*.11);delay=.21*cos(a)+.21;fall=.125;break;
      case 5:ray(theta,[.34,.63,.84,1][i%4]);trail=1.7;fall=.099;break;
      case 6:y=y*.32-.19;trail=.16;delay=rand*.67;pulse=true;hue=7;fall=.31;break;
      case 7:x=z;y=-rand*.45;swirl=.08;hue=6;trail=.1;fall=.22;delay=rand*.86;break;
      case 8:ray(side*(rand*.57+.74)-Math.PI/2,.53+rand*.42);swirl=.09;break;
      case 9:x=side*rand*(1-u)*.51;y=.37-1.29*u;fall=.115;break;
      case 10:x=side*.56+cos(theta)*.45;y=-abs(sin(theta))*.51;fall=.21;break;
      case 11:x=z-.15;y=-rand*.6;second=[.74,1.27,.23];delay=rand*.62;hue=7;break;
    }
  }else if(g===3){
    fall=.012;trail=.147;ring(a);
    switch(id){
      case 0:band(.98+rand*.04);break;
      case 1:if(i%2){band(.46*r);hue=5;}else{y=.29*y-.29*x;}break;
      case 2:ring(theta,1,.38);{const b=(i%3)*tau/3;[x,y]=[x*cos(b)-y*sin(b),x*sin(b)+y*cos(b)];hue=2*(i%3)+1;}break;
      case 3:ring(theta,.469);x+=side*.49;y+=side*.2;break;
      case 4:if(i%2){band(.72);x+=.23;hue=7;}break;
      case 5:y=y*.19+.32*x;spin=3.28;glitter=true;break;
      case 6:band(.76+.19*cos(a*8));break;
      case 7:if(i%5===0){band(.16);x+=.73;y-=.67;hue=7;}break;
      case 8:if(i%3===0)ray(floor(u*9)*tau/9,rand);spin=1.37;break;
      case 9:ring(theta,.78,.33);y+=((i%5)-2)*.286;hue=i%5;break;
      case 10:ray(-Math.PI*u,1-i%5*.069);y+=.32;hue=i%5;break;
      case 11:ring(theta,[.28,.62,.98][i%3]);delay=.29*(i%3);hue=6;break;
    }
  }else if(g===4){
    fall=.008;trail=.105;
    switch(id){
      case 0:[x,y]=polygon(5,u,.41);break;
      case 1:[x,y]=polygon(3,u,.5);y*=side;break;
      case 2:[x,y]=polygon(4,u,Math.SQRT1_2);if(i%2){[x,y]=[x*.78-y*.78,x*.78+y*.78];}break;
      case 3:if(i%5<3)ring(a);else if(i%5===3){x=cos(Math.PI*u)*.58;y=.19+sin(Math.PI*u)*.37;}else{ring(theta,.078);x+=side*.35;y-=.29;}break;
      case 4:x=sin(a);y=sin(a*2)*.53;break;
      case 5:ray(a,(.15+abs(cos(a)))*(.65+.25*sin(3*a)));y*=1.57;hue=i%2?4:8;break;
      case 6:ray(a,abs(cos(2*a)));break;
      case 7:if(i%2){ring(a,.58);y+=.29;}else{ring(a,.164,2.52);x+=i%4?.27:-.27;y-=.59;}break;
      case 8:if(i%3){x=.82*pow(abs(sin(a)),3)*Math.sign(sin(a));y=(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a))/20;hue=1;}else{x=z;y=-.55*z;hue=7;}break;
      case 9:x=z;y=i%4===0?.42:-.62+abs(sin(3*Math.PI*u))*.64;break;
      case 10:ring(a);if(x>0)x=x*.44-.16*(1-y*y);break;
      case 11:if(i%2){[x,y]=polygon(5,u,.4);x=x*.47+.43;y=y*.47-.31;}else{x=-u;y=u*u*.76-.25+i%6*.057;}break;
    }
  }else if(g===5){
    const count=[3,4,5,6,7,8,14,8,5,17,6,10][id];
    const l=.21+.78*pow(abs(cos(a*count/2)),.72);
    ray(a-Math.PI/2,l);trail=.32;fall=.021;
    if(id===3){x*=.85;y*=.85;glitter=true;hue=6;}
    if(id===5){spin=.58;trail=.48;}
    if(id===6){hue=5;if(i%3===0){ring(a,.57);hue=0;}}
    if(id===7){if(i%2){ray(a+Math.PI/8,.64*l);hue=1;}y=.78*y-.14;}
    if(id===8){x*=.82+.39*y;y+=.18;fall=.12;hue=3;}
    if(id===9){second=[cos(a)*.55,-abs(sin(a))*.52,.8];trail=.08;glitter=true;}
    if(id===10){band(.48);x+=side*.5;hue=side===1?1:4;}
    if(id===11){if(i%2){ray(a,.6);delay=.38;hue=0;}spin=side*.77;glitter=true;}
  }else if(g===6){
    trail=.46;life=2.08;
    switch(id){
      case 0:ray(a*1.5,u*side);spin=2.5;break;
      case 1:ray(floor(u*9)*tau/9,.5+.53*rand);spin=1.1*rand;break;
      case 2:ray(a*2,u);spin=1.53;delay=u*.68;swirl=.09;break;
      case 3:ray(theta,.9);swirl=.19;trail=.23;break;
      case 4:x=z;y=sin(a)*.66;swirl=.13;spin=1.22;break;
      case 5:x=z;y=.45*sin(3*a);swirl=.1;delay=u*.84;break;
      case 6:x=z;y=-.63*abs(z)+.15*cos(2*a);second=[-.36,-.58,.56];break;
      case 7:ray(theta,.14*r);x+=z*.81;y+=sin(a)*.33;swirl=.17;delay=.28*u;break;
      case 8:ray(floor(u*4)*tau/4+.58*rand,.53+.52*rand);spin=2.5;break;
      case 9:ring(a,.77);if(i%3===0){band(r*.39);hue=5;}else{spin=side*2;delay=abs(sin(a))*.54;}break;
      case 10:x=cos(7*a)*u;y=z*.81;delay=u*.59;swirl=.1;break;
      case 11:if(i%3){band(.33);hue=5;}else{ray(a,.9);delay=u*1.28;spin=2.8;}break;
    }
  }else if(g===7){
    const branches=[5,12,2,6,8,9,3,4,13,7,11,6][id];
    const center=floor(u*branches)*tau/branches, outer=a*branches;
    const split=[.6,.8,.55,.44,.76,.58,.96,.65,.47,.64,.76,.7][id];
    ray(center-Math.PI/2,split);
    let dx=cos(outer)*.37,dy=sin(outer)*.37,t=.65;
    switch(id){
      case 0:dx=cos(i%4*Math.PI/2)*rand*.44;dy=sin(i%4*Math.PI/2)*rand*.44;break;
      case 1:t=.83;dx*=r;dy*=r;glitter=true;break;
      case 2:t=.35+u*.8;dx*=1.44;dy*=.58;break;
      case 3:t=i%2?.51:1.16;dy*=1.5;break;
      case 4:dx*=.62;dy=-abs(dy);fall=.22;break;
      case 5:dx*=rand;dy*=rand;hue=floor(u*branches);break;
      case 6:dy*=1.48;glitter=true;fall=.18;break;
      case 7:dx*=1.33;dy*=1.33;trail=.14;break;
      case 8:pulse=true;t=rand*.36+.65;break;
      case 9:dy=abs(dy)*1.77;fall=.21;glitter=true;break;
      case 10:x=z;y=-rand*.34;dy=rand*1.17;dx*=.29;glitter=true;break;
      case 11:dy=-rand*.67;dx=side*abs(dx);glitter=true;trail=.86;break;
    }
    life=2.09;second=[dx,dy,t];
  }else{
    jet=true;glitter=true;trail=.45;life=1.26;delay=1.33*u;fall=.271;
    const j=rand*.35+.64;
    x=random(-.23,.23);y=-j;
    if(g===8)switch(id){
      case 0:ray(theta,rand*.19);x+=cos(a)*.38;y-=.54+sin(a)*.33;life=.61;fall=.09;break;
      case 1:ray(a*2,.41);y-=.49;spin=1.1;fall=.07;break;
      case 2:ring(a*2,.31);x+=side*.49;y-=.39;fall=.11;break;
      case 3:x=side*rand*.64;y=-1.21+abs(x);break;
      case 4:x*=.56;y=-.28-floor(u*4)*.33;delay=floor(u*4)*.37;break;
      case 5:x=sin(3*a)*.57;y=-.4-u*.65;swirl=.16;break;
      case 6:x=cos(a*3)*.96;y=-abs(sin(a*3))*.38;life=.8;break;
      case 7:x=cos(4*a)*(.94-u*.72);y=-u*1.16;break;
      case 8:x=z;y=-rand*.42;life=.82;break;
      case 9:x=z;y=-.93;fall=.32;delay=rand*.42;trail=.93;life=1.58;break;
      case 10:x=z;y=-.26-abs(z)*.46;hue=1;pulse=true;break;
      case 11:ring(3*a,.29);x+=(i%3-1)*.65;y-=.49;delay=(i%3)*.44;break;
    }
    else switch(id){
      case 0:x*=1.6;fall=.32;life=1.64;hue=0;break;
      case 1:x=side*rand*(1-u)*.71;y=-u*1.26;delay=rand;break;
      case 2:x*=.48;y*=1.39;trail=1.14;life=1.84;break;
      case 3:ray(-2.9+floor(u*11)*.265,j);delay=rand*.75;break;
      case 4:x=sin(a*1.5)*.8;break;
      case 5:x=side*j*.89;y=-1.06;swirl=.04;break;
      case 6:ray(-Math.PI*u,.95);fall=.064;delay=rand*.44;break;
      case 7:x=(i%7-3)*.22;y=-rand*.48-.36;delay=rand;break;
      case 8:x=(i%3-1)*j*.54;y=-j*(i%3===1?1.3:.67);break;
      case 9:x=(i%5-2)*.33;y=-.42-(i%5)*.17;hue=6;trail=.86;break;
      case 10:x=z;y=-.71-.28*sin(3*a);delay=u*1.8;break;
      case 11:ray(-Math.PI*rand,.42+.78*rand);hue=i%10;break;
    }
  }
  return {x,y,second,spin,swirl,pulse,glitter,delay,life,trail,fall,jet,hue,sub};
}

export function pattern(s,aspect,density){
  const r=s.size*Math.min(1,aspect*1.28);
  const count=Math.round((ground(s.kind)?255:197)*density);
  s.stars=Array.from({length:count},(_,i)=>{
    const f=form(s.kind,i,count),seed=random(0,60);
    const life=f.life*random(.91,1.06),steps=Math.ceil(life*42);
    const st={delay:f.delay+random(0,.027),life,trail:f.trail*random(.83,1.14),seed,
      width:random(.74,1.2),power:random(.79,1.13),strobe:f.pulse,glitter:f.glitter,long:f.glitter,
      color:hues[f.hue%10],tail:f.glitter?hues[5]:hues[f.hue%10],count:steps,dt:life/steps,
      path:new Float32Array((steps+1)*6)};
    for(let j=0;j<=steps;j++){
      const t=st.dt*j,k=j*6,travel=(1-Math.exp(-t*(f.jet?2.35:2.13)))*1.1;
      const b=f.spin*t,dx=cos(b)*f.x-sin(b)*f.y,dy=sin(b)*f.x+cos(b)*f.y;
      const split=f.second?1-Math.exp(-4.5*Math.max(0,t-f.second[2])):0;
      st.path[k]=r*((dx+f.swirl*sin(7*t+seed))*travel+split*(f.second?.[0]||0)+.013*t*t);
      st.path[k+1]=r*(dy*travel+f.fall*t*t+split*(f.second?.[1]||0));
      st.path[k+2]=random(.25,1.2);st.path[k+3]=random(-1,1);
      st.path[k+4]=random(-1,1);st.path[k+5]=random(.44,1.46);
    }
    return st;
  });
}

