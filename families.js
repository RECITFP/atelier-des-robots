/* Réglages des robots ajoutés en 0.7.0 : SPIKE, NXT, Makey Makey, Sphero et Ozobot.
   app.js lit ces réglages ; WeDo, EV3 et mBot gardent leur code d'origine. */
(function(root){'use strict';
const C={start:'#368641',move:'#007d85',look:'#a65e00',sound:'#8e429c',control:'#6350ab',sensor:'#256da4'};
const LIGHTS7=['éteinte','rouge','verte','bleue','orange','violette','blanche'];
const start=['▶ Départ',C.start,['start']],sounds=b=>['♫ Sons',C.sound,b?['tone']:['tone','say']],actions=['↻ Actions',C.control,['wait','repeatStart']],sensors=['◉ Capteurs',C.sensor,['waitSensor','ifSensor']];
const F={
 spike:{name:'SPIKE',lib:'SpikeBlocks',hardware:'SpikeLink',api:'bluetooth',defaultRule:'near',
  card:'Matrice lumineuse, gyroscope et capteurs',
  motors:['A','B','C','D','E','F'],lights:LIGHTS7,
  tools:{beginner:[start,['➜ Bouger',C.move,['move','stop']],['▦ Matrice',C.look,['image','light']],sounds(true),actions],
         all:[start,['➜ Bouger',C.move,['move','turn','motor','stop']],['▦ Matrice',C.look,['image','screen','light']],sounds(false),sensors,actions]},
  sensors:[['distance','Distance (cm)','range',0,200],['brightness','Lumière réfléchie (%)','range',0,100],['force','Capteur de force appuyé','checkbox'],['gyro','Rotation du hub (°)','range',-720,720],['color','Couleur détectée','select',0,0,['bleu','rouge','vert','blanc','noir']],['button','Bouton gauche du hub appuyé','checkbox']],
  compat:'SPIKE Prime ou Essential avec le micrologiciel SPIKE 3 — Bluetooth BLE dans Chrome (Windows ou Chromebook). Les blocs sont envoyés au hub sous forme de programme MicroPython, dans l’emplacement 0. Roues A (gauche) et B (droite) ; capteurs : C force, D distance, E couleur. Pilote expérimental, non testé sur matériel.',
  guide:['Allume le hub SPIKE. Il doit avoir le micrologiciel de l’application SPIKE 3.','Branche les roues sur A et B. Capteurs : force en C, distance en D, couleur en E.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis le hub. Le programme est envoyé au hub puis lancé.'],
  challenges:[
   ['Un sourire','Affiche une image contente sur la matrice.','Matrice → Afficher l’image, puis choisis 🙂 content.',[['image',{text:'happy'}]]],
   ['Un aller-retour','Avance une seconde, puis recule une seconde.','Bouger → Avancer, puis Bouger → Reculer. Utilise 40 %.',[['move'],['move',{reverse:true}]]],
   ['Appuie sur moi','Attends le capteur de force, puis allume le bouton en vert.','Capteurs → Attendre capteur de force appuyé, puis Matrice → Lumière du bouton verte. En simulation, ouvre Capteurs et coche Capteur de force appuyé.',[['waitSensor',{rule:'force'}],['light',{color:2}]]]]},
 nxt:{name:'NXT',lib:'NXTBlocks',hardware:'NXTLink',api:'serial',defaultRule:'touch',
  card:'Le classique de la robotique',
  motors:['A','B','C'],lights:LIGHTS7,
  tools:{beginner:[start,['➜ Bouger',C.move,['move','stop']],sounds(true),actions],
         all:[start,['➜ Bouger',C.move,['move','turn','motor','stop']],sounds(false),sensors,actions]},
  sensors:[['distance','Distance (cm)','range',0,250],['brightness','Lumière réfléchie (%)','range',0,100],['touch','Capteur tactile appuyé','checkbox'],['sound','Son ambiant (%)','range',0,100]],
  compat:'NXT — Chrome sur Windows : active le Bluetooth de la brique NXT, associe-la dans les réglages Bluetooth de Windows (code 1234), puis sélectionne son port série ici. Roues B/C ; capteurs : 1 toucher, 2 son, 3 lumière, 4 ultrasons. Pilote expérimental, non testé sur matériel.',
  guide:['Sur Windows avec Chrome, allume la brique NXT et active son Bluetooth (menu Bluetooth → Activé, Visibilité).','Un adulte associe le NXT dans les réglages Bluetooth de Windows (code habituel : 1234). Roues sur B et C, capteur tactile sur 1.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis le port série du NXT.'],
  challenges:[
   ['Un bip','Joue la note Do pendant une demi-seconde.','Sons → Note Do pendant 0,5 s.',[['tone',{seconds:.5}]]],
   ['Le petit carré','Répète 4 fois : avance, puis tourne.','Actions → Répéter 4 fois, puis à l’intérieur : Avancer et Tourner.',[['repeatStart',{count:4}],['move'],['turn'],['end']]],
   ['Touche et pars','Attends le capteur tactile, puis avance.','Capteurs → Attendre capteur tactile appuyé, puis Bouger → Avancer. En simulation, coche Capteur tactile appuyé dans Capteurs.',[['waitSensor',{rule:'touch'}],['move']]]]},
 makey:{name:'Makey Makey',lib:'MakeyBlocks',hardware:null,api:'none',noReal:true,defaultRule:'space',
  card:'Bananes, pâte à modeler et sons',
  motors:[],lights:['blanc','rouge','vert','bleu','orange','violet','blanc'],
  tools:{beginner:[start,['☺ Écran',C.look,['image','light']],sounds(true),['⌨ Touches',C.sensor,['waitSensor']],actions],
         all:[start,['☺ Écran',C.look,['image','screen','light']],sounds(false),['⌨ Touches',C.sensor,['waitSensor','ifSensor']],actions]},
  sensors:[],
  outputs:s=>'Touches : '+Object.entries(s.keys).filter(([,v])=>v).map(([k])=>({up:'haut',down:'bas',left:'gauche',right:'droite',space:'espace',click:'clic'})[k]).join(', ')||'Touches : aucune',
  compat:'Makey Makey se branche en USB et agit comme un clavier : flèches, espace et clic. Aucune connexion à établir, même sur Chromebook ou iPad avec adaptateur.',
  guide:[],
  challenges:[
   ['Un cœur','Montre un cœur à l’écran.','Écran → Montrer ❤ cœur.',[['image',{text:'heart'}]]],
   ['La note banane','Attends la touche espace, puis joue une note.','Touches → Attendre : espace, puis Sons → Note. Branche une banane sur ESPACE, ou appuie sur la barre d’espace.',[['waitSensor',{rule:'space'}],['tone']]],
   ['Haut et bas','Attends la flèche du haut, puis la flèche du bas, puis dis Bravo.','Touches → Attendre : flèche du haut, Attendre : flèche du bas, puis Sons → Dire Bravo !',[['waitSensor',{rule:'up'}],['waitSensor',{rule:'down'}],['say',{text:'Bravo !'}]]]]},
 sphero:{name:'Sphero',lib:'SpheroBlocks',hardware:'SpheroLink',api:'bluetooth',defaultRule:'collision',
  card:'Une boule qui roule partout',
  motors:[],lights:LIGHTS7,
  outputs:s=>`Cap : ${Math.round(((s.heading%360)+360)%360)}° · Lumière : ${LIGHTS7[s.lights[0]]}`,
  tools:{beginner:[start,['➜ Rouler',C.move,['roll','stop']],['☀ Lumière',C.look,['light']],sounds(true),actions],
         all:[start,['➜ Rouler',C.move,['roll','move','turn','stop']],['☀ Lumière',C.look,['light']],sounds(false),sensors,actions]},
  sensors:[['collision','Collision détectée','checkbox']],
  compat:'Sphero BOLT ou Sphero Mini — Bluetooth BLE dans Chrome (Windows ou Chromebook). Mouvements et lumière. Les notes et la voix sortent de cet appareil. Les capteurs restent en simulation pour l’instant. Pilote expérimental, non testé sur matériel.',
  guide:['Charge le Sphero, puis secoue-le pour le réveiller.','Pose-le au sol avec de l’espace autour. Sur un ordinateur avec Chrome compatible, active le Bluetooth.','Coche la vérification ci-dessous, touche Connecter mon robot et choisis ton Sphero (son nom commence par SB- ou SM-).'],
  challenges:[
   ['Une lumière bleue','Allume Sphero en bleu.','Lumière → Lumière bleue.',[['light',{color:3}]]],
   ['Vers la droite','Roule vers 90 degrés pendant une seconde.','Rouler → Rouler vers 90 ° à 40 % pendant 1 s.',[['roll',{degrees:90}]]],
   ['Le carré','Roule vers 0, 90, 180, puis 270 degrés.','Mets quatre blocs Rouler à la suite : 0, 90, 180 et 270 degrés.',[['roll',{degrees:0}],['roll',{degrees:90}],['roll',{degrees:180}],['roll',{degrees:270}]]]]},
 ozobot:{name:'Ozobot',lib:'OzobotBlocks',hardware:null,api:'none',noReal:true,defaultRule:'line',
  card:'Le petit robot qui suit les lignes',
  motors:[],lights:LIGHTS7,
  outputs:s=>`Lumière : ${LIGHTS7[s.lights[0]]} · Ligne : ${s.lineLeft||s.lineRight?'sous le robot':'aucune'}`,
  tools:{beginner:[start,['➜ Bouger',C.move,['move','turn','follow']],['☀ Lumière',C.look,['light']],sounds(true),actions],
         all:[start,['➜ Bouger',C.move,['move','turn','follow','stop']],['☀ Lumière',C.look,['light']],sounds(false),sensors,actions]},
  sensors:[],
  compat:'Ozobot : simulation seulement. La connexion directe à Ozobot n’est pas documentée publiquement.',
  guide:[],
  challenges:[
   ['Une lumière verte','Allume Ozobot en vert.','Lumière → Lumière verte.',[['light',{color:2}]]],
   ['Suis la ligne','Avance une seconde, puis suis la ligne pendant cinq secondes.','Bouger → Avancer, puis Bouger → Suivre la ligne pendant 5 s.',[['move'],['follow',{seconds:5}]]],
   ['Trouve la ligne','Avance jusqu’à trouver la ligne noire, puis allume le rouge.','Actions → Répéter, à l’intérieur Si ligne sous le robot alors lumière rouge, puis Avancer.',[['repeatStart',{count:10}],['ifSensor',{rule:'line'}],['light',{color:1}],['end'],['move',{seconds:.5}],['end']]]]}
};
root.RobotFamilies=F;if(typeof module!=='undefined')module.exports=F;
})(globalThis);
