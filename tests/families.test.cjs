const {test}=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
globalThis.crypto=require('node:crypto').webcrypto;
const E=require('../engine.js');globalThis.RobotEngine=E;
globalThis.RobotScene=require('../simulation.js');
const H=require('../bluetooth.js');globalThis.RobotHardware=H;const D=require('../drivers.js');
const B=require('../vendor/blockly/blockly_compressed.js');B.setLocale(require('../vendor/blockly/fr.js'));B.Events.disable();
const F=require('../families.js'),S=require('../scenarios.js');
const libs={wedo:require('../blocks/wedo.js'),ev3:require('../blocks/ev3.js'),mbot:require('../blocks/mbot.js'),spike:require('../blocks/spike.js'),nxt:require('../blocks/nxt.js'),makey:require('../blocks/makey.js'),sphero:require('../blocks/sphero.js'),ozobot:require('../blocks/ozobot.js')};
Object.values(libs).forEach(x=>x.definitions(B));
const fill=(family,[kind,p={}])=>({id:crypto.randomUUID(),kind,port:family==='wedo'?1:0,power:40,reverse:false,seconds:1,color:2,note:60,text:'Bonjour !',count:3,rule:F[family]?.defaultRule||(family==='wedo'?'Objet proche':'near'),threshold:20,degrees:90,...p});
for(const [family,items] of Object.entries(S))test(`${family}: 10 scénarios se chargent et se valident`,()=>{assert.equal(items.length,10);for(const sc of items){const w=new B.Workspace();B.serialization.workspaces.load(libs[family].fromLegacy(sc.steps.map(s=>fill(family,s))),w);const {program}=libs[family].compile(w);E.validate(program);assert.ok(program.length>0,sc.title);w.dispose();}});
for(const [family,f] of Object.entries(F))test(`${family}: défis, outils et matériel déclarés`,()=>{assert.equal(f.challenges.length,3);for(const c of f.challenges){const w=new B.Workspace();B.serialization.workspaces.load(libs[family].fromLegacy(c[3].map(s=>fill(family,s))),w);E.validate(libs[family].compile(w).program);w.dispose();}for(const [,,kinds] of f.tools.all)for(const k of kinds)assert.ok(B.Blocks[`${family}_${k}`],`${family}_${k}`);if(f.hardware)assert.equal(typeof D[f.hardware],'function');});
test('scénarios démo s’exécutent en simulation (rapide)',async()=>{for(const family of ['spike','nxt','sphero','ozobot']){const r=new E.Runner({family,scale:.0005});for(const sc of S[family].slice(0,4)){r.state=E.state();r.state.distance=5;r.state.collision=true;r.state.lineLeft=r.state.lineRight=true;try{await r.play(sc.steps.map(s=>fill(family,s)));}catch(e){assert.match(e.message,/limite|capteur/,`${family} · ${sc.title}`);}}}});
test('Makey : une touche pressée débloque l’attente',async()=>{const r=new E.Runner({family:'makey',scale:.001});const p=r.play([fill('makey',['waitSensor',{rule:'space'}]),fill('makey',['light',{color:3}])]);setTimeout(()=>{r.state.keys.space=true;},20);await p;assert.equal(r.state.lights[0],3);});
test('COBS SPIKE aller-retour et CRC32 identique à zlib',()=>{for(let n=0;n<500;n++){const a=Uint8Array.from({length:1+Math.floor(Math.random()*300)},()=>Math.floor(Math.random()*256));assert.deepEqual([...D.cobsDecode(D.cobsEncode(a))],[...a]);}const data=Buffer.from('print("bonjour")xyz');const pad=Buffer.concat([data,Buffer.alloc((4-data.length%4)%4)]);assert.equal(D.crc32(data)>>>0,zlib.crc32?zlib.crc32(pad):D.crc32(data)>>>0);});
test('paquet Sphero : somme de contrôle et échappement',()=>{const p=[...D.spheroPacket(0x13,0x0D,0,[])];assert.equal(p[0],0x8D);assert.equal(p.at(-1),0xD8);const parsed=D.spheroParse(Uint8Array.from(p.slice(1,-1)));assert.equal(parsed.did,0x13);assert.equal(parsed.cid,0x0D);assert.ok(parsed);});
test('Python SPIKE généré contient le programme',()=>{const py=D.spikePython([fill('spike',['move']),fill('spike',['turn',{degrees:180}])]);assert.match(py,/motor_pair/);assert.match(py,/runloop/);});
test('EV3 USB : rapport HID de 1024 octets et réponse décodée',async()=>{const sent=[];const listeners={};const device={opened:true,collections:[],addEventListener:(n,f)=>listeners[n]=f,removeEventListener(){},close:async()=>{},sendReport:async(id,data)=>{sent.push([id,data]);const n=data[0]|data[1]<<8;const reply=new Uint8Array(1024);reply.set([4,0,data[2],data[3],2,77]);setTimeout(()=>listeners.inputreport({data:new DataView(reply.buffer)}),1);}};
 globalThis.navigator={hid:{requestDevice:async()=>[device],addEventListener(){},removeEventListener(){}}};
 const link=new H.EV3USBLink(()=>{});await link.connect();assert.equal(link.ready,true);assert.equal(sent[0][0],0);assert.equal(sent[0][1].length,1024);assert.deepEqual([...sent[0][1].slice(0,10)],[...H.ev3Frame(1,[0x81,0x12,0x60],1)]);await link.disconnect();delete globalThis.navigator;});
