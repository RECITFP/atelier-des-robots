/* Original WeDo blocks and structural compiler. No generated JavaScript is executed. */
(function(root) {
'use strict';
const rules = ['Objet proche','Objet éloigné','Incliné à gauche','Incliné à droite','Incliné vers le haut','Incliné vers le bas','Bien droit','Bouton du hub appuyé'];
const dd = (name, options) => ({type:'field_dropdown',name,options});
const num = (name,value,min,max,precision=1) => ({type:'field_number',name,value,min,max,precision});
const port = () => dd('PORT',[['moteur 1','1'],['moteur 2','2'],['les deux moteurs','0']]);
const direction = () => dd('DIRECTION',[['à droite ↻','right'],['à gauche ↺','left']]);
const rule = () => dd('RULE',rules.map(x=>[x,x]));
function definitions(B) {
 const regular = (type,message,args,colour) => ({type:'wedo_'+type,message0:message,args0:args,previousStatement:null,nextStatement:null,colour,inputsInline:true});
 B.defineBlocksWithJsonArray([
  {type:'wedo_start',message0:'▶ Quand je touche Jouer',nextStatement:null,colour:'#368641',tooltip:'Accroche ton programme ici.'},
  regular('motor','Tourner %1 %2 à %3 %% pendant %4 s',[port(),direction(),num('POWER',40,0,100,10),num('SECONDS',2,0.5,30,0.5)],'#007d85'),
  regular('motorOn','Démarrer %1 %2 à %3 %%',[port(),direction(),num('POWER',40,0,100,10)],'#007d85'),
  regular('stopMotor','■ Arrêter %1',[port()],'#007d85'),
  regular('light','Lumière %1',[dd('COLOR',[['rouge','0'],['orange','1'],['verte','2'],['bleue','3'],['violette','4'],['blanche','5'],['éteinte','6']])],'#a65e00'),
  regular('tone','Note %1 pendant %2 s',[dd('NOTE',[['Do','60'],['Ré','62'],['Mi','64'],['Fa','65'],['Sol','67'],['La','69'],['Si','71'],['Do aigu','72']]),num('SECONDS',0.5,0.5,3,0.5)],'#8e429c'),
  regular('say','Dire %1',[{type:'field_input',name:'TEXT',text:'Bonjour !',spellcheck:true}],'#8e429c'),
  regular('wait','Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'#6350ab'),
  regular('waitSensor','Attendre : %1',[rule()],'#256da4'),
  {type:'wedo_repeatStart',message0:'↻ Répéter %1 fois',args0:[num('COUNT',3,1,20)],message1:'%1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:'#6350ab'},
  {type:'wedo_ifSensor',message0:'Si %1',args0:[rule()],message1:'alors %1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:'#256da4'}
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
 if(tops.length!==1 || tops[0].type!=='wedo_start') throw Error('Emboîte tous tes blocs sous un seul drapeau vert.');
 const result=[], mapping={}, visited=new Set(), ids=new Set();
 function walk(block,depth) {
  while(block) {
   if(visited.has(block.id)) throw Error('Le programme contient une boucle de connexions.');
   visited.add(block.id);
   if(depth>4) throw Error('Garde au plus 4 groupes emboîtés.');
   if(!block.isEnabled()) throw Error('Réactive ou retire les blocs désactivés.');
   if(ids.has(stableID(block))) block.data=uuid();
   ids.add(stableID(block));
   const kind=block.type.replace('wedo_','');
   if(!['motor','motorOn','stopMotor','light','tone','say','wait','waitSensor','repeatStart','ifSensor'].includes(kind)) throw Error('Bloc inconnu.');
   const n=(key,defaultValue)=>block.getFieldValue(key)===null?defaultValue:Number(block.getFieldValue(key));
   const item={id:stableID(block),kind,port:n('PORT',1),power:n('POWER',40),reverse:block.getFieldValue('DIRECTION')==='left',seconds:n('SECONDS',2),color:n('COLOR',0),note:n('NOTE',60),text:block.getFieldValue('TEXT')||'Bonjour !',count:n('COUNT',3),rule:block.getFieldValue('RULE')||rules[0]};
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
   const node={type:'wedo_'+b.kind,data:b.id,fields:{}};
   const fields={PORT:String(b.port),DIRECTION:b.reverse?'left':'right',POWER:b.power,SECONDS:b.seconds,COLOR:String(b.color),NOTE:String(b.note),TEXT:b.text,COUNT:b.count,RULE:b.rule};
   const keys={motor:['PORT','DIRECTION','POWER','SECONDS'],motorOn:['PORT','DIRECTION','POWER'],stopMotor:['PORT'],light:['COLOR'],tone:['NOTE','SECONDS'],say:['TEXT'],wait:['SECONDS'],waitSensor:['RULE'],repeatStart:['COUNT'],ifSensor:['RULE']}[b.kind];
   if(!keys) throw Error('Ancien bloc inconnu.');
   for(const key of keys) node.fields[key]=fields[key];
   if(b.kind==='repeatStart'||b.kind==='ifSensor') { const child=chain(); if(child) node.inputs={DO:{block:child}}; }
   if(previous) previous.next={block:node}; else first=node;
   previous=node;
  }
  return first;
 }
 const start={type:'wedo_start',x:32,y:32};
 const child=chain(); if(child) start.next={block:child};
 return {blocks:{languageVersion:0,blocks:[start]}};
}
root.WeDoBlocks={definitions,compile,fromLegacy};
if(typeof module!=='undefined') module.exports=root.WeDoBlocks;
})(globalThis);
