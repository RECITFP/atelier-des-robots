(function(root){'use strict';
const allowed=new Set(['move','turn','motor','motorOn','stopMotor','stop','light','screen','image','roll','follow','tone','say','wait','waitSensor','repeatStart','ifSensor','end']);
const IMAGES={heart:'❤',happy:'🙂',sad:'🙁',surprised:'😮',yes:'✔',no:'✖',arrow:'⬆',star:'★'};
function validate(blocks){
 if(!Array.isArray(blocks)||!blocks.length||blocks.length>100)throw Error('Ajoute entre 1 et 100 blocs.');
 const stack=[],pairs=new Map(),ids=new Set();
 blocks.forEach((b,i)=>{
  if(!b||!allowed.has(b.kind)||typeof b.id!=='string'||ids.has(b.id))throw Error('Bloc invalide ou dupliqué.');ids.add(b.id);
  for(const [key,min,max] of [['seconds',.1,30],['power',0,100],['port',0,5],['count',1,20],['color',0,6],['note',48,84]])if(!Number.isFinite(b[key])||b[key]<min||b[key]>max)throw Error('Réglage de bloc invalide.');
  if(b.degrees!==undefined&&(!Number.isFinite(b.degrees)||b.degrees<0||b.degrees>720))throw Error('Angle invalide.');
  if(b.threshold!==undefined&&(!Number.isFinite(b.threshold)||b.threshold<0||b.threshold>360))throw Error('Seuil invalide.');
  if(!Number.isInteger(b.count)||!Number.isInteger(b.port)||!Number.isInteger(b.color)||!Number.isInteger(b.note)||typeof b.reverse!=='boolean')throw Error('Paramètre invalide.');
  if(typeof b.text!=='string'||b.text.length>120)throw Error('Texte trop long.');
  if(['repeatStart','ifSensor'].includes(b.kind)){stack.push(i);if(stack.length>4)throw Error('Au plus 4 groupes emboîtés.');}
  if(b.kind==='end'){if(!stack.length)throw Error('Groupe incomplet.');pairs.set(stack.pop(),i);}
 });if(stack.length)throw Error('Groupe incomplet.');return pairs;
}
function state(){return {x:0,y:0,heading:0,trail:[[0,0]],motors:[0,0,0,0,0,0],lights:[0,0],message:'Bonjour !',image:'',distance:50,tiltX:0,tiltY:0,touch:false,force:false,button:false,lineLeft:false,lineRight:false,brightness:70,color:'bleu',gyro:0,sound:20,collision:false,keys:{up:false,down:false,left:false,right:false,space:false,click:false}};}
function matches(b,s,family){
 if(family==='wedo')return ({'Objet proche':s.distance<30,'Objet éloigné':s.distance>70,'Incliné à gauche':s.tiltX< -10,'Incliné à droite':s.tiltX>10,'Incliné vers le haut':s.tiltY>10,'Incliné vers le bas':s.tiltY< -10,'Bien droit':Math.abs(s.tiltX)<=10&&Math.abs(s.tiltY)<=10,'Bouton du hub appuyé':s.button})[b.rule]??false;
 if(family==='makey'){if(!(b.rule in s.keys))throw Error('Touche inconnue.');return !!s.keys[b.rule];}
 switch(b.rule){case 'near':return s.distance<b.threshold;case 'touch':return s.touch;case 'force':return s.force||s.touch;case 'button':return s.button;case 'dark':return s.brightness<b.threshold;case 'color':case 'red':return s.color==='rouge';case 'angle':return Math.abs(s.gyro)>=b.threshold;case 'loud':return s.sound>b.threshold;case 'collision':return s.collision||s.touch;
  case 'line':return s.lineLeft||s.lineRight;case 'noLine':return !s.lineLeft&&!s.lineRight;
  case 'lineLeft':return s.lineLeft;case 'lineRight':return s.lineRight;case 'lineBoth':return s.lineLeft&&s.lineRight;case 'lineNone':return !s.lineLeft&&!s.lineRight;default:throw Error('Condition inconnue.');}
}
// Wheels used by "move" and "turn" in the simulation, per robot.
const WHEELS={ev3:[1,2],nxt:[1,2]};
const DEGREE_TURNS=new Set(['ev3','spike','sphero','ozobot']);
class Runner{
 constructor({family,onChange=()=>{},onActive=()=>{},sound=async()=>{},say=async()=>{},scale=1,hardware=null}={}){Object.assign(this,{family,onChange,onActive,sound,say,scale,hardware});this.state=state();this.running=false;this.token=0;}
 stop(){this.token++;this.running=false;this.state.motors.fill(0);this.onActive(null);this.onChange(this.state);this.hardware?.stop().catch(()=>{});}
 async play(blocks){if(this.running)throw Error('Un programme est déjà en cours.');const pairs=validate(blocks);this.running=true;const token=++this.token,deadline=Date.now()+300000*this.scale;
 const check=()=>{if(token!==this.token)throw Error('Programme arrêté.');if(Date.now()>deadline)throw Error('Pause : limite de 5 minutes.');if(this.hardware&&!this.hardware.ready)throw Error('Robot déconnecté.');};
 const sleep=async(seconds,tick)=>{const steps=Math.max(1,Math.ceil(seconds*20));for(let k=0;k<steps;k++){check();await new Promise(r=>setTimeout(r,seconds*1000*this.scale/steps));check();tick?.(seconds/steps);this.onChange(this.state);}};
 const condition=async b=>this.hardware?this.hardware.condition(b):matches(b,this.state,this.family);
 const drive=async(power,seconds)=>{const s=this.state,[l,r]=WHEELS[this.family]||[0,1];s.motors[l]=power;s.motors[r]=power;s.collision=false;await sleep(seconds,dt=>{s.x+=Math.sin(s.heading*Math.PI/180)*power*dt;s.y-=Math.cos(s.heading*Math.PI/180)*power*dt;s.trail.push([s.x,s.y]);if(s.trail.length>2000)s.trail.shift();});s.motors[l]=s.motors[r]=0;};
 const execute=async(start,end)=>{for(let i=start;i<end;i++){check();const b=blocks[i];this.onActive(b.id);
  if(['repeatStart','ifSensor'].includes(b.kind)){const n=b.kind==='repeatStart'?b.count:(await condition(b)?1:0);for(let j=0;j<n;j++)await execute(i+1,pairs.get(i));i=pairs.get(i);continue;}
  if(b.kind==='end')continue;
  if(b.kind==='waitSensor'){const until=Date.now()+60000*this.scale;while(!await condition(b)){if(Date.now()>until)throw Error('Le capteur n’a pas changé. Essaie encore.');await sleep(.05);}continue;}
  if(b.kind==='wait'){await sleep(b.seconds);continue;}
  if(b.kind==='say'){this.state.message=b.text;this.onChange(this.state);await this.say(b.text);check();continue;}
  if(b.kind==='tone'&&this.hardware?.localTone){await this.sound(b.note,b.seconds);await sleep(b.seconds);continue;}
  if(this.hardware){await this.hardware.action(b,sleep);check();continue;}
  const s=this.state,power=b.power*(b.reverse?-1:1),ports=this.family==='wedo'?(b.port===0?[0,1]:[b.port-1]):[b.port];
  switch(b.kind){
   case 'move':await drive(power,b.seconds);break;
   case 'roll':s.heading=b.degrees;await drive(b.power,b.seconds);break;
   case 'turn':{const duration=DEGREE_TURNS.has(this.family)?b.degrees/90:b.seconds,sign=b.reverse?-1:1;const [l,r]=WHEELS[this.family]||[0,1];s.motors[l]=40*sign;s.motors[r]=-40*sign;await sleep(duration,dt=>{s.heading+=sign*90*dt;s.gyro+=sign*90*dt;});s.motors[l]=s.motors[r]=0;break;}
   case 'follow':{s.motors[0]=s.motors[1]=40;await sleep(b.seconds,dt=>root.RobotScene?.follow?.(s,40*dt));s.motors[0]=s.motors[1]=0;break;}
   case 'motor':case 'motorOn':for(const p of ports)s.motors[p]=power;if(b.kind==='motor'){await sleep(b.seconds);for(const p of ports)s.motors[p]=0;}break;
   case 'stopMotor':for(const p of ports)s.motors[p]=0;break;
   case 'stop':s.motors.fill(0);break;
   case 'light':if(this.family==='mbot'&&b.port>0)s.lights[b.port-1]=b.color;else s.lights=[b.color,b.color];break;
   case 'screen':s.message=b.text;s.image='';break;
   case 'image':s.image=IMAGES[b.text]||'';s.message=s.image;break;
   case 'tone':await this.sound(b.note,b.seconds);await sleep(b.seconds);break;
  }this.onChange(s);
 }};
 try{if(this.hardware)await this.hardware.preflight(blocks);check();
  if(this.hardware?.runProgram){await this.hardware.runProgram(blocks,{check,sleep,onActive:id=>this.onActive(id),say:text=>{this.state.message=text;this.onChange(this.state);return this.say(text);}});return 'Bravo ! Ton programme est terminé.';}
  await execute(0,blocks.length);return 'Bravo ! Ton programme est terminé.';}finally{if(token===this.token)this.stop();}
 }
}
root.RobotEngine={Runner,state,matches,validate,IMAGES};if(typeof module!=='undefined')module.exports=root.RobotEngine;
})(globalThis);