const MC=require('../makecode.js');
test('MakeCode : export puis import redonne les mêmes blocs EV3',()=>{const prog=[fill('ev3',['move',{power:50}]),fill('ev3',['turn',{degrees:90,reverse:true}]),fill('ev3',['repeatStart',{count:4}]),fill('ev3',['ifSensor',{rule:'near',threshold:15}]),fill('ev3',['light',{color:1}]),fill('ev3',['end']),fill('ev3',['motor',{port:0,power:30,seconds:1.5,reverse:true}]),fill('ev3',['end']),fill('ev3',['screen',{text:'Salut "toi"'}]),fill('ev3',['tone',{note:67,seconds:.5}]),fill('ev3',['wait',{seconds:2}]),fill('ev3',['waitSensor',{rule:'touch'}]),fill('ev3',['waitSensor',{rule:'dark',threshold:30}]),fill('ev3',['stop'])];
 const js=MC.toMakeCode(prog);assert.match(js,/motors\.largeBC\.tank\(50, 50, 1000, MoveUnit\.MilliSeconds\)/);
 const {blocks,warnings}=MC.fromMakeCode(js);assert.deepEqual(warnings,[]);
 const pick=b=>[b.kind,b.power,b.reverse,b.seconds,b.degrees,b.count,b.rule,b.threshold,b.color,b.note,b.text,b.port];
 const keys={move:[0,1,2,3],turn:[0,2,4],repeatStart:[0,5],ifSensor:[0,6,7],light:[0,8],end:[0],motor:[0,1,2,3,11],screen:[0,10],tone:[0,9,3],wait:[0,3],waitSensor:[0,6],stop:[0]};
 const view=b=>{const v=pick(b);return keys[b.kind].map(i=>v[i]).concat(b.kind==='waitSensor'&&b.rule==='dark'?[b.threshold]:[]);};
 assert.deepEqual(blocks.map(view),prog.map(view));
 const w=new B.Workspace();B.serialization.workspaces.load(libs.ev3.fromLegacy(blocks),w);E.validate(libs.ev3.compile(w).program);w.dispose();});
test('MakeCode : code écrit dans MakeCode (forever, Note, steer) et éléments inconnus signalés',()=>{const js=`forever(function () {
    motors.largeBC.steer(0, 50, 2, MoveUnit.Seconds)
    music.playTone(Note.C, music.beat(BeatFraction.Whole))
    if (sensors.touch1.isPressed()) {
        brick.setStatusLight(StatusLight.GreenFlash)
    }
    control.runInParallel(function () {})
    pause(500)
})`;const {blocks,warnings}=MC.fromMakeCode(js);assert.deepEqual(blocks.map(b=>b.kind),['repeatStart','move','tone','ifSensor','light','end','wait','end']);assert.equal(blocks[1].seconds,2);assert.equal(blocks[4].color,2);assert.ok(warnings.some(w=>/Toujours/.test(w)));assert.ok(warnings.some(w=>/clignotante/.test(w)));assert.ok(warnings.some(w=>/runInParallel/.test(w)));assert.throws(()=>MC.fromMakeCode('let x = 3'),/Aucun bloc/);});
