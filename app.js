'use strict';
const $=id=>document.getElementById(id), libs={wedo:WeDoBlocks,ev3:EV3Blocks,mbot:MBotBlocks},names={wedo:'WeDo 2.0',ev3:'EV3',mbot:'mBot'};
for(const [k,f] of Object.entries(RobotFamilies)){libs[k]=globalThis[f.lib];names[k]=f.name;}
const X=()=>RobotFamilies[family];
Blockly.setLocale(Blockly.Msg);Object.values(libs).forEach(lib=>lib.definitions(Blockly));
let activeKey=null,family=null,workspace=null,runner=null,hardware=null,program=null,mapping={},loading=false,storageBroken=false,playing=false,connecting=false,saveTimer=null,audioContext=null,oscillators=new Set(),speechDone=null;
const key=()=>activeKey;
let projectBook=null;
const currentProject=()=>projectBook?.items.find(p=>p.id===projectBook.active);
const status=text=>$('status').textContent=text;
function example(){const b=(kind,params={})=>({id:crypto.randomUUID(),kind,port:family==='wedo'?1:0,power:40,reverse:false,seconds:1,color:family==='wedo'?3:2,note:60,text:'Bonjour !',count:4,rule:family==='wedo'?'Objet proche':'near',threshold:20,degrees:90,...params});
 if(X())return RobotScenarios[family][0].steps.map(([k,p={}])=>b(k,{rule:X().defaultRule,count:3,color:2,...p}));
 if(family==='wedo')return [b('light'),b('motor'),b('tone',{seconds:.5})];
 if(family==='ev3')return [b('repeatStart'),b('move'),b('turn'),b('end'),b('screen',{text:'Bravo !'}),b('tone',{seconds:.5})];
 return [b('light',{color:3}),b('move',{seconds:2}),b('turn'),b('tone',{seconds:.5}),b('say',{text:'Bonjour, je suis mBot !'})];
}
let beginner=true;
try{beginner=localStorage.getItem('atelier.level')!=='all';}catch{}
function toolbox(){
 const cat=(name,color,kinds)=>({kind:'category',name,colour:color,contents:kinds.map(kind=>({kind:'block',type:`${family}_${kind}`}))});
 if(X())return {kind:'categoryToolbox',contents:X().tools[beginner?'beginner':'all'].map(([n,c,k])=>cat(n,c,k))};
 if(beginner)return {kind:'categoryToolbox',contents:[cat('▶ Départ','#368641',['start']),cat(family==='wedo'?'⚙ Moteurs':'➜ Bouger','#007d85',family==='wedo'?['motor','stopMotor']:['move','stop']),cat('☀ Lumières','#a65e00',['light']),cat('♫ Sons','#8e429c',['tone']),cat('↻ Actions','#6350ab',['wait','repeatStart'])]};
 return {kind:'categoryToolbox',contents:[cat('▶ Départ','#368641',['start']),cat(family==='wedo'?'⚙ Moteurs':'➜ Bouger','#007d85',family==='wedo'?['motor','motorOn','stopMotor']:['move','turn','motor','stop']),cat(family==='ev3'?'▣ Écran':'☀ Lumières','#a65e00',family==='ev3'?['screen','light']:['light']),cat('♫ Sons','#8e429c',['tone','say']),cat('◉ Capteurs','#256da4',['waitSensor','ifSensor']),cat('↻ Actions','#6350ab',['wait','repeatStart'])]};
}
function updateLevel(){
 $('level-label').textContent=beginner?'Débutant · 7 blocs pour commencer':'Tous les blocs';
 $('more-blocks').textContent=beginner?'＋ Plus de blocs':'− Mode débutant';
 $('more-blocks').setAttribute('aria-expanded',String(!beginner));
 workspace?.updateToolbox(toolbox());
 document.querySelectorAll('.blocklyToolboxCategoryLabel').forEach(label=>{const text=label.textContent,split=text.indexOf(' ');if(split<0)return;const icon=document.createElement('span'),name=document.createElement('span');icon.textContent=text.slice(0,split);icon.setAttribute('aria-hidden','true');name.textContent=text.slice(split+1);label.replaceChildren(icon,name);});
 if(workspace)Blockly.svgResize(workspace);
}

