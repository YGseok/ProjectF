import {drawNpc} from './npc.js';
// The small head-and-shoulder silhouette follows the Gen I/II swimmer reference.
// Existing role-specific heads stay intact; no ground, hull, or walking legs are drawn.
export function drawSwimmer(c,images,role,x,y,{direction='down',walking=false,time=0,scale=1}={}){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
 const stroke=walking?Math.floor(time/180)%4:0,bob=Math.floor(time/420)%2;
 c.save();c.beginPath();c.rect(0,0,16,29);c.clip();
 drawNpc(c,images,role,0,5+bob,{direction,walking:false,time});c.restore();
 c.fillStyle='#efc5a0';c.fillRect(stroke===1?0:1,27+(stroke===1?1:0),3,2);c.fillRect(stroke===3?13:12,27+(stroke===3?1:0),3,2);
 c.fillStyle='#abdce0';c.fillRect(-1,30,5,1);c.fillRect(12,30,5,1);c.fillRect(4,32,8,1);
 c.fillStyle='#6ab9c8';c.fillRect(stroke<2?-2:1,33,4,1);c.fillRect(stroke<2?13:10,33,4,1);
 c.restore();
}
