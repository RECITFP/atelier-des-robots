/* Original robot blocks and structural compiler. No generated JavaScript is executed. */
(function(root) {
'use strict';
const dd=(name,options)=>({type:'field_dropdown',name,options});
const num=(name,value,min,max,precision=1)=>({type:'field_number',name,value,min,max,precision});
const rule=()=>dd('RULE',[['obstacle à moins de … cm','near'],['ligne noire à gauche','lineLeft'],['ligne noire à droite','lineRight'],['ligne noire des deux côtés','lineBoth'],['aucune ligne noire','lineNone'],['lumière inférieure à … %','dark'],['bouton appuyé','button']]);
const direction=()=>dd('DIRECTION',[['à droite','right'],['à gauche','left']]);
function definitions(B) {
 const regular=(type,message,args,colour)=>({type:'mbot_'+type,message0:message,args0:args,previousStatement:null,nextStatement:null,colour,inputsInline:true});
 B.defineBlocksWithJsonArray([
 {type:'mbot_start',message0:'▶ Quand je touche Jouer',nextStatement:null,colour:'#368641'},
 regular('move','%1 à %2 %% pendant %3 s',[dd('DIRECTION',[['Avancer','right'],['Reculer','left']]),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'#007d85'),
 regular('turn','Tourner %1 pendant %2 s',[direction(),num('SECONDS',1,0.5,30,0.5)],'#007d85'),
 regular('motor','Moteur %1 %2 à %3 %% pendant %4 s',[dd('PORT',[['gauche (M1)','0'],['droite (M2)','1']]),direction(),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'#007d85'),
 regular('stop','Arrêter les moteurs',[],'#007d85'),
 regular('light','Lumières %1 en %2',[dd('PORT',[['les deux','0'],['gauche','1'],['droite','2']]),dd('COLOR',[['éteintes','0'],['rouge','1'],['vert','2'],['bleu','3'],['orange','4'],['violet','5'],['blanc','6']])],'#a65e00'),
 regular('tone','Note %1 pendant %2 s',[dd('NOTE',[['Do','60'],['Ré','62'],['Mi','64'],['Fa','65'],['Sol','67'],['La','69'],['Si','71']]),num('SECONDS',0.5,0.5,3,0.5)],'#8e429c'),
 regular('say','Dire sur cet appareil %1',[{type:'field_input',name:'TEXT',text:'Bravo !'}],'#8e429c'),
 regular('wait','Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'#6350ab'),
 regular('waitSensor','Attendre %1 (seuil %2)',[rule(),num('THRESHOLD',20,0,360)],'#256da4'),
 {type:'mbot_repeatStart',message0:'Répéter %1 fois',args0:[num('COUNT',4,1,20)],message1:'%1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:'#6350ab'},
 {type:'mbot_ifSensor',message0:'Si %1 (seuil %2)',args0:[rule(),num('THRESHOLD',20,0,360)],message1:'alors %1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:'#256da4'}
 ]);
}
function uuid() {
 const bytes = new Uint8Array(16); root.crypto.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
function stableID(block) {
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(block.data||'')) block.data=uuid();
 return block.data;
}
function compile(workspace) {
 const all=workspace.getAllBlocks(false);
 if(all.length>100) throw Error('Garde au plus 100 blocs.');
 const tops=workspace.getTopBlocks(false);
 if(tops.length!==1 || tops[0].type!=='mbot_start') throw Error('Emboîte tous tes blocs sous un seul drapeau vert.');
 const result=[], mapping={}, visited=new Set(), ids=new Set();
 function walk(block,depth) {
  while(block) {
   if(visited.has(block.id)) throw Error('Le programme contient une boucle de connexions.');
   visited.add(block.id);
   if(depth>4) throw Error('Garde au plus 4 groupes emboîtés.');
   if(!block.isEnabled()) throw Error('Réactive ou retire les blocs désactivés.');
   if(ids.has(stableID(block))) block.data=uuid();
   ids.add(stableID(block));
   const kind=block.type.replace('mbot_','');
   if(!['move','turn','motor','stop','light','tone','say','wait','waitSensor','repeatStart','ifSensor'].includes(kind)) throw Error('Bloc inconnu.');
   const n=(key,defaultValue)=>block.getFieldValue(key)===null?defaultValue:Number(block.getFieldValue(key));
   const item={id:stableID(block),kind,port:n('PORT',0),power:n('POWER',40),reverse:block.getFieldValue('DIRECTION')==='left',seconds:n('SECONDS',2),color:n('COLOR',2),note:n('NOTE',60),text:block.getFieldValue('TEXT')||'Bonjour !',count:n('COUNT',3),rule:block.getFieldValue('RULE')||'near',degrees:n('DEGREES',90),threshold:n('THRESHOLD',20)};
   if(item.text.length>120) throw Error('Le texte doit avoir au plus 120 caractères.');
   result.push(item); mapping[item.id.toUpperCase()]=block.id;
   if(kind==='repeatStart'||kind==='ifSensor') {
    walk(block.getInputTargetBlock('DO'),depth+1);
    result.push({...item,id:uuid(),kind:'end'});
   }
   if(result.length>100) throw Error('Ce programme est trop grand : raccourcis quelques groupes.');
   block=block.getNextBlock();
  }
 }
 walk(tops[0].getNextBlock(),0);
 if(!result.length) throw Error('Ajoute un bloc sous le drapeau vert.');
 return {program:result,mapping};
}
function fromLegacy(blocks) {
 let index=0;
 function chain() {
  let first=null, previous=null;
  while(index<blocks.length) {
   const b=blocks[index++];
   if(b.kind==='end') break;
   const node={type:'mbot_'+b.kind,data:b.id,fields:{}};
   const fields={PORT:String(b.port),DIRECTION:b.reverse?'left':'right',POWER:b.power,SECONDS:b.seconds,COLOR:String(b.color),NOTE:String(b.note),TEXT:b.text,COUNT:b.count,RULE:b.rule,DEGREES:b.degrees,THRESHOLD:b.threshold};
   const keys={move:['DIRECTION','POWER','SECONDS'],turn:['DIRECTION','SECONDS'],motor:['PORT','DIRECTION','POWER','SECONDS'],stop:[],light:['PORT','COLOR'],tone:['NOTE','SECONDS'],say:['TEXT'],wait:['SECONDS'],waitSensor:['RULE','THRESHOLD'],repeatStart:['COUNT'],ifSensor:['RULE','THRESHOLD']}[b.kind];
   if(!keys) throw Error('Ancien bloc inconnu.');
   for(const key of keys) node.fields[key]=fields[key];
   if(b.kind==='repeatStart'||b.kind==='ifSensor') { const child=chain(); if(child) node.inputs={DO:{block:child}}; }
   if(previous) previous.next={block:node}; else first=node;
   previous=node;
  }
  return first;
 }
 const start={type:'mbot_start',x:32,y:32};
 const child=chain(); if(child) start.next={block:child};
 return {blocks:{languageVersion:0,blocks:[start]}};
}
root.MBotBlocks={definitions,compile,fromLegacy};
if(typeof module!=='undefined') module.exports=root.MBotBlocks;
})(globalThis);