function save(){if(loading||!workspace||storageBroken)return;try{const doc={version:1,family,model:$('model').value,state:Blockly.serialization.workspaces.save(workspace)};if(projectBook){const item=currentProject();if(item){item.doc=doc;item.updated=new Date().toISOString();RobotProjects.write(localStorage,key(),projectBook);}}localStorage.setItem(key(),JSON.stringify(doc));}catch{storageBroken=true;status('Stockage indisponible. Utilise Exporter pour garder ton programme.');}}
function compile(){if(loading||!workspace)return;try{const c=libs[family].compile(workspace);RobotEngine.validate(c.program);program=c.program;mapping=c.mapping;if(!playing)status(storageBroken?'Sauvegarde indisponible : utilise Exporter.':'Tes blocs sont prêts. Touche Jouer !');}catch(e){program=null;status(e.message);}updateButtons();}
function load(state){loading=true;Blockly.Events.disable();try{Blockly.serialization.workspaces.load(state,workspace);workspace.clearUndo();}finally{Blockly.Events.enable();loading=false;}compile();Blockly.svgResize(workspace);}
async function enter(next){if(playing||connecting)return;stopInstruction();await leaveConnection();clearTimeout(saveTimer);save();projectBook=null;family=next;activeKey=`atelier.robot.v1.${family}.${family==='mbot'?$('model').value:'default'}`;$('home').hidden=true;$('workshop').hidden=false;$('robot-title').textContent=`Mes blocs ${names[family]}`;$('mode').value='simulation';$('model-wrap').hidden=family!=='mbot';$('ev3-link-wrap').hidden=family!=='ev3';$('mode-wrap').hidden=!!X()?.noReal;$('sensors').hidden=true;workspace?.dispose();workspace=Blockly.inject('blockly',{renderer:'zelos',media:'vendor/blockly/media/',sounds:false,trashcan:true,toolbox:toolbox(),maxBlocks:100,zoom:{controls:true,wheel:false,startScale:.9,maxScale:1.5,minScale:.45},move:{scrollbars:true,drag:true,wheel:true},grid:{spacing:24,length:2,colour:'#dce8e3',snap:true}});
 RobotScene.reset();runner=new RobotEngine.Runner({family,onChange:render,onActive:id=>workspace?.highlightBlock(id?mapping[id.toUpperCase()]||null:null),sound:tone,say:speak});setupSensors();storageBroken=false;
 try{const raw=localStorage.getItem(key());if(raw){if(raw.length>1e6)throw Error('Sauvegarde trop grande.');const doc=JSON.parse(raw);if(doc.version!==1||doc.family!==family||!doc.state)throw Error('Sauvegarde non reconnue.');load(doc.state);}else load(libs[family].fromLegacy(example()));}catch(e){storageBroken=true;load(libs[family].fromLegacy(example()));status('Sauvegarde conservée mais illisible. Exemple temporaire ; exporte avant de remplacer.');}
 initProjects();updateLevel();renderChallenges();renderScenarios();renderDocs();renderMakecode();applyTheme();workspace.addChangeListener(e=>{if(loading||e.isUiEvent||playing)return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{compile();save();},180);});updateMode();render(runner.state);
}
function supported(){if(X())return X().api==='serial'?!!navigator.serial:X().api==='bluetooth'?!!navigator.bluetooth:false;return family==='mbot'&&$('model').value==='radio'?!!navigator.hid:family==='ev3'?($('ev3-link').value==='usb'?!!navigator.hid:!!navigator.serial):!!navigator.bluetooth&&(family!=='mbot'||$('model').value==='classic');}
function updateButtons(){const real=$('mode').value==='real';$('play').disabled=!program||playing||connecting||(real&&!hardware?.ready);$('connect').disabled=playing||connecting||!supported()||!$('confirm').checked||!!hardware?.ready;$('disconnect').disabled=playing||connecting||!hardware;for(const id of ['mode','model','new','example','import','undo','reset-scene','projects-open','more-blocks'])$(id).disabled=playing||connecting;$('ultra-port').disabled=!!hardware;$('line-port').disabled=!!hardware;$('confirm').disabled=!!hardware||connecting;document.querySelectorAll('[data-challenge],[data-listen]').forEach(b=>b.disabled=playing||connecting||false); }
function updateMode(){const real=$('mode').value==='real';$('connection').hidden=!real;$('simulation-panel').hidden=real;if(real)$('sensors').hidden=true;$('ports-wrap').hidden=family!=='mbot';
 if(X())$('compatibility').textContent=X().compat;
 else if(family==='ev3'&&$('ev3-link').value==='usb')$('compatibility').textContent='EV3 par câble USB — Chrome ou Edge sur Windows, Mac ou Chromebook (WebHID). Branche le câble USB de la brique (port mini-USB « PC » en haut) à l’ordinateur, allume la brique, puis choisis « EV3 » dans la liste. Roues B/C ; capteurs : 1 toucher, 2 gyroscope, 3 couleur, 4 ultrasons. Le virage nécessite le gyroscope. Indisponible sur iPad et Android. Pilote expérimental, non testé sur matériel.';
 else if(family==='ev3')$('compatibility').textContent='EV3 en Bluetooth — Chrome sur Windows : active Bluetooth et Visibilité sur la brique, désactive le mode iPhone/iPad/iPod, puis associe EV3 dans les réglages Bluetooth Windows. Sélectionne son port série ici. Roues B/C ; capteurs : 1 toucher, 2 gyroscope, 3 couleur, 4 ultrasons. Le virage nécessite le gyroscope. Pilote expérimental, non testé sur matériel.';
 else if(family==='wedo')$('compatibility').textContent='WeDo 2.0 — Bluetooth BLE. Appuie sur le bouton du hub puis sélectionne son nom. Rebranche les accessoires après connexion si nécessaire. Pilote expérimental, non testé sur matériel.';
 else if($('model').value==='radio')$('compatibility').textContent='mBot classique — clé USB 2,4 GHz. Chrome sur ordinateur requis (pas iPad). Branche la clé, allume le robot et associe son module à la clé. Sélectionne la clé USB dans la fenêtre. Le robot doit contenir le micrologiciel mCore de communication. Pilote expérimental : essais physiques à valider.';
 else $('compatibility').textContent=$('model').value==='classic'?'mBot classique avec carte mCore et module Bluetooth BLE. Il doit contenir le micrologiciel de communication mBlock. Le nom Bluetooth ne prouve pas le modèle : un adulte doit vérifier la carte. Pilote expérimental.':'Ce modèle est proposé pour identification, mais son pilote réel n’est pas encore disponible. Aucun ordre mCore ne sera envoyé. La simulation commune illustre le mBot classique.';
 if(!supported()&&!(family==='mbot'&&!['classic','radio'].includes($('model').value)))$('compatibility').textContent+=' Ce navigateur ne fournit pas l’API nécessaire.';
 $('sim-label').textContent=family==='mbot'&&$('model').value!=='classic'?'Simulation commune mBot classique':'Simulation '+names[family];renderConnectionGuide();updateButtons();}
