/* A small illustrative world, in scene units (approximately cm for EV3/mBot). */
(function(root){
'use strict';
const obstacles=[{x:0,y:-70},{x:100,y:20}];
let last={x:0,y:0},phase=0,previous=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function reset(){obstacles.splice(0,obstacles.length,{x:0,y:-70},{x:100,y:20});last={x:0,y:0};phase=0;}
function onTrack(x,y){return Math.abs(Math.hypot(x-50,y+20)-75)<=7;}
function update(s,family,automatic=true){
 const blocked=obstacles.some(o=>Math.hypot(s.x-o.x,s.y-o.y)<29)||Math.abs(s.x)>190||Math.abs(s.y)>115;
 if(blocked){s.x=last.x;s.y=last.y;if(s.trail.length)s.trail[s.trail.length-1]=[s.x,s.y];}else last={x:s.x,y:s.y};
 if(!automatic)return;
 const a=s.heading*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
 let distance=250;
 for(const o of obstacles){const x=o.x-s.x,y=o.y-s.y,along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);if(along>=0&&side<=28)distance=Math.min(distance,Math.max(0,along-Math.sqrt(28*28-side*side)-16));}
 s.distance=family==='wedo'?Math.min(100,distance):distance;s.touch=blocked||distance<2;
 const front={x:s.x+dx*20,y:s.y+dy*20},right={x:Math.cos(a)*7,y:Math.sin(a)*7};
 s.lineLeft=onTrack(front.x-right.x,front.y-right.y);s.lineRight=onTrack(front.x+right.x,front.y+right.y);
 const red=Math.hypot(front.x+60,front.y+55)<18;
 s.color=red?'rouge':onTrack(front.x,front.y)?'noir':'blanc';s.brightness=onTrack(front.x,front.y)?10:80;
}
function draw(canvas,s,family){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=Math.min(w/440,h/280),now=performance.now();phase+=(now-previous)/1000*(s.motors[0]||s.motors[1]||0)/8;previous=now;
 c.clearRect(0,0,w,h);c.fillStyle='#eef5e9';c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(k,k);
 c.strokeStyle='#d6e5d3';c.lineWidth=1;for(let x=-220;x<=220;x+=20){c.beginPath();c.moveTo(x,-140);c.lineTo(x,140);c.stroke();}for(let y=-140;y<=140;y+=20){c.beginPath();c.moveTo(-220,y);c.lineTo(220,y);c.stroke();}
 c.strokeStyle='#303b41';c.lineWidth=14;c.beginPath();c.arc(50,-20,75,0,Math.PI*2);c.stroke();c.fillStyle='#e05252';c.beginPath();c.arc(-60,-55,18,0,Math.PI*2);c.fill();
 c.strokeStyle='#4295c4';c.lineWidth=2;c.beginPath();s.trail.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 obstacles.forEach((o,i)=>{c.fillStyle='#e6a329';c.strokeStyle='#8c5815';c.lineWidth=2;c.beginPath();c.roundRect(o.x-13,o.y-13,26,26,5);c.fill();c.stroke();c.fillStyle='#382a15';c.font='bold 16px system-ui';c.textAlign='center';c.fillText(String(i+1),o.x,o.y+6);});
 c.save();c.translate(s.x,s.y);c.rotate(s.heading*Math.PI/180);
 c.fillStyle='#26383d';c.fillRect(-23,-14,9,30);c.fillRect(14,-14,9,30);
 c.fillStyle=family==='wedo'?'#8fc641':family==='ev3'?'#eeeeed':'#349dcc';c.strokeStyle='#26383d';c.lineWidth=2;c.beginPath();c.roundRect(-16,-21,32,43,6);c.fill();c.stroke();
 c.fillStyle=family==='ev3'?'#52676c':'white';c.fillRect(-10,-9,20,12);
 const colors=family==='wedo'?['#e64b4b','#e8a32d','#42ba6b','#348af0','#b85ed4','#fff','#68797e']:family==='ev3'?['#68797e','#e64b4b','#42ba6b','#e8a32d']:['#68797e','#e64b4b','#42ba6b','#348af0','#e8a32d','#b85ed4','#fff'];
 [-8,8].forEach((x,i)=>{c.fillStyle=colors[s.lights[i]];c.beginPath();c.arc(x,13,4,0,7);c.fill();c.fillStyle='white';c.beginPath();c.arc(x,-23,6,0,7);c.fill();c.fillStyle='#26383d';c.beginPath();c.arc(x,-25,2,0,7);c.fill();});
 if(family==='wedo'){c.save();c.rotate(phase);c.strokeStyle='#37672b';c.beginPath();c.moveTo(-9,0);c.lineTo(9,0);c.moveTo(0,-9);c.lineTo(0,9);c.stroke();c.restore();}
 c.restore();c.restore();
}
root.RobotScene={obstacles,reset,update,draw,onTrack,place(index,x,y){obstacles[index]={x:clamp(x,-180,180),y:clamp(y,-105,105)};}};
if(typeof module!=='undefined')module.exports=root.RobotScene;
})(globalThis);
