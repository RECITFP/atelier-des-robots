/* NXT : blocs construits avec factory.js. Roues B et C; capteurs : 1 toucher, 2 son, 3 lumière, 4 ultrasons. */
(function(root){'use strict';
const F=root.RobotBlockFactory||require('./factory.js'),{dd,num,text,COLORS7,NOTES,IMAGES}=F;
const direction=()=>dd('DIRECTION',[['à droite','right'],['à gauche','left']]);
const lib=F.family({prefix:'nxt',
 rule:[['capteur tactile appuyé','touch'],['obstacle à moins de … cm','near'],['lumière inférieure à … %','dark'],['son plus fort que … %','loud']],
 defaultRule:'touch',threshold:true,
 blocks:{
  move:['%1 à %2 %% pendant %3 s',[dd('DIRECTION',[['Avancer','right'],['Reculer','left']]),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'move'],
  turn:['Tourner %1 pendant %2 s',[direction(),num('SECONDS',1,0.5,30,0.5)],'move'],
  motor:['Moteur %1 %2 à %3 %% pendant %4 s',[dd('PORT',[['A','0'],['B','1'],['C','2']]),direction(),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'move'],
  stop:['Arrêter les moteurs',[],'move'],
  tone:['Note %1 pendant %2 s',[dd('NOTE',NOTES),num('SECONDS',0.5,0.5,3,0.5)],'sound'],
  say:['Dire sur cet appareil %1',[text('Bravo !')],'sound'],
  wait:['Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'control']
 }
});
root.NXTBlocks=lib;if(typeof module!=='undefined')module.exports=lib;
})(globalThis);