async function leaveConnection(){if(hardware){const old=hardware;hardware=null;await old.disconnect().catch(()=>{});}$('connection-status').textContent='Aucun robot connecté.';}
function render(s){if(!family)return;if($('mode').value==='simulation'){RobotScene.update(s,family,$('sensor-source').value==='scene');RobotScene.draw($('scene'),s,family);$('scene-reading').textContent=family==='makey'?'Touche les boutons dessinés, ou utilise le clavier et ton Makey Makey.':`Distance : ${Math.round(s.distance)} ${family==='wedo'?'(relative)':'cm'} · Piste : ${s.lineLeft||s.lineRight?'détectée':'non détectée'}`;}
 const labels=X()?X().motors:family==='ev3'?['A','B','C','D']:family==='mbot'?['M1','M2']:['1','2'];const lightNames=X()?X().lights:family==='wedo'?['rouge','orange','vert','bleu','violet','blanc','éteint']:family==='ev3'?['éteint','rouge','vert','orange']:['éteint','rouge','vert','bleu','orange','violet','blanc'];$('outputs').textContent=X()?.outputs?X().outputs(s):labels.map((l,i)=>`${l} : ${s.motors[i]} %`).join(' · ')+' | Lumière : '+s.lights.map(v=>lightNames[v]).join(' / ');$('speech').textContent=s.message;}
function setupSensors(){const fields=$('sensor-fields');fields.replaceChildren();const add=(key,title,type,min,max,options)=>{const label=document.createElement('label'),text=document.createElement('span'),input=document.createElement(type==='select'?'select':'input');text.textContent=title;label.append(text,input);if(type==='select'){for(const option of options){const o=document.createElement('option');o.value=o.textContent=option;input.append(o);}}else input.type=type;if(type==='range'){input.min=min;input.max=max;input.step=1;}if(['distance','touch','brightness','color','lineLeft','lineRight','collision'].includes(key))input.disabled=$('sensor-source').value==='scene';input.value=runner.state[key];input.checked=!!runner.state[key];const change=()=>{runner.state[key]=type==='checkbox'?input.checked:type==='range'?Number(input.value):input.value;text.textContent=title+(type==='range'?` : ${input.value}`:'');render(runner.state);};input.addEventListener('input',change);change();fields.append(label);};
 if(X()){for(const a of X().sensors)add(...a);return;}
 add('distance',family==='wedo'?'Distance (valeur relative)':'Distance (cm)','range',0,family==='wedo'?100:250);
 if(family==='wedo'){add('tiltX','Inclinaison gauche / droite','range',-45,45);add('tiltY','Inclinaison bas / haut','range',-45,45);}else{add('brightness',family==='mbot'?'Lumière ambiante (%)':'Lumière réfléchie (%)','range',0,100);if(family==='ev3'){add('touch','Capteur tactile appuyé','checkbox');add('gyro','Angle du gyroscope (°)','range',-720,720);add('color','Couleur détectée','select',0,0,['bleu','rouge','vert','blanc','noir']);}else{add('lineLeft','Ligne noire à gauche','checkbox');add('lineRight','Ligne noire à droite','checkbox');}}
 add('button',family==='wedo'?'Bouton du hub appuyé':'Bouton du robot appuyé','checkbox');}
