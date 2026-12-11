/* A small illustrative world, in scene units (approximately cm for EV3/mBot). */
(function(root){
'use strict';
const obstacles=[{x:0,y:-70},{x:100,y:20}];
let last={x:0,y:0},phase=0,previous=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TRACK={x:50,y:-20,r:75};
function reset(){obstacles.splice(0,obstacles.length,{x:0,y:-70},{x:100,y:20});last={x:0,y:0};phase=0;}
function onTrack(x,y){return Math.abs(Math.hypot(x-TRACK.x,y-TRACK.y)-TRACK.r)<=7;}
// Ozobot: follow the black circle (clockwise) when it is close, otherwise go straight.
function follow(s,step){
 const dx=s.x-TRACK.x,dy=s.y-TRACK.y,d=Math.hypot(dx,dy)||1;
 if(Math.abs(d-TRACK.r)<30){const tangent=Math.atan2(dx,-dy)*180/Math.PI+90,correction=clamp((d-TRACK.r)*1.5,-40,40);s.heading=tangent+correction;}
 const a=s.heading*Math.PI/180;s.x+=Math.sin(a)*step;s.y-=Math.cos(a)*step;s.trail.push([s.x,s.y]);if(s.trail.length>2000)s.trail.shift();
}
function update(s,family,automatic=true){
 if(family==='makey')return;
 const blocked=obstacles.some(o=>Math.hypot(s.x-o.x,s.y-o.y)<29)||Math.abs(s.x)>190||Math.abs(s.y)>115;
 if(blocked){s.x=last.x;s.y=last.y;if(s.trail.length)s.trail[s.trail.length-1]=[s.x,s.y];if(s.motors.some(Boolean))s.collision=true;}else last={x:s.x,y:s.y};
 if(!automatic)return;
 const a=s.heading*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
 let distance=250;
 for(const o of obstacles){const x=o.x-s.x,y=o.y-s.y,along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);if(along>=0&&side<=28)distance=Math.min(distance,Math.max(0,along-Math.sqrt(28*28-side*side)-16));}
 s.distance=family==='wedo'?Math.min(100,distance):distance;s.touch=blocked||distance<2;
 const ahead=family==='ozobot'?6:20,front={x:s.x+dx*ahead,y:s.y+dy*ahead},right={x:Math.cos(a)*7,y:Math.sin(a)*7};
 s.lineLeft=onTrack(front.x-right.x,front.y-right.y);s.lineRight=onTrack(front.x+right.x,front.y+right.y);
 const red=Math.hypot(front.x+60,front.y+55)<18;
 s.color=red?'rouge':onTrack(front.x,front.y)?'noir':'blanc';s.brightness=onTrack(front.x,front.y)?10:80;
}
const PALETTES={wedo:['#e64b4b','#e8a32d','#42ba6b','#348af0','#b85ed4','#fff','#68797e'],ev3:['#68797e','#e64b4b','#42ba6b','#e8a32d']};
const DEFAULT_PALETTE=['#68797e','#e64b4b','#42ba6b','#348af0','#e8a32d','#b85ed4','#fff'];
const BODY={wedo:'#8fc641',ev3:'#eeeeed',mbot:'#349dcc',spike:'#f5d33c',nxt:'#d9dcdc'};
function drawMakey(canvas,s){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,colors=DEFAULT_PALETTE;
 c.clearRect(0,0,w,h);c.fillStyle=s.lights[0]?colors[s.lights[0]]:'#eef5e9';c.fillRect(0,0,w,h);
 // Board
 c.fillStyle='#f7f7f2';c.strokeStyle='#c8102e';c.lineWidth=4;c.beginPath();c.roundRect(30,170,560,170,18);c.fill();c.stroke();
 const pad=(x,y,key,label,round)=>{c.fillStyle=s.keys[key]?'#ffcf33':'#c8102e';c.beginPath();if(round)c.arc(x,y,34,0,7);else c.roundRect(x-26,y-26,52,52,10);c.fill();c.fillStyle='white';c.font=`bold ${label.length>4?15:22}px system-ui`;c.textAlign='center';c.fillText(label,x,y+(label.length>4?5:8));};
 pad(140,205,'up','↑');pad(140,305,'down','↓');pad(85,255,'left','←');pad(195,255,'right','→');pad(340,255,'space','espace',true);pad(470,255,'click','clic',true);
 c.fillStyle='#c8102e';c.font='bold 14px system-ui';c.textAlign='center';c.fillText('Clavier ou Makey Makey branché',405,322);
 // Message bubble
 c.fillStyle='white';c.strokeStyle='#26383d';c.lineWidth=2;c.beginPath();c.roundRect(60,24,500,120,20);c.fill();c.stroke();
 c.fillStyle='#26383d';c.textAlign='center';
 if(s.image){c.font='72px system-ui';c.fillText(s.image,310,112);}
 else{c.font='bold 32px system-ui';c.fillText(String(s.message||'').slice(0,28),310,96);}
}
const KEYPADS=[['up',140,205],['down',140,305],['left',85,255],['right',195,255],['space',340,255],['click',470,255]];
function makeyKeyAt(x,y){const k=KEYPADS.find(([,px,py])=>Math.hypot(x-px,y-py)<38);return k?k[0]:null;}
function draw(canvas,s,family){
 if(family==='makey')return drawMakey(canvas,s);
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=Math.min(w/440,h/280),now=performance.now();phase+=(now-previous)/1000*(s.motors[0]||s.motors[1]||0)/8;previous=now;
 c.clearRect(0,0,w,h);c.fillStyle='#eef5e9';c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(k,k);
 c.strokeStyle='#d6e5d3';c.lineWidth=1;for(let x=-220;x<=220;x+=20){c.beginPath();c.moveTo(x,-140);c.lineTo(x,140);c.stroke();}for(let y=-140;y<=140;y+=20){c.beginPath();c.moveTo(-220,y);c.lineTo(220,y);c.stroke();}
 c.strokeStyle='#303b41';c.lineWidth=14;c.beginPath();c.arc(TRACK.x,TRACK.y,TRACK.r,0,Math.PI*2);c.stroke();c.fillStyle='#e05252';c.beginPath();c.arc(-60,-55,18,0,Math.PI*2);c.fill();
 c.strokeStyle='#4295c4';c.lineWidth=2;c.beginPath();s.trail.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 obstacles.forEach((o,i)=>{c.fillStyle='#e6a329';c.strokeStyle='#8c5815';c.lineWidth=2;c.beginPath();c.roundRect(o.x-13,o.y-13,26,26,5);c.fill();c.stroke();c.fillStyle='#382a15';c.font='bold 16px system-ui';c.textAlign='center';c.fillText(String(i+1),o.x,o.y+6);});
 c.save();c.translate(s.x,s.y);c.rotate(s.heading*Math.PI/180);
 const colors=PALETTES[family]||DEFAULT_PALETTE;
 if(family==='sphero'||family==='ozobot'){
  const r=family==='sphero'?18:11;
  c.fillStyle=family==='sphero'?'#dfe7ea':'#f4f4f0';c.strokeStyle='#26383d';c.lineWidth=2;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.stroke();
  c.fillStyle=colors[s.lights[0]];c.globalAlpha=s.lights[0]?.85:.35;c.beginPath();c.arc(0,0,r*.62,0,7);c.fill();c.globalAlpha=1;
  c.fillStyle='#26383d';c.beginPath();c.moveTo(0,-r-6);c.lineTo(-5,-r+1);c.lineTo(5,-r+1);c.closePath();c.fill();
 }else{
  c.fillStyle='#26383d';c.fillRect(-23,-14,9,30);c.fillRect(14,-14,9,30);
  c.fillStyle=BODY[family]||'#349dcc';c.strokeStyle='#26383d';c.lineWidth=2;c.beginPath();c.roundRect(-16,-21,32,43,6);c.fill();c.stroke();
  if(family==='spike'){c.fillStyle='white';c.fillRect(-10,-12,20,20);c.fillStyle='#f0a020';for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(s.image&&(i+j)%2===0)c.fillRect(-9+i*4,-11+j*4,3,3);}
  else{c.fillStyle=family==='ev3'||family==='nxt'?'#52676c':'white';c.fillRect(-10,-9,20,12);}
  [-8,8].forEach((x,i)=>{c.fillStyle=colors[s.lights[i]]||colors[0];c.beginPath();c.arc(x,13,4,0,7);c.fill();c.fillStyle='white';c.beginPath();c.arc(x,-23,6,0,7);c.fill();c.fillStyle='#26383d';c.beginPath();c.arc(x,-25,2,0,7);c.fill();});
  if(family==='wedo'){c.save();c.rotate(phase);c.strokeStyle='#37672b';c.beginPath();c.moveTo(-9,0);c.lineTo(9,0);c.moveTo(0,-9);c.lineTo(0,9);c.stroke();c.restore();}
 }
 c.restore();c.restore();
}
root.RobotScene={obstacles,reset,update,draw,onTrack,follow,makeyKeyAt,place(index,x,y){obstacles[index]={x:clamp(x,-180,180),y:clamp(y,-105,105)};}};
if(typeof module!=='undefined')module.exports=root.RobotScene;
})(globalThis);
