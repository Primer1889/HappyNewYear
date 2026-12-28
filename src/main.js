import { createElement, Play, Pause, Volume2, VolumeX, SlidersHorizontal, Maximize, Minimize, Sparkles, X } from 'lucide';
import { renderer } from './renderer.js';
import { portrait } from './thumb.js';
import { soundtrack } from './audio.js';
import { shell, shells, random, clamp } from './shells.js';

const $=id=>document.getElementById(id);
const symbol=(el,icon)=>el.replaceChildren(createElement(icon));
let messageTimeout;
function message(text,timeout=3000){
  clearTimeout(messageTimeout);
  $('message').hidden=false;$('message').textContent=text;
  if(timeout)messageTimeout=setTimeout(()=>$('message').hidden=true,timeout);
}
async function main(){
  const lake=$('lake'), view=await renderer(lake);
  const audio=soundtrack(()=>message('声音加载失败，请重新打开页面'));
  const phone=()=>innerWidth/innerHeight<.95;
  const base=()=>view.horizon-.018;
  let shots=[], time=0, last=0, next=.35, auto=true, selected=0, index=0, unmute=true;
  let salvoEnd=0, lastManual=-1;
  const sequence=[
    [.62,.28,4,.217],[.15,.45,1,.154],[.44,.35,0,.282],[.81,.37,3,.203],
    [.25,.29,2,.193],[.56,.39,1,.212],[.75,.27,0,.236],[.37,.36,5,.246],
    [.18,.40,4,.136],[.66,.37,2,.213],[.47,.29,0,.258],[.83,.41,1,.15],
    [.23,.31,3,.219],[.57,.34,5,.226],[.77,.29,4,.197],[.36,.34,1,.242]
  ];
  function opening(){
    shots=(phone() ? [
      [.30,.42,1,.163,-.82],[.61,.25,0,.245,-.97],[.69,.51,2,.143,-.54],[.37,.28,3,.16,.82]
    ] : [
      [.188,.406,1,.203,-.81],[.485,.31,0,.284,-1.05],[.774,.354,3,.214,-.59],
      [.655,.50,2,.119,-.52],[.325,.41,4,.17,.61],[.856,.364,0,.139,1.09]
    ]).map(p=>shell(...p,base()));
  }
  function shoot(x,y,type=selected,r=.21,wait=0){
    if(shots.length>=24)return;
    const s=shell(clamp(x,.045,.955),clamp(y,.114,base()-.136),type,r,0,base());
    s.burst=time+wait+s.flight;
    shots.push(s);
  }
  function runAuto(){
    const [x,y,k,size]=sequence[index++%sequence.length];
    const cx=phone() ? .5+(x-.5)*.72:x;
    shoot(cx+random(-.037,.037),y+random(-.054,.048),k,size*random(.94,1.08));
    if(!phone() && index%4===0)shoot(1-x,random(.42,.54),index%3,.136,.18);
    next=time+random(.8,1.15)*[1.82,1.28,.84,.58,.35][+$('tempo').value]*(phone()?1.17:1);
  }
  function setSound(on){
    audio.enabled=on;unmute=false;
    symbol($('sound'),on?Volume2:VolumeX);
    $('sound').setAttribute('aria-label',on?'关闭声音':'开启声音');
  }
  function unlock(){if(unmute)setSound(true);}
  function manual(x,y){
    if(time-lastManual<.13)return;
    lastManual=time;unlock();
    shoot(x,y,selected,random(.188,.262));
  }
  function salvo(){
    if(salvoEnd>time)return;
    unlock();
    if(phone()){
      shoot(.21,.45,1,.146);shoot(.79,.45,2,.146,.15);
      shoot(.52,.245,4,.205,.54);
      shoot(.37,.40,0,.198,1.35);
      shoot(.64,.27,selected,.234,2.06);
    }else{
      for(let i=0;i<5;i++){
        const fraction=i/4, side=Math.abs(fraction-.5)*2;
        const s=shell(.116+fraction*.768,.274+side*.186,[1,4,0,2,1][i],.253-.103*side,time+1.77-side*.48,base());
        s.lean=(fraction-.5)*.215;
        shots.push(s);
      }
      shoot(.31,.363,0,.212,1.25);shoot(.69,.363,0,.212,1.25);
      shoot(.5,.30,selected,.304,1.76);
    }
    next=salvoEnd=time+3.15;$('salvo').disabled=true;
  }
  const menu=$('types');
  function select(i){
    selected=i;
    for(const [k,el] of [...menu.children].entries())el.setAttribute('aria-pressed',k===i);
  }
  shells.forEach((s,i)=>{
    const el=document.createElement('button');
    el.append(portrait(s,i),s.name);
    el.onclick=()=>{select(i);manual(random(.3,.71),random(.25,.39));};
    menu.append(el);
  });
  select(0);
  symbol($('sound'),VolumeX);symbol($('full'),Maximize);symbol($('settings'),SlidersHorizontal);
  symbol($('close'),X);symbol($('salvo').firstChild,Sparkles);symbol($('auto').firstChild,Pause);
  $('sound').onclick=()=>{
    if(!audio.enabled && +$('volume').value===0){$('volume').value=65;$('volume').oninput();}
    else setSound(!audio.enabled);
  };
  $('auto').onclick=()=>{
    auto=!auto;
    if(auto){unlock();next=time;}
    else shots=shots.filter(s=>s.burst-s.flight<=time);
    symbol($('auto').firstChild,auto?Pause:Play);
    $('auto').setAttribute('aria-pressed',auto);
  };
  $('salvo').onclick=salvo;
  function settings(open){
    $('panel').hidden=!open;
    $('settings').setAttribute('aria-expanded',open);
    wake();
  }
  $('settings').onclick=()=>settings($('panel').hidden);
  $('close').onclick=()=>settings(false);
  $('volume').oninput=()=>{
    const v=+$('volume').value;
    $('level').textContent=v+'%';audio.volume=v/100;setSound(v!==0);
  };
  $('tempo').oninput=()=>{
    $('pace').textContent=['舒缓','稍慢','适中','密集','盛放'][+$('tempo').value];
    next=Math.min(next,time+.18);
  };
  $('quality').onchange=()=>view.quality=$('quality').value;
  $('smoke').onchange=()=>view.smoke=$('smoke').checked;
  let immersive=false,hide;
  function wake(){
    document.body.classList.remove('quiet');clearTimeout(hide);
    if(immersive && $('panel').hidden)hide=setTimeout(()=>document.body.classList.add('quiet'),3100);
  }
  function updateFull(v){
    immersive=v;
    $('full').setAttribute('aria-label',v?'退出全屏':'进入全屏');
    symbol($('full'),v?Minimize:Maximize);wake();
  }
  document.onfullscreenchange=()=>updateFull(!!document.fullscreenElement);
  $('full').onclick=async()=>{
    if(!document.fullscreenEnabled)return updateFull(!immersive);
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{updateFull(!immersive);}
  };
  let held=null;
  function aim(e){return [e.clientX/innerWidth,e.clientY/innerHeight];}
  window.addEventListener('pointermove',e=>{wake();if(held && held.id===e.pointerId)held.pos=aim(e);});
  window.addEventListener('pointerdown',e=>{
    const hidden=document.body.classList.contains('quiet');
    wake();
    if(!$('panel').hidden && !$('panel').contains(e.target) && !$('settings').contains(e.target)){
      settings(false);if(e.target===lake)return;
    }
    if(e.target!==lake || e.button!==0 || hidden && e.clientY<90)return;
    held={id:e.pointerId,pos:aim(e)};
    lake.setPointerCapture(e.pointerId);manual(...held.pos);
  });
  window.onpointerup=window.onpointercancel=window.onblur=()=>{held=null;};
  window.addEventListener('keydown',e=>{
    wake();
    if(e.repeat || e.ctrlKey || e.metaKey || e.altKey)return;
    if(e.key==='Escape'){
      settings(false);
      if(!document.fullscreenElement)updateFull(false);
    }
    if(e.target.closest('select,input'))return;
    if(e.code==='Space' && !e.target.closest('button')){e.preventDefault();salvo();}
    if(/^[1-6]$/.test(e.key))menu.children[Number(e.key)-1].click();
    if(e.code==='KeyM')$('sound').click();
    if(e.code==='KeyF')$('full').click();
  });
  document.onvisibilitychange=()=>{last=0;held=null;audio.visibility(document.hidden);};
  function frame(ms){
    const dt=last?Math.min(.084,(ms-last)*.001):0;
    last=ms;time+=dt;
    shots=shots.filter(s=>time-s.burst<4.95);
    if(auto && time>=next)runAuto();
    if(held && time-lastManual>.31)manual(...held.pos);
    if($('salvo').disabled && time>=salvoEnd)$('salvo').disabled=false;
    if(audio.ready)for(const s of shots){
      const t=time-s.burst;
      if(t>=-s.flight && !s.launched){s.launched=true;if(t+s.flight<.25)audio.launch(s);}
      if(t>=0 && !s.exploded){s.exploded=true;if(t<.16)audio.burst(s);}
    }
    view.draw(shots,time,dt);
    requestAnimationFrame(frame);
  }
  opening();requestAnimationFrame(frame);
}
main().catch(err=>{console.error(err);message('无法启动烟花渲染，请在支持 WebGL 2 的浏览器中打开并开启硬件加速。',0);});
