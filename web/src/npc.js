// FireRed overworld sheets use 16×32 cells; ProjectF's officer is code-native pixel art.
export const NPC_SHEETS={nurse:'nurse.png',hero:'red_normal.png',rocket:'rocket_m.png',boy:'boy.png',lass:'lass.png',camper:'camper.png',woman:'woman_1.png',youngster:'youngster.png'};
export function loadNpcs(onError=()=>{}){
 const result={};for(const [role,file] of Object.entries(NPC_SHEETS)){const image=new Image();image.src='./assets/npc/'+file;image.onerror=()=>onError(file);result[role]=image;}return result;
}
const palette={o:'#303345',b:'#344c80',B:'#5678ad',l:'#7996c5',g:'#ecc65c',h:'#31646b',H:'#558c8c',s:'#efb997',S:'#ffdbb5',e:'#33374c',w:'#eef2e6',k:'#484555'};
const officer={
 down:[
 '.....oooooo.....','....obBBBBbo....','...obBBggBBbo...','..obBBBggBBBbo..','.oooooooooooooo.','.ohhHHHHHHHHhho.','.ohhSSSSSSSShho.','.ohsSeSSSSeSsho.','.ohsSSSSSSSSsho.','..ohsSSSSSShho..','..ohhsSSSshhho..',
 '...hobwwbobho...','...obBlbBlbbo...','...oSbBgbBSSo...','....obBBBboo....','....ooooooo.....','....obBBBbo.....','...obBBBBBbo....','....ooooooo.....','.....sSosS......','.....okoko......','....ookokoo.....'
 ],
 up:[
 '.....oooooo.....','....obBBBBbo....','...obBBBBBBbo...','..obBBBBBBBBbo..','.oooooooooooooo.','.ohhHHHHHHHHhho.','.ohHHHHHHHHHHho.','.ohHHHHHHHHHHho.','.ohHHHHHHHHHHho.','..ohHHHHHHHHho..','..ohhhHHHHhhho..',
 '...hobBBbobho...','...obBlBBlbbo...','...oSbBBBbSSo...','....obBBBboo....','....ooooooo.....','....obBBBbo.....','...obBBBBBbo....','....ooooooo.....','.....sSosS......','.....okoko......','....ookokoo.....'
 ],
 left:[
 '.....oooooo.....','....obBBBBbo....','...obBBgBBBbo...','..obBBBgBBBbo...','.oooooooooooo...','..ohSSshHHHHho..','..oSSSShHHHHho..','..SSSeShHHHHho..','.oSSSSShHHHHho..','..oSSSshHHHho...','...ossHHHHhho...',
 '....obwhHHhho...','...obBbhHHhho...','...obBsSohho....','....obsoBbo.....','....ooooooo.....','....obBBBbo.....','...obBBBBbo.....','....ooooooo.....','.....sSosS......','.....okoko......','....ookokoo.....'
 ]
};
const walkFrames={down:[0,3,0,4],up:[1,5,1,6],left:[2,7,2,8],right:[2,7,2,8]};
export function npcFrame(direction='down',walking=false,time=0){return walking?walkFrames[direction][Math.floor(time/150)%4]:walkFrames[direction][0];}
export function drawNpc(c,images,role,x,y,{direction='down',walking=false,time=0,scale=1}={}){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
 if(direction==='right'){c.translate(16,0);c.scale(-1,1);}
 const phase=walking?Math.floor(time/150)%4:0;
 if(role==='officer'){
  const rows=officer[direction==='right'?'left':direction]||officer.down;
  for(let py=0;py<rows.length;py++)for(let px=0;px<16;px++){const color=palette[rows[py][px]];if(!color)continue;const foot=py>=19?(phase===1?(px<8?-1:1):phase===3?(px<8?1:-1):0):0;c.fillStyle=color;c.fillRect(px,py+10+foot,1,1);}
 }else{
  const image=images[role];if(image?.complete&&image.naturalWidth){
   const frame=role==='nurse'?npcFrame(direction):npcFrame(direction,walking,time);
   if(role==='nurse'&&walking){c.drawImage(image,frame*16,0,16,28,0,0,16,28);const stride=phase===1?1:phase===3?-1:0;c.drawImage(image,frame*16,28,8,4,0,28+stride,8,4);c.drawImage(image,frame*16+8,28,8,4,8,28-stride,8,4);}
   else c.drawImage(image,frame*16,0,16,32,0,0,16,32);
  }
 }
 c.restore();
}
// Visual-only state; never written into a park or its save data.
const parks=new WeakMap();
export function actorPose(park,key,actor,time,{paused=false,speed=1}={}){
 let poses=parks.get(park);if(!poses){poses=new Map();parks.set(park,poses);}
 let p=poses.get(key);if(!p){p={x:actor.x,y:actor.y,fromX:actor.x,fromY:actor.y,start:time,direction:'down',moving:false};poses.set(key,p);}
 if(p.x!==actor.x||p.y!==actor.y){const dx=actor.x-p.x,dy=actor.y-p.y;p.fromX=p.x;p.fromY=p.y;p.x=actor.x;p.y=actor.y;p.start=time;p.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');p.moving=true;}
 const progress=paused?1:Math.min(1,(time-p.start)/(650/Math.max(1,speed)));
 return {x:p.fromX+(p.x-p.fromX)*progress,y:p.fromY+(p.y-p.fromY)*progress,direction:p.direction,walking:!paused&&p.moving&&progress<1,time:time*Math.max(1,speed)};
}
export function prunePoses(park,keys){const poses=parks.get(park);if(poses)for(const key of poses.keys())if(!keys.has(key))poses.delete(key);}
