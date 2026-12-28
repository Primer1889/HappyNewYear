// Small long-exposure portraits for the shell picker.
export function portrait(type,index) {
  const c=document.createElement('canvas');
  c.width=c.height=192;
  const g=c.getContext('2d');
  let seed=76+index;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  g.translate(96,index===0||index===4?86:96);
  g.globalCompositeOperation='lighter';
  function glow(x,y,radius,color,alpha){
    const gradient=g.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent');
    g.globalAlpha=alpha;g.fillStyle=gradient;
    g.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  glow(0,0,96,type.hues[0],.22);
  for(let i=0;i<165;i++){
    const theta=i*2.399+rand()*.06;
    const radius=(.27+.73*Math.sqrt(rand()))*81;
    const hue=type.hues[i%type.hues.length];
    const fall= (index===0||index===4?25:8)*rand();
    const dx=radius*Math.cos(theta),dy=radius*Math.sin(theta);
    const endX=dx,endY=dy+fall;
    const line=g.createLinearGradient(0,0,endX,endY);
    line.addColorStop(0,'#ffb64c50');line.addColorStop(.43,hue+'30');line.addColorStop(1,hue);
    g.globalAlpha=.45+rand()*.55;g.lineWidth=.8+rand()*1.9;
    g.strokeStyle=line;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(dx*.7,dy*.7,endX,endY);g.stroke();
    glow(endX,endY,5+rand()*8,hue,.48);
    glow(endX,endY,1.2+rand()*2.8,'#fff9de',.9);
    if(index===0||index===4)for(let j=0;j<4;j++){
      const u=rand(); glow(dx*u,dy*u+fall*u*u,2,hue,.86);
    }
  }
  glow(0,0,23,'#ffb751',.65); glow(0,0,10,'#fffcec',.98);
  return c;
}
