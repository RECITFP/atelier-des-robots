/* Independent protocol encoders. No vendor application or remote relay is used. */
(function(root){'use strict';
const bytes=x=>new Uint8Array(x), i16=n=>[n&255,(n>>8)&255], lc=n=>[0x83,n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255];
const finite=(n,min,max)=>{if(!Number.isFinite(n)||n<min||n>max)throw Error('Valeur de capteur indisponible.');return n;};
const float=b=>{if(b.length!==4)throw Error('Réponse de capteur incomplète.');return finite(new DataView(bytes(b).buffer).getFloat32(0,true),-1e7,1e7);};
const timed=(mask,speed,ms)=>[0xaf,0,mask,0x81,speed&255,...lc(0),...lc(ms),...lc(0),1];
const ev3Frame=(id,ops,globals=0,reply=true)=>{const body=[...i16(id),reply?0:0x80,globals&255,globals>>8,...ops];return bytes([...i16(body.length),...body]);};
const mbFrame=(id,action,device,params=[])=>bytes([255,85,3+params.length,id,action,device,...params]);
const mbMotors=(l,r)=>mbFrame(0,2,5,[...i16(-l),...i16(r)]);
const stopEV3=[0xa3,0,15,1];
const colors=[[0,0,0],[60,0,0],[0,60,0],[0,0,60],[60,20,0],[40,0,40],[40,40,40]];
class Replies{
 constructor(family,callback){this.family=family;this.callback=callback;this.buffer=[];}
 feed(data){this.buffer.push(...data);if(this.buffer.length>8192)throw Error('Réponse trop grande.');const b=this.buffer;
  while(b.length>=4){if(this.family==='ev3'){const n=b[0]+b[1]*256;if(n<3||n>1024)throw Error('Trame EV3 invalide.');if(b.length<n+2)return;this.callback(b[2]+256*b[3],b.slice(4,n+2));b.splice(0,n+2);}
   else{if(b[0]!==255||b[1]!==85){b.shift();continue;}if(b[2]===13&&b[3]===10){b.splice(0,4);continue;}const t=b[3];if(t===4&&b.length<5)return;const n=({1:1,2:4,3:2,4:1+b[4]})[t];if(!n){b.shift();continue;}if(b.length<n+6)return;if(b[n+4]!==13||b[n+5]!==10){b.shift();continue;}this.callback(b[2],b.slice(3,n+4));b.splice(0,n+6);}
  }
 }
}
class Link{
 constructor(onStatus=()=>{}){this.onStatus=onStatus;this.ready=false;this.epoch=0;this.queue=Promise.resolve();this.pending=new Map();this.seq=0;}
 require(){if(!this.ready)throw Error('Connecte ton robot avant de jouer.');}
 enqueue(fn,epoch=this.epoch){const task=this.queue.catch(()=>{}).then(()=>{if(epoch!==this.epoch)throw Error('Commande annulée.');return fn();});this.queue=task.catch(()=>{});return task;}
 ask(frame,id){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('Le robot ne répond pas. Vérifie la connexion et les capteurs.'));},2500);this.pending.set(id,{resolve,reject,timer});this.write(frame).catch(e=>{const p=this.pending.get(id);if(p){clearTimeout(p.timer);this.pending.delete(id);p.reject(e);}});});}
 response(id,data){const p=this.pending.get(id);if(!p)return;clearTimeout(p.timer);this.pending.delete(id);p.resolve(data);}
 dropped(message='Robot déconnecté. Vérifie ses moteurs.'){this.ready=false;this.epoch++;for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error(message));}this.pending.clear();this.onStatus(message);}
 async preflight(blocks){this.require();for(const b of blocks){if(['move','motor','turn'].includes(b.kind)&&b.seconds>2&&!(this.family==='ev3'&&b.kind==='turn'))throw Error('Premier essai réel : mouvements de 2 secondes maximum.');if(b.kind==='motorOn')throw Error('En mode réel, utilise un moteur temporisé plutôt que Démarrer.');}}
}
class EV3Link extends Link{
 constructor(onStatus){super(onStatus);this.family='ev3';this.parser=new Replies('ev3',(id,data)=>this.response(id,data));}
 async connect(){if(!navigator.serial)throw Error('Utilise Chrome sur Windows avec Web Serial autorisé.');
  this.port=await navigator.serial.requestPort({filters:[{bluetoothServiceClassId:0x1101}]});
  try{await this.port.open({baudRate:115200});this.writer=this.port.writable.getWriter();this.reader=this.port.readable.getReader();this.readTask=this.readLoop();
   const battery=await this.command([0x81,0x12,0x60],1);if(battery.length!==1||battery[0]>100)throw Error('Ce port ne répond pas comme un EV3.');
   this.ready=true;await this.stop();this.onStatus('EV3 connecté — batterie '+battery[0]+' %. Pilote à valider sur matériel.');
  }catch(e){await this.disconnect();throw e;}
 }
 async readLoop(){try{while(this.reader){const {value,done}=await this.reader.read();if(done)break;this.parser.feed(value);}}catch(e){this.dropped(e.message);}finally{if(this.ready)this.dropped();}}
 write(data){return this.enqueue(async()=>{if(!this.writer)throw Error('Port EV3 fermé.');await this.writer.write(data);});}
 async command(ops,globals=0){const id=this.seq=(this.seq%65534)+1;const data=await this.ask(ev3Frame(id,ops,globals),id);if(data[0]!==2)throw Error('EV3 a refusé la commande.');return data.slice(1);}
 async stop(){this.epoch++;if(this.writer)await this.write(ev3Frame(0,stopEV3,0,false));}
 async disconnect(){try{await this.stop();}catch{}this.dropped('EV3 déconnecté.');const r=this.reader,w=this.writer,p=this.port;this.reader=null;this.writer=null;this.port=null;try{await r?.cancel();await this.readTask;r?.releaseLock();w?.releaseLock();await p?.close();}catch{}}
 async sensor(port,mode){this.require();return float(await this.command([0x99,0x1d,0,port,0,mode,1,0x60],4));}
 async condition(b){this.require();switch(b.rule){case 'touch':return finite(await this.sensor(0,0),0,1)>0;case 'near':return finite(await this.sensor(3,0),.1,254)<b.threshold;case 'dark':return finite(await this.sensor(2,0),0,100)<b.threshold;case 'color':return finite(await this.sensor(2,2),0,7)===5;case 'angle':return Math.abs(await this.sensor(1,0))>=b.threshold;case 'button':return (await this.command([0x83,9,2,0x60],1))[0]===1;default:throw Error('Condition EV3 inconnue.');}}
 async action(b,sleep){this.require();const operation=this.epoch;const ensure=()=>{if(operation!==this.epoch)throw Error('Commande annulée.');this.require();};const speed=Math.min(40,b.power)*(b.reverse?-1:1);
  switch(b.kind){case 'move':case 'motor':await this.command(timed(b.kind==='move'?6:1<<b.port,speed,b.seconds*1000));await sleep(b.seconds);break;
   case 'turn':{const start=await this.sensor(1,0),sign=b.reverse?-1:1,deadline=Date.now()+20000;for(;;){await sleep(.01);const angle=await this.sensor(1,0);ensure();if((angle-start)*sign>=b.degrees-3)break;if(Date.now()>deadline)throw Error('Virage interrompu. Vérifie le gyroscope en prise 2 et les roues B/C.');await this.command([...timed(2,sign*20,150),...timed(4,-sign*20,150)]);await sleep(.18);}await this.stop();break;}
   case 'stop':await this.stop();break;
   case 'light':await this.command([0x82,0x1b,[0,2,1,3][b.color]]);break;
   case 'screen':{const text=Array.from(b.text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,24),c=>c.charCodeAt(0)<127?c.charCodeAt(0):63);await this.command([0x84,1,0x84,5,1,0,0,0x84,...text,0,0x84,0]);break;}
   case 'tone':await this.command([0x94,1,20,...lc(Math.round(440*2**((b.note-69)/12))),...lc(b.seconds*1000)]);await sleep(b.seconds);break;
   default:throw Error('Bloc non pris en charge sur EV3 réel.');
  }
 }
}
class BLELink extends Link{
 async writeChar(characteristic,data){if(!characteristic)throw Error('Connexion Bluetooth incomplète.');if(characteristic.properties.write)await characteristic.writeValueWithResponse(bytes(data));else await characteristic.writeValueWithoutResponse(bytes(data));}
 write(data){return this.enqueue(()=>this.writeChar(this.tx,data));}
 async setup(options,service,tx,rx){if(!navigator.bluetooth)throw Error('Web Bluetooth indisponible. Utilise Chrome compatible sur Windows ou Chromebook.');this.device=await navigator.bluetooth.requestDevice(options);this.device.addEventListener('gattserverdisconnected',()=>this.dropped());const server=await this.device.gatt.connect();this.server=server;const svc=await server.getPrimaryService(service);this.tx=await svc.getCharacteristic(tx);if(rx){this.rx=await svc.getCharacteristic(rx);this.rx.addEventListener('characteristicvaluechanged',e=>{try{this.parser.feed(new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength));}catch(error){this.dropped(error.message);}});await this.rx.startNotifications();}}
 async disconnect(){try{await this.stop();}catch{}this.device?.gatt.disconnect();this.dropped('Robot déconnecté.');}
}
class EV3USBLink extends EV3Link {
 /* Câble USB : la brique EV3 se présente comme un périphérique HID (0x0694:0x0005), rapports de 1024 octets sans identifiant.
    Mêmes commandes directes qu’en Bluetooth : seule l’enveloppe change. Fonctionne avec Chrome ou Edge sur Windows, Mac et Chromebook. */
 async connect(){
  if(!navigator.hid)throw Error('Le câble USB nécessite Chrome ou Edge sur ordinateur (Windows, Mac ou Chromebook). Indisponible sur iPad.');
  try{
   const devices=await navigator.hid.requestDevice({filters:[{vendorId:0x0694,productId:0x0005}]});
   if(!devices.length)throw Error('Sélection annulée.');
   this.device=devices[0];if(!this.device.opened)await this.device.open();
   const reports=[];const visit=c=>{reports.push(...(c.outputReports||[]));for(const child of c.children||[])visit(child);};
   for(const c of this.device.collections)visit(c);
   const report=reports.find(r=>r.reportId===0);
   this.reportSize=report?Math.ceil(report.items.reduce((n,i)=>n+i.reportSize*i.reportCount,0)/8):1024;
   if(this.reportSize<32||this.reportSize>1024)this.reportSize=1024;
   this.input=e=>{try{const b=new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);const n=b[0]|b[1]<<8;if(n<3||n+2>b.length)return;this.parser.feed(b.slice(0,n+2));}catch(error){this.disconnect().catch(()=>{});this.dropped(error.message);}};
   this.removed=e=>{if(e.device===this.device)this.dropped('Câble USB débranché. Vérifie les moteurs du robot.');};
   this.device.addEventListener('inputreport',this.input);navigator.hid.addEventListener('disconnect',this.removed);
   const battery=await this.command([0x81,0x12,0x60],1);if(battery.length!==1||battery[0]>100)throw Error('Cet appareil ne répond pas comme un EV3.');
   this.ready=true;await this.stop();this.onStatus('EV3 connecté par câble USB — batterie '+battery[0]+' %. Pilote à valider sur matériel.');
  }catch(e){await this.disconnect();throw e;}
 }
 write(data){return this.enqueue(async()=>{if(!this.device?.opened)throw Error('Câble EV3 débranché.');if(data.length>this.reportSize)throw Error('Commande trop longue pour le câble.');const r=new Uint8Array(this.reportSize);r.set(data);await this.device.sendReport(0,r);});}
 async stop(){this.epoch++;if(this.device?.opened)await this.write(ev3Frame(0,stopEV3,0,false));}
 async disconnect(){try{await this.stop();}catch{}this.dropped('EV3 déconnecté.');const d=this.device;this.device=null;try{d?.removeEventListener('inputreport',this.input);navigator.hid?.removeEventListener('disconnect',this.removed);await d?.close();}catch{}}
}
class MBotLink extends BLELink{
 constructor(onStatus,ports={ultra:3,line:2}){super(onStatus);this.family='mbot';this.ports=ports;this.parser=new Replies('mbot',(id,data)=>this.response(id,data));}
 async connect(){try{await this.setup({filters:[{services:[0xffe1]}],optionalServices:[0xffe1]},0xffe1,0xffe3,0xffe2);const version=await this.get(0,[]);if(version[0]!==4)throw Error('Micrologiciel mBlock non reconnu.');this.ready=true;await this.stop();this.onStatus('Module connecté. Modèle mCore confirmé par l’adulte ; essais physiques à valider.');}catch(e){await this.disconnect();throw e;}}
 get(device,params){const id=this.seq=this.seq%250+1;return this.ask(mbFrame(id,1,device,params),id);}
 async number(device,params){const data=await this.get(device,params);if(data[0]===1&&data.length===2)return data[1];if(data[0]===2)return float(data.slice(1));if(data[0]===3&&data.length===3)return new DataView(bytes(data.slice(1)).buffer).getInt16(0,true);throw Error('Capteur mBot illisible.');}
 async stop(){this.epoch++;if(this.tx&&this.device?.gatt.connected)await this.write(mbMotors(0,0));}
 async condition(b){this.require();if(b.rule==='near')return finite(await this.number(1,[this.ports.ultra]),.1,400)<b.threshold;if(b.rule==='dark')return finite(await this.number(3,[6]),0,1023)/1023*100<b.threshold;if(b.rule==='button')return (await this.number(35,[7,0]))===1;const value=finite(await this.number(17,[this.ports.line]),0,3);if(!Number.isInteger(value))throw Error('Ligne indisponible.');const l=!(value&2),r=!(value&1);return ({lineLeft:l,lineRight:r,lineBoth:l&&r,lineNone:!l&&!r})[b.rule]??false;}
 async action(b,sleep){this.require();const speed=Math.round(Math.min(b.power,40)*255/100)*(b.reverse?-1:1);switch(b.kind){
  case 'move':case 'turn':case 'motor':{let l=0,r=0;if(b.kind==='move')l=r=speed;else if(b.kind==='turn'){l=b.reverse?-80:80;r=-l;}else if(b.port===0)l=speed;else r=speed;await this.write(mbMotors(l,r));await sleep(b.seconds);await this.write(mbMotors(0,0));break;}
  case 'stop':await this.stop();break;
  case 'light':await this.write(mbFrame(0,2,8,[7,2,b.port,...colors[b.color]]));break;
  case 'tone':await this.write(mbFrame(0,2,34,[...i16(Math.round(440*2**((b.note-69)/12))),...i16(b.seconds*1000)]));await sleep(b.seconds);break;
  default:throw Error('Bloc non pris en charge sur mBot réel.');}
 }
}
// Independent HID transport: report 0, length byte followed by mCore serial bytes.
class MBotRadioLink extends MBotLink {
 async connect(){
  if(!navigator.hid)throw Error('La clé 2,4 GHz nécessite Chrome sur ordinateur avec WebHID. Indisponible sur iPad.');
  try{
   const devices=await navigator.hid.requestDevice({filters:[{vendorId:0x0416,productId:0xffff}]});
   if(!devices.length)throw Error('Sélection annulée.');
   this.device=devices[0];await this.device.open();
   const reports=[];const visit=c=>{reports.push(...(c.outputReports||[]));for(const child of c.children||[])visit(child);};
   for(const c of this.device.collections)visit(c);
   const report=reports.find(r=>r.reportId===0);
   this.reportSize=report?Math.ceil(report.items.reduce((n,i)=>n+i.reportSize*i.reportCount,0)/8):0;
   if(this.reportSize<16||this.reportSize>64){this.reportSize=0;throw Error('Format de clé USB non reconnu. Aucun mouvement envoyé.');}
   this.input=e=>{try{if(e.reportId!==0)return;const b=new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);if(!b.length||b[0]===0)return;if(b[0]>b.length-1)throw Error('Rapport USB incomplet.');this.parser.feed(b.slice(1,1+b[0]));}catch(error){this.disconnect().catch(()=>{});this.dropped(error.message);}};
   this.removed=e=>{if(e.device===this.device)this.dropped('Clé USB retirée. Vérifie les moteurs du robot.');};
   this.device.addEventListener('inputreport',this.input);navigator.hid.addEventListener('disconnect',this.removed);
   const version=await this.get(0,[]);
   if(version[0]!==4||version[1]<1)throw Error('Le mBot ne répond pas avec le protocole attendu. Vérifie l’association et son micrologiciel.');
   await this.stop();this.ready=true;this.onStatus('mBot 2,4 GHz connecté — réponse reçue du robot. Pilote expérimental.');
  }catch(e){await this.disconnect();throw e;}
 }
 write(data){return this.enqueue(async()=>{
  if(!this.device?.opened)throw Error('Clé USB déconnectée.');
  if(data.length>this.reportSize-1)throw Error('Commande trop grande pour cette clé.');
  const report=new Uint8Array(this.reportSize);report[0]=data.length;report.set(data,1);
  await this.device.sendReport(0,report);
 });}
 async stop(){this.epoch++;if(this.device?.opened&&this.reportSize)await this.write(mbMotors(0,0));}
 async disconnect(){try{await this.stop();}catch{}this.dropped('Clé 2,4 GHz déconnectée.');
  if(this.removed)navigator.hid?.removeEventListener('disconnect',this.removed);
  if(this.input)this.device?.removeEventListener('inputreport',this.input);
  try{if(this.device?.opened)await this.device.close();}catch{}
 }
}

