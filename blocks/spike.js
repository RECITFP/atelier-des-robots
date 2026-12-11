/* SPIKE (Prime et Essential) : blocs construits avec factory.js. Roues A (gauche) et B (droite); capteurs : C force, D distance, E couleur. */
(function(root){'use strict';
const F=root.RobotBlockFactory||require('./factory.js'),{dd,num,text,COLORS7,NOTES,IMAGES}=F;
const direction=()=>dd('DIRECTION',[['à droite','right'],['à gauche','left']]);
const lib=F.family({prefix:'spike',
 rule:[['obstacle à moins de … cm','near'],['capteur de force appuyé','force'],['couleur rouge','color'],['lumière inférieure à … %','dark'],['rotation du hub d’au moins … degrés','angle'],['bouton gauche du hub appuyé','button']],
 defaultRule:'near',threshold:true,
 blocks:{
  move:['%1 à %2 %% pendant %3 s',[dd('DIRECTION',[['Avancer','right'],['Reculer','left']]),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'move'],
  turn:['Tourner %1 de %2 degrés',[direction(),num('DEGREES',90,1,720)],'move'],
  motor:['Moteur %1 %2 à %3 %% pendant %4 s',[dd('PORT',[['A','0'],['B','1'],['C','2'],['D','3'],['E','4'],['F','5']]),direction(),num('POWER',40,0,100,10),num('SECONDS',1,0.5,30,0.5)],'move'],
  stop:['Arrêter les moteurs',[],'move'],
  image:['Afficher l’image %1',[dd('TEXT',IMAGES)],'look'],
  screen:['Écrire %1 sur la matrice',[text('Bonjour')],'look'],
  light:['Lumière du bouton %1',[dd('COLOR',COLORS7)],'look'],
  tone:['Note %1 pendant %2 s',[dd('NOTE',NOTES),num('SECONDS',0.5,0.5,3,0.5)],'sound'],
  say:['Dire sur cet appareil %1',[text('Bravo !')],'sound'],
  wait:['Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'control']
 }
});
root.SpikeBlocks=lib;if(typeof module!=='undefined')module.exports=lib;
})(globalThis);
