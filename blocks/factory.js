/* Shared builder for robot block families (SPIKE, NXT, Makey Makey, Sphero, Ozobot).
   Same structure and safety rules as the original WeDo/EV3/mBot files: no generated JavaScript is executed. */
(function(root) {
'use strict';
const dd=(name,options)=>({type:'field_dropdown',name,options});
const num=(name,value,min,max,precision=1)=>({type:'field_number',name,value,min,max,precision});
const text=(value='Bonjour !')=>({type:'field_input',name:'TEXT',text:value});
const COLORS7=[['éteinte','0'],['rouge','1'],['verte','2'],['bleue','3'],['orange','4'],['violette','5'],['blanche','6']];
const NOTES=[['Do','60'],['Ré','62'],['Mi','64'],['Fa','65'],['Sol','67'],['La','69'],['Si','71'],['Do aigu','72']];
const IMAGES=[['❤ cœur','heart'],['🙂 content','happy'],['🙁 triste','sad'],['😮 surpris','surprised'],['✔ oui','yes'],['✖ non','no'],['⬆ flèche','arrow'],['★ étoile','star']];
const C={start:'#368641',move:'#007d85',look:'#a65e00',sound:'#8e429c',control:'#6350ab',sensor:'#256da4'};
function uuid() {
 const bytes=new Uint8Array(16); root.crypto.getRandomValues(bytes);
 bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
function stableID(block) {
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(block.data||'')) block.data=uuid();
 return block.data;
}
/* spec: {prefix, rule:[[label,value]...]|null, defaultRule, threshold:bool, blocks:{kind:[message,args,colourKey]}} */
function family(spec) {
 const P=spec.prefix, kinds=Object.keys(spec.blocks);
 const rule=()=>dd('RULE',spec.rule);
 function definitions(B) {
  const defs=[{type:P+'_start',message0:'▶ Quand je touche Jouer',nextStatement:null,colour:C.start,tooltip:'Accroche ton programme ici.'}];
  for(const kind of kinds){const [message,args,colour]=spec.blocks[kind];defs.push({type:P+'_'+kind,message0:message,args0:args,previousStatement:null,nextStatement:null,colour:C[colour],inputsInline:true});}
  defs.push({type:P+'_repeatStart',message0:'↻ Répéter %1 fois',args0:[num('COUNT',3,1,20)],message1:'%1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:C.control});
  if(spec.rule){
   defs.push({type:P+'_waitSensor',message0:spec.threshold?'Attendre %1 (seuil %2)':'Attendre : %1',args0:spec.threshold?[rule(),num('THRESHOLD',20,0,360)]:[rule()],previousStatement:null,nextStatement:null,colour:C.sensor,inputsInline:true});
   defs.push({type:P+'_ifSensor',message0:spec.threshold?'Si %1 (seuil %2)':'Si %1',args0:spec.threshold?[rule(),num('THRESHOLD',20,0,360)]:[rule()],message1:'alors %1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:C.sensor});
  }
  B.defineBlocksWithJsonArray(defs);
 }
 const allowed=[...kinds,'repeatStart',...(spec.rule?['waitSensor','ifSensor']:[])];
 const fieldsOf=kind=>{
  if(kind==='repeatStart')return ['COUNT'];
  if(kind==='waitSensor'||kind==='ifSensor')return spec.threshold?['RULE','THRESHOLD']:['RULE'];
  const [,args]=spec.blocks[kind];return args.map(a=>a.name);
 };
 function compile(workspace) {
  const all=workspace.getAllBlocks(false);
  if(all.length>100) throw Error('Garde au plus 100 blocs.');
  const tops=workspace.getTopBlocks(false);
  if(tops.length!==1||tops[0].type!==P+'_start') throw Error('Emboîte tous tes blocs sous un seul drapeau vert.');
  const result=[],mapping={},visited=new Set(),ids=new Set();
  function walk(block,depth) {
   while(block) {
    if(visited.has(block.id)) throw Error('Le programme contient une boucle de connexions.');
    visited.add(block.id);
    if(depth>4) throw Error('Garde au plus 4 groupes emboîtés.');
    if(!block.isEnabled()) throw Error('Réactive ou retire les blocs désactivés.');
    if(ids.has(stableID(block))) block.data=uuid();
    ids.add(stableID(block));
    const kind=block.type.slice(P.length+1);
    if(block.type.slice(0,P.length+1)!==P+'_'||!allowed.includes(kind)) throw Error('Bloc inconnu.');
    const n=(key,fallback)=>block.getFieldValue(key)===null?fallback:Number(block.getFieldValue(key));
    const item={id:stableID(block),kind,port:n('PORT',0),power:n('POWER',40),reverse:block.getFieldValue('DIRECTION')==='left',seconds:n('SECONDS',1),color:n('COLOR',2),note:n('NOTE',60),text:block.getFieldValue('TEXT')||block.getFieldValue('IMAGE')||'Bonjour !',count:n('COUNT',3),rule:block.getFieldValue('RULE')||spec.defaultRule||'near',degrees:n('DEGREES',90),threshold:n('THRESHOLD',20)};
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
   let first=null,previous=null;
   while(index<blocks.length) {
    const b=blocks[index++];
    if(b.kind==='end') break;
    if(!allowed.includes(b.kind)) throw Error('Ancien bloc inconnu.');
    const node={type:P+'_'+b.kind,data:b.id,fields:{}};
    const values={PORT:String(b.port),DIRECTION:b.reverse?'left':'right',POWER:b.power,SECONDS:b.seconds,COLOR:String(b.color),NOTE:String(b.note),TEXT:b.text,IMAGE:b.text,COUNT:b.count,RULE:b.rule,DEGREES:b.degrees,THRESHOLD:b.threshold};
    for(const key of fieldsOf(b.kind)) node.fields[key]=values[key];
    if(b.kind==='repeatStart'||b.kind==='ifSensor'){const child=chain();if(child)node.inputs={DO:{block:child}};}
    if(previous) previous.next={block:node}; else first=node;
    previous=node;
   }
   return first;
  }
  const start={type:P+'_start',x:32,y:32};
  const child=chain(); if(child) start.next={block:child};
  return {blocks:{languageVersion:0,blocks:[start]}};
 }
 return {definitions,compile,fromLegacy,kinds:allowed};
}
root.RobotBlockFactory={family,dd,num,text,COLORS7,NOTES,IMAGES};
if(typeof module!=='undefined') module.exports=root.RobotBlockFactory;
})(globalThis);