const W={device:'00001523-1212-efde-1523-785feabcd123',io:'00004f0e-1212-efde-1523-785feabcd123',attach:'00001527-1212-efde-1523-785feabcd123',button:'00001526-1212-efde-1523-785feabcd123',input:'00001560-1212-efde-1523-785feabcd123',config:'00001563-1212-efde-1523-785feabcd123',output:'00001565-1212-efde-1523-785feabcd123'};
class WeDoLink extends BLELink{
 constructor(onStatus){super(onStatus);this.family='wedo';this.kinds={};this.readings={};this.button=null;}
 async subscribe(svc,uuid,callback){const c=await svc.getCharacteristic(uuid);c.addEventListener('characteristicvaluechanged',e=>callback(Array.from(new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength))));await c.startNotifications();return c;}
 async connect(){try{
  await this.setup({filters:[{services:[W.device]}],optionalServices:[W.device,W.io]},W.io,W.output);
  const ds=await this.server.getPrimaryService(W.device),io=await this.server.getPrimaryService(W.io);this.config=await io.getCharacteristic(W.config);
  await this.subscribe(io,W.input,b=>{const p=b[1];if(b.length<3)return;const kind=this.kinds[p];if(kind===35)this.readings[p]={distance:b[2],at:Date.now()};if(kind===34&&b.length>=4)this.readings[p]={x:(b[2]<<24)>>24,y:(b[3]<<24)>>24,at:Date.now()};});
  await this.subscribe(ds,W.button,b=>{if(b.length)this.button=b[0]!==0;});
  await this.subscribe(ds,W.attach,b=>{if(b.length<2||![1,2].includes(b[0]))return;const p=b[0];delete this.readings[p];this.kinds[p]=b[1]===0?0:b[3];if([34,35].includes(this.kinds[p]))this.enqueue(()=>this.writeChar(this.config,[1,2,p,this.kinds[p],0,1,0,0,0,this.kinds[p]===35?1:0,1])).catch(e=>this.dropped(e.message));});
  await this.enqueue(()=>this.writeChar(this.config,[1,2,6,23,1,0,0,0,0,0,0]));this.ready=true;await this.stop();this.onStatus('WeDo connecté. Rebranche les accessoires s’ils ne sont pas détectés.');
 }catch(e){await this.disconnect();throw e;}}
 async stop(){this.epoch++;if(this.tx&&this.device?.gatt.connected){await this.write([1,1,1,0]);await this.write([2,1,1,0]);await this.write([5,3]);}}
 async preflight(blocks){await super.preflight(blocks);for(const b of blocks)if(['motor','motorOn'].includes(b.kind))for(const p of b.port===0?[1,2]:[b.port])if(this.kinds[p]!==1)throw Error('Branche un moteur WeDo dans la prise '+p+'.');}
 async condition(b){this.require();if(b.rule==='Bouton du hub appuyé'){if(this.button===null)throw Error('Appuie une fois sur le bouton du hub, puis relance.');return this.button;}const motion=b.rule.startsWith('Objet'),kind=motion?35:34;const entry=Object.entries(this.kinds).find(([,v])=>v===kind);const r=entry&&this.readings[entry[0]];if(!r||Date.now()-r.at>5000)throw Error('Capteur WeDo absent ou mesure trop ancienne.');return root.RobotEngine.matches(b,{distance:r.distance,tiltX:r.x,tiltY:r.y},'wedo');}
 async action(b,sleep){this.require();const ports=b.port===0?[1,2]:[b.port];switch(b.kind){case 'motor':for(const p of ports){if(this.kinds[p]!==1)throw Error('Moteur débranché.');await this.write([p,1,1,(Math.min(b.power,40)*(b.reverse?-1:1))&255]);}await sleep(b.seconds);for(const p of ports)await this.write([p,1,1,0]);break;case 'stopMotor':for(const p of ports)await this.write([p,1,1,0]);break;case 'light':{const c=[[60,0,0],[60,20,0],[0,60,0],[0,0,60],[40,0,40],[40,40,40],[0,0,0]][b.color];await this.write([6,4,3,...c]);break;}case 'tone':await this.write([5,2,4,...i16(Math.round(440*2**((b.note-69)/12))),...i16(Math.min(b.seconds,3)*1000)]);await sleep(b.seconds);break;default:throw Error('Bloc WeDo non pris en charge en réel.');}}
}
root.RobotHardware={EV3Link,EV3USBLink,MBotLink,MBotRadioLink,WeDoLink,Replies,ev3Frame,mbFrame,mbMotors,timed,Link,BLELink};if(typeof module!=='undefined')module.exports=root.RobotHardware;
})(globalThis);
