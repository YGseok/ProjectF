import {BIOMES} from './data.js';
export function drawExploration(c,s,images,time,previewBiome='forest'){
 const e=s.expedition,env=e?.biome||previewBiome,water=env==='water',clock=time/1000;
 c.imageSmoothingEnabled=false;c.clearRect(0,0,896,190);c.fillStyle=water?'#91d1df':'#b8d5c3';c.fillRect(0,0,896,190);
 c.fillStyle=water?'#398fa5':BIOMES[env].color;c.fillRect(0,80,896,110);
 const scroll=e?.phase==='walk'?(clock*28)%110:0;
 for(let i=-1;i<10;i++){
  const x=i*110-scroll;
  if(water){c.fillStyle='#a0d9df';c.fillRect(x+20,112,45,3);c.fillRect(x+60,159,30,2);}
  else{c.fillStyle=env==='mountain'?'#7e8975':'#477648';c.fillRect(x+20,50,35,43);c.fillRect(x+12,63,50,20);c.fillStyle='#759c58';c.fillRect(x+24,45,25,22);c.fillStyle='#cfbb8e';c.fillRect(x,142,112,18);}
 }
 const bob=e?.phase==='walk'?Math.round(Math.sin(clock*10)*2):0,hx=132,hy=100+bob;
 if(water){c.fillStyle='#a77c4c';c.fillRect(hx-10,hy+33,55,10);}
 c.fillStyle='#40503b';c.fillRect(hx+5,hy+26,9,16);c.fillRect(hx+22,hy+26,9,16);c.fillStyle='#f0c58c';c.fillRect(hx+4,hy+4,28,22);c.fillStyle='#d4ad63';c.fillRect(hx-2,hy,39,9);c.fillStyle='#f3dfa3';c.fillRect(hx+5,hy-7,25,12);c.fillStyle='#4e7958';c.fillRect(hx+2,hy+20,30,15);c.fillStyle='#7d6344';c.fillRect(hx-6,hy+17,10,20);c.fillStyle='#334b37';c.fillRect(hx+26,hy+12,4,4);
 if(e?.target&&['encounter','throw','escaped'].includes(e.phase)){
  const image=images[e.target],x=610+(e.phase==='escaped'?(4-e.remaining)*55:0);if(image?.complete&&image.naturalWidth)c.drawImage(image,x,87,70,70);
  if(e.phase==='encounter'){c.fillStyle='#fff6d6';c.fillRect(x+28,55,22,24);c.fillStyle='#a45734';c.font='bold 22px sans-serif';c.fillText('!',x+35,75);}
 }
 if(e?.phase==='throw'){
  const progress=Math.min(1,(3-e.remaining+(clock%1))/3),x=190+progress*440,y=125-Math.sin(progress*Math.PI)*95;c.fillStyle='#324d60';c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fill();c.fillStyle='#8caad7';c.beginPath();c.arc(x,y,7,Math.PI,0);c.fill();c.fillStyle='#fff5d8';c.fillRect(x-7,y,14,5);
 }
 if(e&&['caught','waiting'].includes(e.phase)){c.fillStyle='#fff7dc';c.beginPath();c.arc(650,145,12,0,Math.PI*2);c.fill();c.fillStyle='#6a94c8';c.fillRect(640,133,20,10);c.fillStyle='#385064';c.fillRect(639,144,22,3);}
}
