/* Pilotes expérimentaux SPIKE, NXT et Sphero. Protocoles publics, aucun relais distant.
   Non testés sur robots physiques : premiers essais à faire avec un adulte. */
(function(root){'use strict';
const H=root.RobotHardware||require('./bluetooth.js');
const bytes=x=>new Uint8Array(x),u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
const freq=note=>Math.round(440*2**((note-69)/12));
const pause=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------------------------------------------------------------- NXT (Web Serial, Bluetooth SPP) */
// Commandes directes du « Bluetooth Developer Kit » LEGO : trame = longueur (2 octets) + télégramme.
class NXTLink extends H.Link{
 constructor(onStatus){super(onStatus);this.family='nxt';this.buffer=[];}
 frame(telegram){return bytes([...u16(telegram.length),...telegram]);}
 async connect(){if(!navigator.serial)throw Error('Utilise Chrome sur Windows avec Web Serial autorisé.');
  this.port=await navigator.serial.requestPort({filters:[{bluetoothServiceClassId:0x1101}]});
  try{await this.port.open({baudRate:115200});this.writer=this.port.writable.getWriter();this.reader=this.port.readable.getReader();this.readTask=this.readLoop();
   const battery=await this.command([0x0B]),mv=battery[1]|battery[2]<<8;
   if(mv<3000||mv>12000)throw Error('Ce port ne répond pas comme un NXT.');
   // Capteurs standards : 1 toucher, 2 son (%), 3 lumière active (%), 4 ultrasons (I2C).
   for(const [p,type,mode] of [[0,0x01,0x20],[1,0x07,0x80],[2,0x05,0x80],[3,0x0B,0x00]])await this.send([0x05,p,type,mode]);
   this.ready=true;await this.stop();this.onStatus('NXT connecté — piles '+(mv/1000).toFixed(1)+' V. Pilote à valider sur matériel.');
  }catch(e){await this.disconnect();throw e;}
 }
 async readLoop(){try{while(this.reader){const {value,done}=await this.reader.read();if(done)break;this.feed(value);}}catch(e){this.dropped(e.message);}finally{if(this.ready)this.dropped();}}
 feed(data){const b=this.buffer;b.push(...data);if(b.length>4096)throw Error('Réponse trop grande.');
  while(b.length>=2){const n=b[0]|b[1]<<8;if(n<3||n>64)throw Error('Trame NXT invalide.');if(b.length<n+2)return;const t=b.slice(2,n+2);b.splice(0,n+2);if(t[0]===0x02)this.response(t[1],t.slice(2));}}
 write(data){return this.enqueue(async()=>{if(!this.writer)throw Error('Port NXT fermé.');await this.writer.write(data);});}
 send(ops){return this.write(this.frame([0x80,...ops]));}
 async command(ops){const data=await this.ask(this.frame([0x00,...ops]),ops[0]);if(data[0]!==0)throw Error('NXT a refusé la commande.');return data;}
 output(port,power){return this.send([0x04,port,power&255,power?0x05:0,power?0x01:0,0,power?0x20:0,0,0,0,0]);}
 async stop(){this.epoch++;if(this.writer)await this.send([0x04,0xFF,0,0,0,0,0,0,0,0,0]);}
 async disconnect(){try{await this.stop();}catch{}this.dropped('NXT déconnecté.');const r=this.reader,w=this.writer,p=this.port;this.reader=null;this.writer=null;this.port=null;try{await r?.cancel();await this.readTask;r?.releaseLock();w?.releaseLock();await p?.close();}catch{}}
 async input(port){const d=await this.command([0x07,port]);if(!d[2])throw Error('Capteur NXT en prise '+(port+1)+' non prêt.');return new DataView(bytes(d.slice(10,12)).buffer).getInt16(0,true);}
 async ultrasonic(){await this.command([0x0F,3,2,1,0x02,0x42]);
  for(let k=0;k<15;k++){try{if((await this.command([0x0E,3]))[1]>=1)break;}catch{}await pause(30);}
  const d=await this.command([0x10,3]);if(!d[1])throw Error('Capteur à ultrasons (prise 4) illisible.');return d[2];}
 async condition(b){this.require();switch(b.rule){
  case 'touch':return (await this.input(0))>0;
  case 'loud':return (await this.input(1))>b.threshold;
  case 'dark':return (await this.input(2))<b.threshold;
  case 'near':return (await this.ultrasonic())<b.threshold;
  default:throw Error('Condition NXT inconnue.');}}
 async action(b,sleep){this.require();const speed=Math.min(40,b.power)*(b.reverse?-1:1);
  switch(b.kind){
   case 'move':await this.output(1,speed);await this.output(2,speed);await sleep(b.seconds);await this.output(1,0);await this.output(2,0);break;
   case 'turn':{const s=b.reverse?-40:40;await this.output(1,s);await this.output(2,-s);await sleep(b.seconds);await this.output(1,0);await this.output(2,0);break;}
   case 'motor':await this.output(b.port,speed);await sleep(b.seconds);await this.output(b.port,0);break;
   case 'stop':await this.stop();break;
   case 'tone':await this.send([0x03,...u16(freq(b.note)),...u16(b.seconds*1000)]);await sleep(b.seconds);break;
   default:throw Error('Bloc non pris en charge sur NXT réel.');}}
}

/* ---------------------------------------------------------------- SPIKE (Web Bluetooth, protocole LEGO publié) */
// https://lego.github.io/spike-prime-docs/ : COBS modifié, XOR 3, délimiteur 2. Les blocs deviennent un
// programme MicroPython envoyé dans l'emplacement 0 du hub, puis lancé.
const SP={svc:'0000fd02-0000-1000-8000-00805f9b34fb',rx:'0000fd02-0001-1000-8000-00805f9b34fb',tx:'0000fd02-0002-1000-8000-00805f9b34fb'};
function cobsEncode(data){const out=[];let code=0,block=0;const begin=()=>{code=out.length;out.push(0xFF);block=1;};begin();
 for(const byte of data){if(byte>2){out.push(byte);block++;}if(byte<=2||block>84){if(byte<=2)out[code]=byte*84+block+2;begin();}}
 out[code]=block+2;return out;}
function cobsDecode(data){const out=[];const unescape=code=>{if(code===0xFF)return [null,85];let value=Math.floor((code-2)/84),block=(code-2)%84;if(block===0){block=84;value--;}return [value,block];};
 let [value,block]=unescape(data[0]);for(const byte of data.slice(1)){block--;if(block>0){out.push(byte);continue;}if(value!==null)out.push(value);[value,block]=unescape(byte);}return out;}
const spikePack=data=>[...cobsEncode(data).map(b=>b^3),0x02];
const spikeUnpack=frame=>cobsDecode(frame.map(b=>b^3));
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(data,seed=0){const padded=[...data];while(padded.length%4)padded.push(0);let c=(seed^0xFFFFFFFF)>>>0;for(const b of padded)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
const SPIKE_IMAGES={heart:'IMAGE_HEART',happy:'IMAGE_HAPPY',sad:'IMAGE_SAD',surprised:'IMAGE_SURPRISED',yes:'IMAGE_YES',no:'IMAGE_NO',arrow:'IMAGE_ARROW_N',star:'IMAGE_FABULOUS'};
const SPIKE_RULES=new Set(['near','force','color','dark','angle','button']);
function spikePython(blocks){
 const L=['import runloop, motor, motor_pair, color, color_sensor, distance_sensor, force_sensor','from hub import port, light_matrix, light, sound, motion_sensor, button',
  'PORTS = [port.A, port.B, port.C, port.D, port.E, port.F]','COLORS = [color.BLACK, color.RED, color.GREEN, color.BLUE, color.ORANGE, color.PURPLE, color.WHITE]',
  'async def attendre(x):','    try:','        await x','    except TypeError:','        pass',
  'def arreter():','    motor_pair.stop(motor_pair.PAIR_1)','    for p in PORTS:','        try:','            motor.stop(p)','        except Exception:','            pass',
  'async def tourner(direction, degres):','    motion_sensor.reset_yaw(0)','    motor_pair.move(motor_pair.PAIR_1, direction, velocity=200)','    for _ in range(1000):',
  '        if abs(motion_sensor.tilt_angles()[0]) >= degres * 10 - 30:','            break','        await runloop.sleep_ms(10)','    motor_pair.stop(motor_pair.PAIR_1)',
  'def capteur(regle, seuil):','    try:','        if regle == "near":','            d = distance_sensor.distance(port.D)','            return d != -1 and d < seuil * 10',
  '        if regle == "force":','            return force_sensor.pressed(port.C)','        if regle == "color":','            return color_sensor.color(port.E) == color.RED',
  '        if regle == "dark":','            return color_sensor.reflection(port.E) < seuil','        if regle == "angle":','            return abs(motion_sensor.tilt_angles()[0]) >= seuil * 10',
  '        if regle == "button":','            return button.pressed(button.LEFT) > 0','    except Exception:','        print("E:" + regle)','    return False',
  'async def main():','    motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)','    motion_sensor.reset_yaw(0)'];
 let depth=1;const out=s=>L.push('    '.repeat(depth)+s),py=s=>JSON.stringify(String(s));
 blocks.forEach((b,i)=>{
  if(b.kind==='end'){depth--;return;}
  out(`print("B:${i}")`);
  const v=Math.round(Math.min(b.power,40)*10)*(b.reverse?-1:1),ms=Math.round(b.seconds*1000);
  if(['waitSensor','ifSensor'].includes(b.kind)&&!SPIKE_RULES.has(b.rule))throw Error('Condition SPIKE inconnue.');
  switch(b.kind){
   case 'move':out(`await attendre(motor_pair.move_for_time(motor_pair.PAIR_1, ${ms}, 0, velocity=${v}))`);break;
   case 'turn':{let left=b.degrees;while(left>0){const part=Math.min(90,left);out(`await tourner(${b.reverse?-100:100}, ${part})`);left-=part;}break;}
   case 'motor':out(`await attendre(motor.run_for_time(PORTS[${b.port}], ${ms}, ${v}))`);break;
   case 'stop':out('arreter()');break;
   case 'image':out(`light_matrix.show_image(getattr(light_matrix, "${SPIKE_IMAGES[b.text]||'IMAGE_HAPPY'}", light_matrix.IMAGE_HAPPY))`);break;
   case 'screen':out(`await attendre(light_matrix.write(${py(b.text.normalize('NFD').replace(/[̀-ͯ]/g,''))}))`);break;
   case 'light':out(`light.color(light.POWER, COLORS[${b.color}])`);break;
   case 'tone':out(`await attendre(sound.beep(${freq(b.note)}, ${ms}, 100))`);break;
   case 'say':out(`print("S:" + ${py(b.text)})`);out(`await runloop.sleep_ms(${Math.min(10000,1000+b.text.length*90)})`);break;
   case 'wait':out(`await runloop.sleep_ms(${ms})`);break;
   case 'waitSensor':out(`while not capteur("${b.rule}", ${b.threshold}):`);out('    await runloop.sleep_ms(20)');break;
   case 'repeatStart':out(`for _ in range(${b.count}):`);depth++;out('pass');break;
   case 'ifSensor':out(`if capteur("${b.rule}", ${b.threshold}):`);depth++;out('pass');break;
   default:throw Error('Bloc non pris en charge sur SPIKE réel.');
  }
 });
 L.push('    arreter()','runloop.run(main())');return L.join('\n')+'\n';
}
class SpikeLink extends H.BLELink{
 constructor(onStatus){super(onStatus);this.family='spike';this.low=[];this.high=null;this.console='';this.maxPacket=20;this.maxChunk=256;}
 async connect(){if(!navigator.bluetooth)throw Error('Web Bluetooth indisponible. Utilise Chrome compatible sur Windows ou Chromebook.');
  try{this.device=await navigator.bluetooth.requestDevice({filters:[{services:[SP.svc]}],optionalServices:[SP.svc]});
   this.device.addEventListener('gattserverdisconnected',()=>this.dropped());
   const server=await this.device.gatt.connect(),svc=await server.getPrimaryService(SP.svc);
   this.tx=await svc.getCharacteristic(SP.rx);this.rx=await svc.getCharacteristic(SP.tx);
   this.rx.addEventListener('characteristicvaluechanged',e=>{try{this.feed(new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength));}catch(error){this.dropped(error.message);}});
   await this.rx.startNotifications();
   const info=await this.request([0x00],0x01);if(info.length<15)throw Error('Ce hub ne répond pas comme un SPIKE (micrologiciel SPIKE 3 requis).');
   this.maxPacket=Math.max(20,info[9]|info[10]<<8);this.maxChunk=Math.max(16,(info[13]|info[14]<<8)&~3);
   this.ready=true;this.onStatus(`SPIKE connecté — micrologiciel ${info[5]}.${info[6]}. Pilote à valider sur matériel.`);
  }catch(e){await this.disconnect();throw e;}}
 feed(data){for(const b of data){
  if(b===0x01){this.high=[];continue;}
  if(b===0x02){if(this.high){const m=this.high;this.high=null;if(m.length)this.handle(spikeUnpack(m));}else{const m=this.low;this.low=[];if(m.length)this.handle(spikeUnpack(m));}continue;}
  (this.high||this.low).push(b);if(this.low.length>8192)throw Error('Réponse trop grande.');}}
 handle(m){const type=m[0];
  if(type===0x20){if(m[1]===1)this.ended?.();return;}
  if(type===0x21){const end=m.indexOf(0,1);this.console+=new TextDecoder().decode(bytes(m.slice(1,end<0?m.length:end)));const lines=this.console.split('\n');this.console=lines.pop();for(const line of lines)this.onLine?.(line.trim());return;}
  this.response(type,m);}
 write(frame){return this.enqueue(async()=>{if(!this.tx)throw Error('Connexion Bluetooth incomplète.');for(let k=0;k<frame.length;k+=this.maxPacket)await this.tx.writeValueWithoutResponse(bytes(frame.slice(k,k+this.maxPacket)));});}
 request(payload,reply){return this.ask(spikePack(payload),reply);}
 async stop(){this.epoch++;if(this.tx&&this.device?.gatt.connected)await this.write(spikePack([0x1E,1,0])).catch(()=>{});}
 async preflight(blocks){await super.preflight(blocks);spikePython(blocks);}
 async runProgram(blocks,{check,sleep,onActive,say}){this.require();
  const code=new TextEncoder().encode(spikePython(blocks)),name=[...new TextEncoder().encode('program.py')];while(name.length<32)name.push(0);
  await this.request([0x46,0],0x47);
  let r=await this.request([0x0C,...name,0,...u32(crc32(code))],0x0D);if(r[1]!==0)throw Error('Le hub a refusé le programme.');
  let running=0;for(let k=0;k<code.length;k+=this.maxChunk){check();const chunk=[...code.slice(k,k+this.maxChunk)];running=crc32(chunk,running);
   r=await this.request([0x10,...u32(running),...u16(chunk.length),...chunk],0x11);if(r[1]!==0)throw Error('Transfert du programme interrompu.');}
  let done=false;this.ended=()=>{done=true;};
  this.onLine=line=>{if(line.startsWith('B:'))onActive(blocks[Number(line.slice(2))]?.id||null);else if(line.startsWith('S:'))say(line.slice(2));else if(line.startsWith('E:'))this.onStatus('Capteur absent ou mal branché : '+line.slice(2));};
  r=await this.request([0x1E,0,0],0x1F);if(r[1]!==0)throw Error('Le hub n’a pas lancé le programme.');
  try{while(!done)await sleep(.1);}finally{this.onLine=null;this.ended=null;}
 }
 async condition(){throw Error('Avec SPIKE, le programme complet est envoyé au hub.');}
 async action(){throw Error('Avec SPIKE, le programme complet est envoyé au hub.');}
}

/* ---------------------------------------------------------------- Sphero BOLT et Mini (Web Bluetooth, API v2) */
const SPH={api:'00010001-574f-4f20-5370-6865726f2121',cmd:'00010002-574f-4f20-5370-6865726f2121',dos:'00020001-574f-4f20-5370-6865726f2121',force:'00020005-574f-4f20-5370-6865726f2121'};
function spheroPacket(did,cid,seq,data=[],target=null){
 const body=[target?0x3A:0x0A,...(target?[target,0x01]:[]),did,cid,seq&255,...data];
 const chk=0xFF-(body.reduce((a,b)=>a+b,0)&0xFF),out=[0x8D];
 for(const b of [...body,chk]){if(b===0xAB)out.push(0xAB,0x23);else if(b===0x8D)out.push(0xAB,0x05);else if(b===0xD8)out.push(0xAB,0x50);else out.push(b);}
 out.push(0xD8);return out;
}
function spheroParse(raw){const b=[];for(let i=0;i<raw.length;i++){if(raw[i]===0xAB){const n=raw[++i];b.push(n===0x23?0xAB:n===0x05?0x8D:n===0x50?0xD8:NaN);}else b.push(raw[i]);}
 if(b.some(Number.isNaN)||b.length<5)return null;const sum=b.slice(0,-1).reduce((a,x)=>a+x,0);if((0xFF-(sum&0xFF))!==b[b.length-1])return null;
 let i=0;const flags=b[i++];if(flags&0x10)i++;if(flags&0x20)i++;const did=b[i++],cid=b[i++];i++;const error=flags&1?b[i++]:0;return {did,cid,error,data:b.slice(i,-1),response:!!(flags&1)};}
const SPHERO_COLORS=[[0,0,0],[255,0,0],[0,200,0],[0,0,255],[255,110,0],[160,0,200],[255,255,255]];
class SpheroLink extends H.BLELink{
 constructor(onStatus){super(onStatus);this.family='sphero';this.localTone=true;this.seq=0;this.heading=0;this.raw=[];}
 async connect(){if(!navigator.bluetooth)throw Error('Web Bluetooth indisponible. Utilise Chrome compatible sur Windows ou Chromebook.');
  try{this.device=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'SB-'},{namePrefix:'SM-'}],optionalServices:[SPH.api,SPH.dos]});
   this.bolt=this.device.name?.startsWith('SB-');this.interval=this.bolt?75:120;
   this.device.addEventListener('gattserverdisconnected',()=>this.dropped());
   const server=await this.device.gatt.connect();
   const dos=await(await server.getPrimaryService(SPH.dos)).getCharacteristic(SPH.force);
   await dos.writeValueWithResponse(new TextEncoder().encode('usetheforce...band'));
   this.tx=await(await server.getPrimaryService(SPH.api)).getCharacteristic(SPH.cmd);
   this.tx.addEventListener('characteristicvaluechanged',e=>this.feed(new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength)));
   await this.tx.startNotifications();
   await this.send(0x13,0x0D);await pause(400);
   let volts=null;try{const d=await this.ask(spheroPacket(0x13,0x03,this.seq++),0x1303);volts=(d[0]<<8|d[1])/100;}catch{}
   this.ready=true;this.heading=0;await this.stop();
   this.onStatus(`${this.bolt?'Sphero BOLT':'Sphero Mini'} connecté${volts?` — batterie ${volts.toFixed(2)} V`:''}. Pilote à valider sur matériel.`);
  }catch(e){await this.disconnect();throw e;}}
 feed(data){for(const b of data){if(b===0x8D){this.raw=[];continue;}if(b===0xD8){const p=spheroParse(this.raw);this.raw=[];if(p&&p.response){if(p.error)this.onStatus('Le Sphero a signalé une erreur de commande.');this.response(p.did*256+p.cid,p.data);}continue;}this.raw.push(b);if(this.raw.length>512)this.raw=[];}}
 write(packet){return this.enqueue(async()=>{if(!this.tx)throw Error('Connexion Bluetooth incomplète.');for(let k=0;k<packet.length;k+=20)await this.tx.writeValueWithResponse(bytes(packet.slice(k,k+20)));await pause(this.interval||120);});}
 send(did,cid,data=[],target=null){return this.write(spheroPacket(did,cid,this.seq++,data,target));}
 drive(speed,heading){heading=((Math.round(heading)%360)+360)%360;return this.send(0x16,0x07,[Math.min(255,Math.abs(speed)),heading>>8,heading&255,0],this.bolt?0x12:null);}
 async stop(){this.epoch++;if(this.tx&&this.device?.gatt.connected)await this.drive(0,this.heading);}
 async preflight(blocks){await super.preflight(blocks);for(const b of blocks)if(['waitSensor','ifSensor'].includes(b.kind))throw Error('Les capteurs du Sphero ne sont pas encore pris en charge avec le vrai robot. Essaie ce programme en simulation.');if(blocks.some(b=>b.kind==='roll'&&b.seconds>2))throw Error('Premier essai réel : mouvements de 2 secondes maximum.');}
 async condition(){throw Error('Capteurs Sphero non pris en charge en réel.');}
 async action(b,sleep){this.require();const speed=Math.round(Math.min(40,b.power)*255/100);
  switch(b.kind){
   case 'roll':this.heading=b.degrees;await this.drive(speed,this.heading);await sleep(b.seconds);await this.drive(0,this.heading);break;
   case 'move':{const h=b.reverse?this.heading+180:this.heading;await this.drive(speed,h);await sleep(b.seconds);await this.drive(0,h);break;}
   case 'turn':this.heading=(this.heading+(b.reverse?-1:1)*b.degrees+720)%360;await this.drive(0,this.heading);await sleep(.5);break;
   case 'stop':await this.stop();break;
   case 'light':{const [r,g,bl]=SPHERO_COLORS[b.color];if(this.bolt)await this.send(0x1A,0x1C,[0x3F,r,g,bl,r,g,bl],0x11);else await this.send(0x1A,0x0E,[0x00,0x0E,r,g,bl]);break;}
   default:throw Error('Bloc non pris en charge sur Sphero réel.');}}
}

Object.assign(H,{NXTLink,SpikeLink,SpheroLink,spikePython,cobsEncode,cobsDecode,spikePack,spikeUnpack,crc32,spheroPacket,spheroParse});
if(typeof module!=='undefined')module.exports=H;
})(globalThis);
