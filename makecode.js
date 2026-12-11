/* Passerelle entre les blocs EV3 de l'atelier et MakeCode EV3 (JavaScript).
   toMakeCode(programme compilé) -> texte JavaScript que MakeCode réaffiche en blocs.
   fromMakeCode(texte) -> {blocks, warnings} : sous-ensemble reconnu, le reste est signalé.
   Branchements de l'atelier : roues B et C, 1 toucher, 2 gyroscope, 3 couleur, 4 ultrasons.
   Le texte importé est seulement analysé, jamais exécuté. */
(function(root){'use strict';
const NOTES=[[60,'Do'],[62,'Ré'],[64,'Mi'],[65,'Fa'],[67,'Sol'],[69,'La'],[71,'Si']];
const freq=n=>Math.round(440*2**((n-69)/12));
const LIGHTS=['Off','Red','Green','Orange'];
const ms=s=>Math.round(s*1000);
const str=t=>JSON.stringify(String(t));
const PORTS='ABCD';

function condition(b){
 switch(b.rule){
  case 'touch':return 'sensors.touch1.isPressed()';
  case 'near':return `sensors.ultrasonic4.distance() < ${b.threshold}`;
  case 'color':return 'sensors.color3.color() == ColorSensorColor.Red';
  case 'dark':return `sensors.color3.light(LightIntensityMode.Reflected) < ${b.threshold}`;
  case 'angle':return `Math.abs(sensors.gyro2.angle()) >= ${b.threshold}`;
  case 'button':return 'brick.buttonEnter.isPressed()';
  default:throw Error('Condition inconnue : '+b.rule);
 }
}
function waitFor(b){
 switch(b.rule){
  case 'touch':return ['sensors.touch1.pauseUntil(ButtonEvent.Pressed)'];
  case 'color':return ['sensors.color3.pauseUntilColorDetected(ColorSensorColor.Red)'];
  case 'button':return ['brick.buttonEnter.pauseUntil(ButtonEvent.Pressed)'];
  case 'angle':return ['sensors.gyro2.reset()',`sensors.gyro2.pauseUntilRotated(${b.threshold})`];
  default:return [`pauseUntil(() => ${condition(b)})`];
 }
}
function toMakeCode(program){
 const out=['// Exporté de L’atelier des robots (robots.recitfp.qc.ca)','// Roues B et C · capteurs : 1 toucher, 2 gyroscope, 3 couleur, 4 ultrasons'];
 let depth=0,loop=0;const pad=()=>'    '.repeat(depth);const line=t=>out.push(pad()+t);
 for(const b of program){
  const sign=b.reverse?-1:1;
  switch(b.kind){
   case 'move':line(`motors.largeBC.tank(${sign*b.power}, ${sign*b.power}, ${ms(b.seconds)}, MoveUnit.MilliSeconds)`);break;
   case 'turn':line('sensors.gyro2.reset()');line(b.reverse?'motors.largeBC.tank(-20, 20)':'motors.largeBC.tank(20, -20)');line(`sensors.gyro2.pauseUntilRotated(${b.reverse?-b.degrees:b.degrees})`);line('motors.largeBC.stop()');break;
   case 'motor':line(`motors.large${PORTS[b.port]||'A'}.run(${sign*b.power}, ${ms(b.seconds)}, MoveUnit.MilliSeconds)`);break;
   case 'stop':line('motors.stopAll()');break;
   case 'light':line(`brick.setStatusLight(StatusLight.${LIGHTS[b.color]||'Off'})`);break;
   case 'screen':line(`brick.showString(${str(b.text)}, 1)`);break;
   case 'say':line(`brick.showString(${str(b.text)}, 2)`);break;
   case 'tone':line(`music.playTone(${freq(b.note)}, ${ms(b.seconds)})`);break;
   case 'wait':line(`pause(${ms(b.seconds)})`);break;
   case 'waitSensor':for(const w of waitFor(b))line(w);break;
   case 'repeatStart':{const v=loop++?`index${loop}`:'index';line(`for (let ${v} = 0; ${v} < ${b.count}; ${v}++) {`);depth++;break;}
   case 'ifSensor':line(`if (${condition(b)}) {`);depth++;break;
   case 'end':depth=Math.max(0,depth-1);line('}');break;
   default:line(`// Bloc non converti : ${b.kind}`);
  }
 }
 return out.join('\n')+'\n';
}

/* ---------- MakeCode -> atelier ---------- */
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const secs=v=>clamp(Math.round(v/500)/2,0.5,30);
const power=v=>clamp(Math.round(Math.abs(v)/10)*10,0,100);
function nearestNote(f){let best=NOTES[0][0],d=Infinity;for(const [n] of NOTES){const e=Math.abs(Math.log2(freq(n)/f));if(e<d){d=e;best=n;}}return best;}
const NOTE_NAMES={C:60,CSharp:61,D:62,Eb:63,E:64,F:65,FSharp:66,G:67,GSharp:68,A:69,Bb:70,B:71};
function duration(v,unit){const x=Number(v);if(!Number.isFinite(x))return null;if(!unit||/MilliSeconds/.test(unit))return unit?x/1000:null;if(/Seconds/.test(unit))return x;return null;}
function parseNumber(t){const x=Number(String(t).trim());return Number.isFinite(x)?x:null;}
function parseCondition(c){
 c=c.replace(/\s+/g,' ').trim().replace(/^\((.*)\)$/,'$1');
 let m;
 if(/^sensors\.touch\d\.isPressed\(\)$/.test(c))return {rule:'touch',threshold:20};
 if((m=c.match(/^sensors\.ultrasonic\d\.distance\(\) ?< ?(-?[\d.]+)$/)))return {rule:'near',threshold:clamp(Math.round(+m[1]),0,360)};
 if(/^sensors\.color\d\.color\(\) ?===? ?ColorSensorColor\.Red$/.test(c))return {rule:'color',threshold:20};
 if((m=c.match(/^sensors\.color\d\.light\(LightIntensityMode\.\w+\) ?< ?(-?[\d.]+)$/)))return {rule:'dark',threshold:clamp(Math.round(+m[1]),0,100)};
 if((m=c.match(/^Math\.abs\(sensors\.gyro\d\.angle\(\)\) ?>=? ?(-?[\d.]+)$/)))return {rule:'angle',threshold:clamp(Math.round(+m[1]),0,360)};
 if(/^brick\.button(Enter|Center)\.isPressed\(\)$/.test(c))return {rule:'button',threshold:20};
 return null;
}
function tokenize(text){
 // Retire les commentaires et coupe en instructions; les accolades deviennent des marqueurs.
 const src=text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:"'])\/\/.*$/gm,'$1');
 const out=[],depths=[];let cur='',depth=0,quote=null;
 for(let i=0;i<src.length;i++){const ch=src[i];
  if(quote){cur+=ch;if(ch==='\\'){cur+=src[++i]||'';}else if(ch===quote)quote=null;continue;}
  if(ch==='"'||ch==="'"||ch==='`'){quote=ch;cur+=ch;continue;}
  if(ch==='(')depth++;if(ch===')')depth=Math.max(0,depth-1);
  if(ch==='{'||ch==='}'){if(cur.trim())out.push(cur.trim());out.push(ch);cur='';if(ch==='{'){depths.push(depth);depth=0;}else depth=depths.pop()||0;continue;}
  if(depth===0&&(ch===';'||ch==='\n')){if(cur.trim())out.push(cur.trim());cur='';continue;}
  cur+=ch;
 }
 if(cur.trim())out.push(cur.trim());
 return out;
}
function fromMakeCode(text){
 if(typeof text!=='string'||!text.trim())throw Error('Colle d’abord le code JavaScript de MakeCode.');
 if(text.length>50000)throw Error('Ce code est trop long pour l’atelier.');
 const tokens=tokenize(text),blocks=[],warnings=[],stack=[];
 let pendingTurn=0,skipStop=false,forever=false;
 const id=()=>root.crypto.randomUUID();
 const add=(kind,p={})=>{blocks.push({id:id(),kind,port:0,power:40,reverse:false,seconds:1,color:2,note:60,text:'Bonjour !',count:3,rule:'touch',threshold:20,degrees:90,...p});};
 const warn=t=>{if(!warnings.includes(t))warnings.push(t);};
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i];let m;
  if(t==='{'){stack.push('other');continue;}
  if(t==='}'){const k=stack.pop();if(k==='block')add('end');continue;}
  const opens=tokens[i+1]==='{';
  if(skipStop&&/^motors\.(largeBC\.stop|stopAll)\(\)$/.test(t)){skipStop=false;continue;}
  skipStop=false;
  if((m=t.match(/^for \(let (\w+) = 0; \1 < (\d+); \1\+\+\)$/))&&opens){add('repeatStart',{count:clamp(+m[2],1,20)});if(+m[2]>20)warn('Une boucle de plus de 20 tours est ramenée à 20.');stack.push('block');i++;continue;}
  if((m=t.match(/^(forever|loops\.forever)\(function ?\(\) ?$/)||t.match(/^forever\(\(\) => $/))&&opens){add('repeatStart',{count:20});forever=true;stack.push('block');i++;continue;}
  if(/^while \(true\)$/.test(t)&&opens){add('repeatStart',{count:20});forever=true;stack.push('block');i++;continue;}
  if((m=t.match(/^if \((.*)\)$/))&&opens){const c=parseCondition(m[1]);if(c){add('ifSensor',c);stack.push('block');}else{warn('Condition non reconnue, son contenu est importé sans le « si » : '+m[1].slice(0,60));stack.push('other');}i++;continue;}
  if(opens){warn('Groupe non reconnu, son contenu est importé à plat : '+t.slice(0,60));stack.push('other');i++;continue;}
  if(t===')'||t==='})'||t===')}'||/^\)+$/.test(t))continue;
  // Moteurs
  if((m=t.match(/^motors\.largeBC\.tank\((-?[\d.]+), ?(-?[\d.]+)(?:, ?(-?[\d.]+), ?(MoveUnit\.\w+))?\)$/))){
   const a=+m[1],b=+m[2];
   if(m[3]===undefined){if(a===-b&&a!==0){pendingTurn=a>0?1:-1;continue;}warn('Moteurs B+C sans durée : remplacé par 1 s.');}
   const d=m[3]===undefined?1:duration(m[3],m[4]);
   if(d===null){warn('Durée en degrés ou en rotations non prise en charge : '+t.slice(0,60));continue;}
   if(a===b){add('move',{power:power(a),reverse:a<0,seconds:secs(d*1000)});continue;}
   add('motor',{port:1,power:power(a),reverse:a<0,seconds:secs(d*1000)});add('motor',{port:2,power:power(b),reverse:b<0,seconds:secs(d*1000)});warn('Moteurs B et C à vitesses différentes : convertis en deux moteurs l’un après l’autre.');continue;
  }
  if((m=t.match(/^motors\.largeBC\.steer\((-?[\d.]+), ?(-?[\d.]+), ?(-?[\d.]+), ?(MoveUnit\.\w+)\)$/))){const d=duration(m[3],m[4]);if(d===null){warn('Durée en degrés ou en rotations non prise en charge : '+t.slice(0,60));continue;}if(+m[1]!==0)warn('Direction (steer) non nulle : convertie en ligne droite.');add('move',{power:power(+m[2]),reverse:+m[2]<0,seconds:secs(d*1000)});continue;}
  if((m=t.match(/^motors\.(?:large|medium)([A-D])\.run\((-?[\d.]+), ?(-?[\d.]+), ?(MoveUnit\.\w+)\)$/))){const d=duration(m[3],m[4]);if(d===null){warn('Durée en degrés ou en rotations non prise en charge : '+t.slice(0,60));continue;}add('motor',{port:PORTS.indexOf(m[1]),power:power(+m[2]),reverse:+m[2]<0,seconds:secs(d*1000)});continue;}
  if(/^motors\.(stopAll|large[A-D]+\.stop|medium[A-D]\.stop)\(\)$/.test(t)){add('stop');continue;}
  if(/^sensors\.gyro\d\.reset\(\)$/.test(t))continue;
  if((m=t.match(/^sensors\.gyro\d\.pauseUntilRotated\((-?[\d.]+)/))){const deg=+m[1];if(pendingTurn){add('turn',{degrees:clamp(Math.round(Math.abs(deg)),1,720),reverse:pendingTurn<0});pendingTurn=0;skipStop=true;}else add('waitSensor',{rule:'angle',threshold:clamp(Math.round(Math.abs(deg)),0,360)});continue;}
  if(pendingTurn){warn('Virage sur place sans gyroscope : ignoré.');pendingTurn=0;}
  // Lumière, écran, sons, attente
  if((m=t.match(/^brick\.setStatusLight\(StatusLight\.(\w+)\)$/))){const name=m[1].replace(/Flash|Pulse/,'');const c=LIGHTS.indexOf(name);add('light',{color:c<0?0:c});if(name!==m[1])warn('Lumière clignotante convertie en lumière fixe.');continue;}
  if((m=t.match(/^brick\.showString\(("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'), ?\d+\)$/))){let s;try{s=m[1][0]==='"'?JSON.parse(m[1]):m[1].slice(1,-1);}catch{s=m[1].slice(1,-1);}add('screen',{text:s.slice(0,120)||'Bonjour !'});continue;}
  if(/^brick\.clearScreen\(\)$/.test(t)){add('screen',{text:' '});continue;}
  if((m=t.match(/^music\.playTone\(([^,]+), ?(.+)\)$/))){let f=parseNumber(m[1]);const n=m[1].match(/^Note\.(\w+)$/);if(n&&NOTE_NAMES[n[1]]!==undefined)f=freq(NOTE_NAMES[n[1]]);let d=parseNumber(m[2]);if(d===null&&/music\.beat/.test(m[2]))d=500;if(f===null||d===null){warn('Note non reconnue : '+t.slice(0,60));continue;}add('tone',{note:nearestNote(f),seconds:clamp(Math.round(d/500)/2,0.5,3)});continue;}
  if((m=t.match(/^(?:pause|loops\.pause)\((\d+(?:\.\d+)?)\)$/))){add('wait',{seconds:secs(+m[1])});continue;}
  // Attentes de capteurs
  if(/^sensors\.touch\d\.pauseUntil\(ButtonEvent\.(Pressed|Bumped)\)$/.test(t)){add('waitSensor',{rule:'touch'});continue;}
  if(/^sensors\.color\d\.pauseUntilColorDetected\(ColorSensorColor\.Red\)$/.test(t)){add('waitSensor',{rule:'color'});continue;}
  if(/^brick\.button(Enter|Center)\.pauseUntil\(ButtonEvent\.(Pressed|Bumped)\)$/.test(t)){add('waitSensor',{rule:'button'});continue;}
  if((m=t.match(/^pauseUntil\(\(\) => (.+)\)$/))){const c=parseCondition(m[1]);if(c){add('waitSensor',c);continue;}}
  if(/^let \w+ = 0$/.test(t))continue;
  warn('Instruction non prise en charge, ignorée : '+t.slice(0,70));
 }
 while(stack.length){if(stack.pop()==='block')add('end');}
 if(forever)warn('« Toujours » est converti en « Répéter 20 fois ».');
 const count=blocks.filter(b=>b.kind!=='end').length;
 if(!count)throw Error('Aucun bloc reconnu. Copie le code depuis l’onglet JavaScript de MakeCode EV3.');
 if(count>100)throw Error('Ce programme a plus de 100 blocs : l’atelier ne peut pas tout afficher.');
 let depth=0;for(const b of blocks){if(b.kind==='repeatStart'||b.kind==='ifSensor'){depth++;if(depth>4)throw Error('Plus de 4 groupes emboîtés : simplifie le programme dans MakeCode.');}if(b.kind==='end')depth--;}
 return {blocks,warnings};
}
const api={toMakeCode,fromMakeCode};
root.EV3MakeCode=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
