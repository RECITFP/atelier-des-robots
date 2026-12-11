/* Makey Makey : blocs construits avec factory.js. Le Makey Makey agit comme un clavier : aucune connexion à établir. */
(function(root){'use strict';
const F=root.RobotBlockFactory||require('./factory.js'),{dd,num,text,COLORS7,NOTES,IMAGES}=F;
const direction=()=>dd('DIRECTION',[['à droite','right'],['à gauche','left']]);
const lib=F.family({prefix:'makey',
 rule:[['flèche du haut','up'],['flèche du bas','down'],['flèche de gauche','left'],['flèche de droite','right'],['espace','space'],['clic','click']],
 defaultRule:'space',threshold:false,
 blocks:{
  image:['Montrer %1',[dd('TEXT',IMAGES)],'look'],
  screen:['Écrire %1 à l’écran',[text('Bonjour !')],'look'],
  light:['Couleur de l’écran %1',[dd('COLOR',COLORS7)],'look'],
  tone:['Note %1 pendant %2 s',[dd('NOTE',NOTES),num('SECONDS',0.5,0.5,3,0.5)],'sound'],
  say:['Dire %1',[text('Bravo !')],'sound'],
  wait:['Attendre %1 s',[num('SECONDS',1,0.5,30,0.5)],'control']
 }
});
root.MakeyBlocks=lib;if(typeof module!=='undefined')module.exports=lib;
})(globalThis);