async function tone(note,seconds){try{audioContext??=new AudioContext();await audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain();o.frequency.value=440*2**((note-69)/12);g.gain.value=.08;o.connect(g).connect(audioContext.destination);oscillators.add(o);o.onended=()=>oscillators.delete(o);o.start();o.stop(audioContext.currentTime+seconds);}catch{status('Son indisponible sur cet appareil.');}}
function speak(text){if(!('speechSynthesis'in window))return Promise.resolve();return new Promise(resolve=>{speechDone=resolve;const u=new SpeechSynthesisUtterance(text);u.lang='fr-CA';u.onend=u.onerror=resolve;speechSynthesis.speak(u);setTimeout(resolve,Math.min(10000,1000+text.length*90));});}
function stop(){stopInstruction();runner?.stop();speechDone?.();speechDone=null;if('speechSynthesis'in window)speechSynthesis.cancel();for(const o of oscillators)try{o.stop();}catch{}oscillators.clear();if(playing)status('Programme arrêté.');}
$('play').onclick=async()=>{stopInstruction();compile();if(!program||playing)return;playing=true;clearTimeout(saveTimer);save();updateButtons();$('blockly').inert=true;runner.hardware=$('mode').value==='real'?hardware:null;try{if($('mode').value==='simulation' && 'AudioContext'in window){try{audioContext??=new AudioContext();await audioContext.resume();}catch{}}status('Le robot suit tes blocs…');status(await runner.play(program));}catch(e){status(e.message);}finally{playing=false;$('blockly').inert=false;updateButtons();}};
$('stop').onclick=stop;
$('connect').onclick=async()=>{if(connecting||!supported()||!$('confirm').checked)return;connecting=true;updateButtons();const onStatus=message=>{$('connection-status').textContent=message;if(hardware&&!hardware.ready&&playing)stop();updateButtons();};hardware=X()?new RobotHardware[X().hardware](onStatus):family==='ev3'?new ($('ev3-link').value==='usb'?RobotHardware.EV3USBLink:RobotHardware.EV3Link)(onStatus):family==='wedo'?new RobotHardware.WeDoLink(onStatus):new ($('model').value==='radio'?RobotHardware.MBotRadioLink:RobotHardware.MBotLink)(onStatus,{ultra:Number($('ultra-port').value),line:Number($('line-port').value)});try{$('connection-status').textContent='Choisis ton robot dans la fenêtre du navigateur…';await hardware.connect();}catch(e){$('connection-status').textContent=e.name==='NotFoundError'?'Sélection annulée.':e.message;const old=hardware;hardware=null;await old?.disconnect().catch(()=>{});$('connection-status').textContent=e.name==='NotFoundError'?'Sélection annulée.':e.message;}finally{connecting=false;updateButtons();}};
$('disconnect').onclick=async()=>{stop();await leaveConnection();updateButtons();};
$('mode').onchange=async()=>{stop();await leaveConnection();$('confirm').checked=false;updateMode();};
$('model').onchange=()=>{if(!playing&&!connecting)enter('mbot');};
$('ev3-link').onchange=async()=>{if(playing||connecting)return;try{localStorage.setItem('atelier.ev3link',$('ev3-link').value);}catch{}await leaveConnection();$('confirm').checked=false;updateMode();};
try{const v=localStorage.getItem('atelier.ev3link');if(v)$('ev3-link').value=v;}catch{}
$('confirm').onchange=updateButtons;
$('home-link').onclick=async e=>{e.preventDefault();if(connecting)return;stop();clearTimeout(saveTimer);save();await leaveConnection();$('workshop').hidden=true;$('home').hidden=false;};
for(const button of document.querySelectorAll('[data-family]'))button.onclick=()=>enter(button.dataset.family);
$('sensors-toggle').onclick=()=>{$('sensors').hidden=!$('sensors').hidden;Blockly.svgResize(workspace);};
$('reset-scene').onclick=()=>{RobotScene.reset();runner.state=RobotEngine.state();setupSensors();render(runner.state);};
$('undo').onclick=()=>{workspace.undo(false);compile();save();};$('center').onclick=()=>workspace.scrollCenter();
$('help').onclick=()=>$('help-dialog').showModal();
function replace(state){if(!confirm('Remplacer le programme actuel ? Tu peux d’abord l’exporter.'))return;storageBroken=false;load(state);save();}
$('example').onclick=()=>replace(libs[family].fromLegacy(example()));$('new').onclick=()=>createProject();
$('export').onclick=()=>{const data={version:1,name:currentProject()?.name||'Mon projet',family,model:$('model').value,state:Blockly.serialization.workspaces.save(workspace)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`${(currentProject()?.name||'mes-blocs').replace(/[^a-z0-9àâéèêëîïôùûüç -]/gi,'-')}-${family}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('import').onclick=()=>$('import-file').click();$('import-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>1e6)throw Error('Fichier trop grand.');const doc=JSON.parse(await file.text());if(doc.version!==1||doc.family!==family||!doc.state)throw Error('Ce fichier ne correspond pas à ce robot.');const test=new Blockly.Workspace();try{Blockly.Events.disable();Blockly.serialization.workspaces.load(doc.state,test);RobotEngine.validate(libs[family].compile(test).program);}finally{test.dispose();Blockly.Events.enable();}createProject(doc.state,doc.name||'Projet importé');}catch(error){status('Import refusé : '+error.message);}};
window.addEventListener('resize',()=>{if(workspace)Blockly.svgResize(workspace);});document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();save();}});window.addEventListener('pagehide',()=>{stop();hardware?.disconnect().catch(()=>{});});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});

$('about-open').onclick=()=>$('about-dialog').showModal();

const darkTheme=Blockly.Theme.defineTheme('atelierDark',{base:Blockly.Themes.Classic,componentStyles:{workspaceBackgroundColour:'#17272e',toolboxBackgroundColour:'#20353e',toolboxForegroundColour:'#eef5f7',flyoutBackgroundColour:'#29424c',flyoutForegroundColour:'#eef5f7',flyoutOpacity:1,scrollbarColour:'#78959e',insertionMarkerColour:'#ffffff',insertionMarkerOpacity:0.3}});
let darkMode=matchMedia('(prefers-color-scheme: dark)').matches;
try{const saved=localStorage.getItem('atelier.theme');if(saved==='dark'||saved==='light')darkMode=saved==='dark';}catch{}
function applyTheme(){document.documentElement.dataset.theme=darkMode?'dark':'light';$('theme-toggle').textContent=darkMode?'☀ Mode clair':'☾ Mode sombre';$('theme-toggle').setAttribute('aria-pressed',String(darkMode));workspace?.setTheme(darkMode?darkTheme:Blockly.Themes.Classic);}
$('theme-toggle').onclick=()=>{darkMode=!darkMode;try{localStorage.setItem('atelier.theme',darkMode?'dark':'light');}catch{}applyTheme();};applyTheme();


// Short, observable challenges; success is assessed by the child, not inferred from hardware.
const challenges={
 wedo:[
  ['Une lumière bleue','Fais briller le hub en bleu.', 'Lumières → Lumière bleue. En simulation, lis « Lumière : bleu ».',[['light',{color:3}]]],
  ['Un petit tour','Fais tourner le moteur 1 pendant une seconde, puis laisse-le s’arrêter.','Moteurs → Tourner moteur 1 à 40 % pendant 1 s. En simulation, observe la roue.',[['motor',{port:1}]]],
  ['Coucou, obstacle !','Attends un objet proche, puis allume la lumière rouge.','Ajoute Attendre : Objet proche, puis Lumière rouge. En simulation, touche Jouer, touche Obstacle devant moi.',[['waitSensor',{rule:'Objet proche'}],['light',{color:0}]]]
 ],
 ev3:[
  ['Bonjour, EV3 !','Affiche Bonjour ! sur l’écran du robot.','Écran → Afficher Bonjour ! En simulation, le message apparaît à côté du trajet.',[['screen',{text:'Bonjour !'}]]],
  ['Un petit voyage','Avance une seconde, attends une seconde, puis recule une seconde.','Bouger → Avancer, Actions → Attendre, puis Bouger → Reculer. Utilise 40 %.',[['move'],['wait'],['move',{reverse:true}]]],
  ['À toi de toucher','Attends une pression sur le capteur tactile, puis allume le bouton en vert.','Capteurs → Attendre bouton tactile appuyé, puis Écran → Bouton lumineux vert. En simulation, touche Jouer choisis Capteurs : À la main, puis coche Capteur tactile appuyé dans Capteurs.',[['waitSensor',{rule:'touch'}],['light',{color:2}]]]
 ],
 mbot:[
  ['Deux yeux bleus','Allume les deux lumières en bleu.','Lumières → les deux → bleu. En simulation, lis les couleurs à côté du trajet.',[['light',{color:3}]]],
  ['En avant, puis au repos','Avance une seconde et arrête les moteurs.','Bouger → Avancer à 40 % pendant 1 s, puis Arrêter les moteurs.',[['move'],['stop']]],
  ['Je vois un obstacle','Attends un obstacle à moins de 20 cm, puis allume les lumières rouges.','Capteurs → Attendre obstacle (seuil 20), puis Lumières rouges. En simulation, touche Jouer, touche Obstacle devant moi.',[['waitSensor',{rule:'near',threshold:20}],['light',{color:1}]]]
 ]
};
function renderChallenges(){
 const list=$('challenge-list');list.replaceChildren();$('challenges').open=false;
 (challenges[family]||X().challenges).forEach(([title,goal,hint,steps],i)=>{
  const card=document.createElement('article'),heading=document.createElement('h3'),desc=document.createElement('p'),details=document.createElement('details'),summary=document.createElement('summary'),tip=document.createElement('p'),button=document.createElement('button');
  heading.textContent=`${i+1}. ${title}`;desc.textContent=goal;summary.textContent='Un indice';tip.textContent=hint;details.append(summary,tip);button.textContent='Voir les blocs de ce défi';button.dataset.challenge=i;
  button.onclick=()=>{if(playing||connecting)return;const blocks=steps.map(([kind,params={}])=>({id:crypto.randomUUID(),kind,port:family==='wedo'?1:0,power:40,reverse:false,seconds:1,color:2,note:60,text:'Bonjour !',count:3,rule:X()?.defaultRule||'near',threshold:20,degrees:90,...params}));replace(libs[family].fromLegacy(blocks));};
  const listen=document.createElement('button');listen.type='button';listen.dataset.listen='';listen.textContent='🔊 Écouter la consigne';listen.onclick=()=>readInstruction(`audio/${family}-${i}.wav`,listen);card.append(heading,desc,listen,details,button);list.append(card);
 });
}
function renderConnectionGuide(){
 const box=$('connection-guide');box.replaceChildren();const title=document.createElement('h2');title.textContent='Connectons ton robot, avec un adulte';box.append(title);
 const unsupportedModel=family==='mbot'&&!['classic','radio'].includes($('model').value);
 const steps=X()?X().guide:family==='wedo'?['Allume le hub WeDo 2.0 avec son bouton. Branche ton moteur ou ton capteur.','Sur un ordinateur avec Chrome compatible, active le Bluetooth.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis le hub.']:
 family==='ev3'&&$('ev3-link').value==='usb'?['Allume la brique EV3. Branche son câble USB (prise « PC » en haut de la brique) à l’ordinateur, avec Chrome ou Edge.','Branche les roues sur B et C ; le gyroscope sur 2, le toucher sur 1.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis « EV3 » dans la liste.']:
 family==='ev3'?['Sur Windows avec Chrome, allume EV3. Un adulte active Bluetooth et Visibilité sur la brique, et désactive le mode iPhone/iPad/iPod.','Un adulte associe EV3 dans les réglages Bluetooth de Windows. Branche les roues sur B et C ; le capteur tactile sur 1.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis le port série EV3.']:
 $('model').value==='radio'?['Branche la clé USB 2,4 GHz dans un ordinateur avec Chrome. Ce n’est pas une connexion Wi-Fi.','Allume le mBot classique. Un adulte associe le module radio à sa clé.','Coche la vérification ci-dessous, touche Connecter mon robot et sélectionne la clé.']:
 ['Avec un adulte, vérifie que tu as un mBot classique avec un module Bluetooth BLE.','Allume le mBot et active le Bluetooth de l’ordinateur. Utilise Chrome compatible.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis ton mBot.'];
 if(unsupportedModel){const message=document.createElement('p');message.textContent='Ce modèle ne peut pas encore se connecter ici. Choisis Simulation pour essayer les blocs du mBot classique.';box.append(message);}
 else {const list=document.createElement('ol');for(const step of steps){const li=document.createElement('li');li.textContent=step;list.append(li);}box.append(list);if(!supported()){const warning=document.createElement('p');warning.className='guide-notice';warning.textContent='La connexion directe n’est pas disponible dans ce navigateur. Sur iPad, utilise la simulation de cette page. Pour le robot réel, utilise un ordinateur avec Chrome compatible.';box.append(warning);}}
 const help=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('p');summary.textContent='Mon robot ne se connecte pas';text.textContent='Vérifie les piles, rapproche le robot et ferme les autres applications qui pourraient y être connectées. Si tu as annulé la fenêtre, touche Connecter mon robot pour réessayer. Demande à un adulte de vérifier les autorisations de l’école.'+(family==='mbot'?' Le mBot classique doit aussi avoir son micrologiciel de communication mCore compatible.':'');help.append(summary,text);box.append(help);
}
$('challenges').addEventListener('toggle',()=>{if(workspace)Blockly.svgResize(workspace);});

$('sensor-source').onchange=()=>{setupSensors();render(runner.state);};
$('scene').addEventListener('pointerdown',e=>{if(!runner||$('mode').value!=='simulation')return;const r=e.currentTarget.getBoundingClientRect();const k=Math.min(620/440,360/280);RobotScene.place(Number($('obstacle-choice').value),((e.clientX-r.left)*620/r.width-310)/k,((e.clientY-r.top)*360/r.height-180)/k);render(runner.state);});
$('obstacle-near').onclick=()=>{const s=runner.state,a=s.heading*Math.PI/180;RobotScene.place(Number($('obstacle-choice').value),s.x+Math.sin(a)*45,s.y-Math.cos(a)*45);render(s);};
$('obstacle-away').onclick=()=>{RobotScene.place(Number($('obstacle-choice').value),160,90);render(runner.state);};
function animateScene(){if(runner&&!$('workshop').hidden&&$('mode').value==='simulation')render(runner.state);requestAnimationFrame(animateScene);}requestAnimationFrame(animateScene);

function projectLabel(){$('project-name').textContent=currentProject()?.name||'Programme temporaire';}
function initProjects(){
 try{projectBook=RobotProjects.read(localStorage,key());if(!projectBook.items.length){RobotProjects.add(projectBook,{version:1,family,model:$('model').value,state:Blockly.serialization.workspaces.save(workspace)},'Mon premier projet',crypto.randomUUID());if(!storageBroken)RobotProjects.write(localStorage,key(),projectBook);}else{const item=currentProject()||projectBook.items[0];projectBook.active=item.id;load(item.doc.state);}}catch{projectBook=null;storageBroken=true;status('Tes sauvegardes sont conservées, mais la liste est illisible. Exporte tes blocs pour les garder.');}projectLabel();
}
function commitProjects(){try{RobotProjects.write(localStorage,key(),projectBook);return true;}catch{status('Impossible de sauvegarder les projets. Exporte ton programme.');return false;}}
function createProject(state=null,name=null){
 if(playing||connecting||!projectBook)return;
 name=name??prompt('Comment s’appelle ton projet ?','Mon nouveau projet');if(name===null)return;
 save();if(storageBroken){alert('Exporte ton programme avant de créer un projet : la sauvegarde est indisponible.');return;}
 const next=JSON.parse(JSON.stringify(projectBook));RobotProjects.add(next,{version:1,family,model:$('model').value,state:state||libs[family].fromLegacy([])},String(name),crypto.randomUUID());
 try{RobotProjects.write(localStorage,key(),next);}catch{status('Espace de sauvegarde insuffisant. Exporte ton programme.');return;}
 projectBook=next;load(currentProject().doc.state);projectLabel();save();$('projects-dialog').close();
}
function showProjects(){
 const grid=$('project-list');grid.replaceChildren();$('projects-title').textContent='Mes projets '+names[family];
 if(!projectBook){grid.textContent='Liste indisponible. Utilise Exporter pour garder tes blocs.';return;}
 for(const item of projectBook.items){const card=document.createElement('article'),img=document.createElement('img'),h=document.createElement('h3'),date=document.createElement('p');img.src=`images/${family}-transparent.png`;img.alt=names[family];h.textContent=item.name+(item.id===projectBook.active?' · ouvert':'');date.textContent='Modifié le '+new Date(item.updated).toLocaleDateString('fr-CA');card.append(img,h,date);
 const action=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;card.append(b);};
 action('Ouvrir',async()=>{save();if(storageBroken)return;await leaveConnection();$('mode').value='simulation';const old=projectBook.active;projectBook.active=item.id;if(!commitProjects()){projectBook.active=old;return;}load(item.doc.state);projectLabel();updateMode();$('projects-dialog').close();});
 action('Dupliquer',()=>createProject(JSON.parse(JSON.stringify(item.doc.state)),item.name+' — copie'));
 action('Renommer',()=>{const name=prompt('Nouveau nom du projet',item.name);if(name===null||!name.trim())return;const old=item.name;item.name=name.trim().slice(0,60);if(!commitProjects())item.name=old;projectLabel();showProjects();});
 action('Supprimer',()=>{if(!confirm(`Supprimer « ${item.name} » ? Cette action est définitive. Tu peux annuler et l’exporter d’abord.`))return;const old=JSON.parse(JSON.stringify(projectBook));projectBook.items=projectBook.items.filter(p=>p.id!==item.id);if(!projectBook.items.length)RobotProjects.add(projectBook,{version:1,family,model:$('model').value,state:libs[family].fromLegacy([])},'Mon projet',crypto.randomUUID());if(projectBook.active===item.id)projectBook.active=projectBook.items[0].id;if(!commitProjects()){projectBook=old;return;}if(old.active===item.id)load(currentProject().doc.state);projectLabel();save();showProjects();});grid.append(card);
 }
}
$('projects-open').onclick=()=>{save();showProjects();$('projects-dialog').showModal();};$('project-create').onclick=()=>createProject();

let instruction=null,instructionButton=null;
function stopInstruction(){if(instruction){instruction.onended=instruction.onerror=null;instruction.pause();instruction.currentTime=0;instruction=null;}if(instructionButton){instructionButton.textContent='🔊 Écouter la consigne';instructionButton=null;}}
function readInstruction(url,button){
 if(playing||connecting)return;
 const same=instructionButton===button;stopInstruction();if(same)return;
 const clip=new Audio(url);instruction=clip;instructionButton=button;button.textContent='■ Arrêter la lecture';
 clip.onended=()=>{if(instruction===clip)stopInstruction();};
 const failed=()=>{if(instruction===clip){stopInstruction();status('Audio indisponible. Vérifie ta connexion puis réessaie.');}};
 clip.onerror=failed;clip.play().catch(failed);
}
$('more-blocks').onclick=()=>{if(playing||connecting)return;beginner=!beginner;try{localStorage.setItem('atelier.level',beginner?'beginner':'all');}catch{}updateLevel();};

const officialDocs={"ev3": [["Premiers pas avec EV3", "https://education.lego.com/fr-fr/start/mindstorms-ev3"], ["Instructions de montage (Robot Educator, modèles)", "https://education.lego.com/fr-fr/product-resources/mindstorms-ev3/downloads/building-instructions/"], ["Contenu de la boîte et inventaire des pièces", "https://education.lego.com/fr-fr/product-resources/mindstorms-ev3/downloads/whats-in-the-box/"], ["Matériel pédagogique pour la classe", "https://education.lego.com/fr-fr/product-resources/mindstorms-ev3/teacher-resources/classroom-materials/"], ["Plans de cours (programme EV3)", "https://education.lego.com/fr-fr/downloads/retiredproducts/mindstorms-ev3/curriculum"], ["Python pour EV3", "https://education.lego.com/fr-fr/product-resources/mindstorms-ev3/teacher-resources/python-for-ev3/"], ["Questions fréquentes et dépannage", "https://education.lego.com/fr-fr/product-resources/mindstorms-ev3/troubleshooting/faqs/"]], "wedo": [["Guide de l’enseignant – Introduction (PDF)", "https://assets.education.lego.com/v3/assets/blt293eea581807678a/bltdd064747481644f7/5f880448feae340396c3b6cb/introduction-fr-fr-v1.pdf"], ["Guide de l’enseignant – Science (PDF)", "https://assets.education.lego.com/v3/assets/blt293eea581807678a/blt440a145c4fa28a64/5f8804b5b8b59a77a945d188/scienceteachersguide-fr-fr-v1.pdf"], ["Guide de l’enseignant – Logique informatique (PDF)", "https://assets.education.lego.com/v3/assets/blt293eea581807678a/blta1f0dc16e63f466e/5f880439fa1c110d5673234b/computationalthinkingteacherguide-fr-fr-v1.pdf"], ["Guide de l’enseignant – Boîte à outils (PDF)", "https://assets.education.lego.com/v3/assets/blt293eea581807678a/blt60ba4725e482549f/5f880441c3d3c30be7c1522e/toolbox-fr-fr-v1.pdf"], ["Contenu de la boîte et inventaire des pièces", "https://education.lego.com/fr-fr/product-resources/wedo-2/teacher-resources/whats-in-the-box/"], ["Plans de cours et leçons", "https://education.lego.com/fr-fr/downloads/retiredproducts/wedo-2/curriculum"], ["Instructions de montage", "https://education.lego.com/fr-fr/product-resources/wedo-2/downloads/building-instructions/"], ["Description des blocs de programmation", "https://education.lego.com/fr-fr/product-resources/wedo-2/downloads/programming-block-descriptions/"]]};
function renderDocs(){const box=$('docs');if(!box)return;const list=officialDocs[family];box.hidden=!list;if(!list)return;const ul=box.querySelector('ul');ul.replaceChildren(...list.map(([label,url])=>{const li=document.createElement('li');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;li.append(a);return li;}));}

function renderScenarios(){
 const box=$('scenarios');if(!box)return;const list=$('scenario-list');list.replaceChildren();box.open=false;
 (RobotScenarios[family]||[]).forEach(({title,description,steps},i)=>{
  const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),button=document.createElement('button');
  h.textContent=`${i+1}. ${title}`;p.textContent=description;button.type='button';button.dataset.challenge='';button.textContent='Charger ce scénario';
  button.onclick=()=>{if(playing||connecting)return;const blocks=steps.map(([kind,params={}])=>({id:crypto.randomUUID(),kind,port:family==='wedo'?1:0,power:40,reverse:false,seconds:1,color:2,note:60,text:'Bonjour !',count:3,rule:X()?.defaultRule||(family==='wedo'?'Objet proche':'near'),threshold:20,degrees:90,...params}));replace(libs[family].fromLegacy(blocks));box.open=false;status(`Scénario chargé : ${title}. Touche Jouer.`);};
  card.append(h,p,button);list.append(card);
 });
}
const MAKEY_KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',' ':'space'};
function makeyKey(name,down){if(family!=='makey'||!runner)return;runner.state.keys[name]=down;render(runner.state);}
document.addEventListener('keydown',e=>{const k=MAKEY_KEYS[e.key];if(!k||family!=='makey'||!playing)return;e.preventDefault();makeyKey(k,true);});
document.addEventListener('keyup',e=>{const k=MAKEY_KEYS[e.key];if(k)makeyKey(k,false);});
document.addEventListener('mousedown',e=>{if(family==='makey'&&playing&&!e.target.closest('button,select,input,a,#blockly,#scene'))makeyKey('click',true);});
document.addEventListener('mouseup',()=>{if(family==='makey'&&runner?.state.keys?.click)makeyKey('click',false);});
$('scene').addEventListener('pointerdown',e=>{if(family!=='makey'||!runner)return;e.stopImmediatePropagation();const r=e.currentTarget.getBoundingClientRect();const k=RobotScene.makeyKeyAt((e.clientX-r.left)*620/r.width,(e.clientY-r.top)*360/r.height);if(k){makeyKey(k,true);const up=()=>{makeyKey(k,false);removeEventListener('pointerup',up);};addEventListener('pointerup',up);}},true);

function renderMakecode(){const box=$('makecode');if(!box)return;box.hidden=family!=='ev3';box.open=false;$('makecode-frame-wrap').hidden=true;$('makecode-open').textContent='Ouvrir MakeCode ici';}
$('makecode-open').onclick=()=>{const wrap=$('makecode-frame-wrap'),frame=$('makecode-frame');if(!frame.src)frame.src='https://makecode.mindstorms.com/?lang=fr&nosandbox=1';wrap.hidden=!wrap.hidden;$('makecode-open').textContent=wrap.hidden?'Ouvrir MakeCode ici':'Masquer MakeCode';if(!wrap.hidden)wrap.scrollIntoView({behavior:'smooth',block:'start'});};

$('mc-export').onclick=()=>{if(family!=='ev3')return;try{const {program}=libs.ev3.compile(workspace);$('mc-export-text').value=EV3MakeCode.toMakeCode(program);$('mc-copy').disabled=false;status('Code MakeCode prêt : copie-le dans l’onglet JavaScript de MakeCode.');}catch(e){$('mc-export-text').value='';$('mc-copy').disabled=true;status(e.message);}};
$('mc-copy').onclick=async()=>{const text=$('mc-export-text').value;if(!text)return;try{await navigator.clipboard.writeText(text);status('Code copié.');}catch{$('mc-export-text').select();status('Sélectionne le texte et copie-le avec Ctrl+C ou Cmd+C.');}};
$('mc-import').onclick=()=>{if(family!=='ev3'||playing||connecting)return;const list=$('mc-warnings');list.replaceChildren();list.hidden=true;try{const {blocks,warnings}=EV3MakeCode.fromMakeCode($('mc-import-text').value);replace(libs.ev3.fromLegacy(blocks));list.replaceChildren(...warnings.map(w=>{const li=document.createElement('li');li.textContent=w;return li;}));list.hidden=!warnings.length;status(`${blocks.filter(b=>b.kind!=='end').length} blocs importés depuis MakeCode${warnings.length?' — lis les remarques sous le bouton.':'.'}`);}catch(e){status(e.message);const li=document.createElement('li');li.textContent=e.message;list.append(li);list.hidden=false;}};
