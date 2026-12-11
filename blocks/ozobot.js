/* Ozobot : blocs construits avec factory.js. Simulation seulement : pas de connexion directe. */
(function(root){'use strict';
const F=root.RobotBlockFactory||require('./factory.js'),{dd,num,text,COLORS7,NOTES,IMAGES}=F;
const direction=()=>dd('DIRECTION',[['à droite','right'],['à gauche','left']]);
const lib=F.family({prefix:'ozobot',
 rule:[['ligne sous le robot','line'],['aucune ligne','noLine'],['zone rouge sous le robot','red']],
 defaultRule:'line',threshold:false,
 blocks:{
  move:['%1 à %2 %% pendant %3 s',[dd('DIRECTION',[['Avancer','right'],['Reculer','left']]),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'move'],
  turn:['Tourner %1 de %2 degrés',[direction(),num('DEGREES',90,1,720)],'move'],
  follow:['Suivre la ligne pendant %1 s',[num('SECONDS',2,0.5,30,0.5)],'move'],
  stop:['Arrêter',[],'move'],
  light:['Lumière %1',[dd('COLOR',COLORS7)],'look'],
  tone:['Note %1 pendant %2 s',[dd('NOTE',NOTES),num('SECONDS',0.5,0.5,3,0.5)],'sound'],
  say:['Dire %1',[text('Bravo !')],'sound'],
  wait:['Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'control']
 }
});
root.OzobotBlocks=lib;if(typeof module!=='undefined')module.exports=lib;
})(globalThis);
