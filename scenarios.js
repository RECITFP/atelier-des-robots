/* Dix scénarios de démonstration par robot. Chaque étape : [type de bloc, réglages].
   Les groupes Répéter / Si se terminent par ['end']. Chargés avec « Charger ce scénario ». */
(function(root){'use strict';
const R=(n)=>['repeatStart',{count:n}],END=['end'];
const S={
 wedo:[
  ['Arc-en-ciel','Le hub change de couleur, comme un arc-en-ciel.',[R(2),['light',{color:0}],['wait',{seconds:.5}],['light',{color:1}],['wait',{seconds:.5}],['light',{color:2}],['wait',{seconds:.5}],['light',{color:3}],['wait',{seconds:.5}],['light',{color:4}],['wait',{seconds:.5}],END,['light',{color:6}]]],
  ['Le ventilateur','Le moteur 1 tourne trois secondes, puis s’arrête.',[['say',{text:'Attention, ça va souffler !'}],['motor',{port:1,power:60,seconds:3}],['say',{text:'Ouf, il fait plus frais.'}]]],
  ['L’alarme anti-voleur','Quand un objet s’approche, le hub sonne en rouge.',[['light',{color:2}],['waitSensor',{rule:'Objet proche'}],R(4),['light',{color:0}],['tone',{note:72,seconds:.5}],['light',{color:6}],['wait',{seconds:.5}],END]],
  ['Le manège','Le moteur tourne dans un sens, puis dans l’autre.',[R(3),['motor',{port:1,seconds:1.5}],['motor',{port:1,seconds:1.5,reverse:true}],END]],
  ['Petite musique','Do, ré, mi, fa, sol… puis on redescend.',[['tone',{note:60}],['tone',{note:62}],['tone',{note:64}],['tone',{note:65}],['tone',{note:67}],['tone',{note:65}],['tone',{note:64}],['tone',{note:62}],['tone',{note:60,seconds:1}]]],
  ['Le niveau à bulle','Incline le capteur : le hub dit de quel côté il penche.',[R(10),['ifSensor',{rule:'Incliné à gauche'}],['light',{color:3}],['say',{text:'À gauche'}],END,['ifSensor',{rule:'Incliné à droite'}],['light',{color:1}],['say',{text:'À droite'}],END,['ifSensor',{rule:'Bien droit'}],['light',{color:2}],END,['wait',{seconds:1}],END]],
  ['La porte automatique','Un objet approche : la porte s’ouvre, attend, puis se ferme.',[['waitSensor',{rule:'Objet proche'}],['say',{text:'Bienvenue !'}],['motor',{port:1,seconds:1}],['wait',{seconds:2}],['motor',{port:1,seconds:1,reverse:true}]]],
  ['Les deux moteurs','Les moteurs 1 et 2 tournent ensemble, puis séparément.',[['motor',{port:0,seconds:2}],['motor',{port:1,seconds:1}],['motor',{port:2,seconds:1}]]],
  ['Le phare','Le hub clignote en blanc, comme un phare.',[R(6),['light',{color:5}],['wait',{seconds:.5}],['light',{color:6}],['wait',{seconds:1}],END]],
  ['Bonjour, le bouton','Appuie sur le bouton du hub pour démarrer la fête.',[['say',{text:'Appuie sur mon bouton !'}],['waitSensor',{rule:'Bouton du hub appuyé'}],['light',{color:4}],['tone',{note:67}],['motorOn',{port:1}],['wait',{seconds:2}],['stopMotor',{port:1}]]]
 ],
 ev3:[
  ['Le carré','EV3 dessine un carré : quatre côtés, quatre virages.',[R(4),['move',{seconds:1.5}],['turn',{degrees:90}],END,['screen',{text:'Carré !'}]]],
  ['Le triangle','Trois côtés et trois virages de 120 degrés.',[R(3),['move',{seconds:1.5}],['turn',{degrees:120}],END]],
  ['Stop devant le mur','EV3 avance jusqu’à un obstacle à moins de 20 cm.',[['screen',{text:'J’avance'}],['ifSensor',{rule:'near',threshold:20}],['say',{text:'Déjà un obstacle !'}],END,R(8),['ifSensor',{rule:'near',threshold:200}],['move',{seconds:.5}],END,END,['light',{color:1}]]],
  ['Le feu de circulation','Vert, orange, rouge… comme dans la rue.',[R(2),['light',{color:2}],['wait',{seconds:2}],['light',{color:3}],['wait',{seconds:1}],['light',{color:1}],['wait',{seconds:2}],END,['light',{color:0}]]],
  ['Touche pour partir','Appuie sur le capteur tactile pour lancer la course.',[['screen',{text:'Touche-moi !'}],['waitSensor',{rule:'touch'}],['tone',{note:67}],['move',{seconds:2}],['screen',{text:'Arrivé !'}]]],
  ['La danse','EV3 tourne à gauche, à droite, et fait un tour complet.',[R(2),['turn',{degrees:45}],['turn',{degrees:45,reverse:true}],END,['turn',{degrees:360}],['say',{text:'Ta-da !'}]]],
  ['L’aller-retour','Avance, fais demi-tour, reviens au départ.',[['move',{seconds:2}],['turn',{degrees:180}],['move',{seconds:2}],['turn',{degrees:180}]]],
  ['Le détecteur de rouge','EV3 avance et s’arrête sur la zone rouge.',[R(10),['ifSensor',{rule:'color'}],['light',{color:1}],['screen',{text:'Rouge !'}],END,['move',{seconds:.5}],END]],
  ['Le chanteur','EV3 joue une petite mélodie en affichant les notes.',[['screen',{text:'Do'}],['tone',{note:60}],['screen',{text:'Mi'}],['tone',{note:64}],['screen',{text:'Sol'}],['tone',{note:67}],['screen',{text:'Do'}],['tone',{note:60,seconds:1}]]],
  ['Le bras robot','Le moteur A monte et descend un bras.',[R(3),['motor',{port:0,seconds:1}],['wait',{seconds:.5}],['motor',{port:0,seconds:1,reverse:true}],END]]
 ],
 mbot:[
  ['Les yeux qui clignent','Les deux lumières clignotent en bleu.',[R(5),['light',{color:3}],['wait',{seconds:.5}],['light',{color:0}],['wait',{seconds:.5}],END]],
  ['La patrouille','mBot avance, tourne, avance, tourne…',[R(4),['move',{seconds:1}],['turn',{seconds:1}],END]],
  ['Le chat peureux','mBot recule s’il voit un obstacle.',[R(10),['ifSensor',{rule:'near',threshold:20}],['light',{color:1}],['move',{seconds:1,reverse:true}],END,['wait',{seconds:.5}],END]],
  ['Le suiveur de ligne','mBot regarde la ligne noire et corrige sa route.',[R(20),['ifSensor',{rule:'lineBoth'}],['move',{seconds:.5}],END,['ifSensor',{rule:'lineLeft'}],['turn',{seconds:.5,reverse:true}],END,['ifSensor',{rule:'lineRight'}],['turn',{seconds:.5}],END,['ifSensor',{rule:'lineNone'}],['move',{seconds:.5}],END,END]],
  ['Feu de police','Une lumière rouge, une lumière bleue, en alternance.',[R(6),['light',{port:1,color:1}],['light',{port:2,color:3}],['wait',{seconds:.5}],['light',{port:1,color:3}],['light',{port:2,color:1}],['wait',{seconds:.5}],END,['light',{color:0}]]],
  ['Bouton de départ','Appuie sur le bouton du robot pour partir.',[['say',{text:'Appuie sur mon bouton'}],['waitSensor',{rule:'button'}],['tone',{note:67}],['move',{seconds:2}]]],
  ['La toupie','mBot tourne sur lui-même en jouant des notes.',[R(4),['turn',{seconds:.5}],['tone',{note:64}],END,['light',{color:4}]]],
  ['Bonne nuit','Quand il fait sombre, mBot allume ses lumières.',[['waitSensor',{rule:'dark',threshold:30}],['light',{color:6}],['say',{text:'Il fait noir, j’allume !'}]]],
  ['Le slalom','mBot zigzague à gauche et à droite.',[R(3),['turn',{seconds:.5}],['move',{seconds:1}],['turn',{seconds:.5,reverse:true}],['move',{seconds:1}],END]],
  ['Le concert','mBot joue une gamme et danse.',[['tone',{note:60}],['tone',{note:62}],['tone',{note:64}],['tone',{note:65}],['tone',{note:67}],['turn',{seconds:1}],['say',{text:'Merci, merci !'}]]]
 ],
 spike:[
  ['Un cœur qui bat','La matrice affiche un cœur qui clignote.',[R(5),['image',{text:'heart'}],['wait',{seconds:.5}],['screen',{text:' '}],['wait',{seconds:.5}],END]],
  ['Le carré précis','Le gyroscope du hub aide à tourner de 90 degrés.',[R(4),['move',{seconds:1.5}],['turn',{degrees:90}],END,['image',{text:'yes'}]]],
  ['Le radar','Si un obstacle est à moins de 15 cm, SPIKE recule.',[R(10),['ifSensor',{rule:'near',threshold:15}],['image',{text:'surprised'}],['move',{seconds:1,reverse:true}],END,['move',{seconds:.5}],END]],
  ['Bouton magique','Appuie sur le capteur de force pour changer l’humeur.',[['image',{text:'sad'}],['waitSensor',{rule:'force'}],['image',{text:'happy'}],['tone',{note:72}]]],
  ['Le message défilant','La matrice écrit un message lettre par lettre.',[['screen',{text:'Salut la classe'}],['image',{text:'happy'}]]],
  ['La chasse au rouge','SPIKE avance jusqu’à la zone rouge.',[R(10),['ifSensor',{rule:'color'}],['light',{color:1}],['image',{text:'star'}],END,['move',{seconds:.5}],END]],
  ['Le feu de circulation','La lumière du bouton passe au vert, orange, rouge.',[R(2),['light',{color:2}],['wait',{seconds:2}],['light',{color:4}],['wait',{seconds:1}],['light',{color:1}],['wait',{seconds:2}],END]],
  ['La grue','Le moteur C monte et descend la charge.',[['image',{text:'arrow'}],['motor',{port:2,seconds:1}],['wait',{seconds:1}],['motor',{port:2,seconds:1,reverse:true}],['image',{text:'yes'}]]],
  ['La valse','SPIKE tourne et joue trois notes, trois fois.',[R(3),['turn',{degrees:120}],['tone',{note:60}],['tone',{note:64}],['tone',{note:67}],END]],
  ['Le gardien','Quand le hub a tourné de 45 degrés, il sonne l’alarme.',[['image',{text:'happy'}],['waitSensor',{rule:'angle',threshold:45}],['image',{text:'no'}],R(3),['tone',{note:72}],['wait',{seconds:.5}],END]]
 ],
 nxt:[
  ['Le carré minuté','NXT tourne pendant un temps choisi à chaque coin.',[R(4),['move',{seconds:1.5}],['turn',{seconds:1}],END]],
  ['Touche pour partir','Appuie sur le capteur tactile (prise 1) pour partir.',[['say',{text:'Touche mon capteur'}],['waitSensor',{rule:'touch'}],['tone',{note:67}],['move',{seconds:2}]]],
  ['Applaudis-moi !','Un bruit fort fait avancer le robot.',[['say',{text:'Tape des mains !'}],['waitSensor',{rule:'loud',threshold:60}],['move',{seconds:1}],['tone',{note:72}]]],
  ['Le mur invisible','Avance tant qu’aucun obstacle n’est proche.',[R(10),['ifSensor',{rule:'near',threshold:25}],['stop'],['say',{text:'Obstacle !'}],END,['move',{seconds:.5}],END]],
  ['Le chercheur de noir','NXT avance jusqu’à la ligne noire.',[R(10),['ifSensor',{rule:'dark',threshold:30}],['tone',{note:60,seconds:1}],END,['move',{seconds:.5}],END]],
  ['La mélodie','NXT joue Frère Jacques (début).',[['tone',{note:60}],['tone',{note:62}],['tone',{note:64}],['tone',{note:60}],['tone',{note:60}],['tone',{note:62}],['tone',{note:64}],['tone',{note:60}]]],
  ['La pince','Le moteur A ouvre et ferme une pince.',[R(2),['motor',{port:0,seconds:1}],['wait',{seconds:1}],['motor',{port:0,seconds:1,reverse:true}],END]],
  ['La toupie','NXT tourne sur lui-même trois fois.',[R(3),['turn',{seconds:2}],['tone',{note:67}],END]],
  ['Le zigzag','NXT avance en zigzag.',[R(4),['turn',{seconds:.5}],['move',{seconds:1}],['turn',{seconds:.5,reverse:true}],['move',{seconds:1}],END]],
  ['Le gardien sonore','Si quelqu’un parle fort, NXT recule.',[R(10),['ifSensor',{rule:'loud',threshold:70}],['move',{seconds:1,reverse:true}],END,['wait',{seconds:.5}],END]]
 ],
 makey:[
  ['Le piano banane','Chaque flèche joue une note : branche des bananes !',[R(20),['ifSensor',{rule:'up'}],['tone',{note:60}],END,['ifSensor',{rule:'down'}],['tone',{note:64}],END,['ifSensor',{rule:'left'}],['tone',{note:67}],END,['ifSensor',{rule:'right'}],['tone',{note:72}],END,['wait',{seconds:.5}],END]],
  ['Le bouton du quiz','Appuie sur espace pour répondre en premier.',[['screen',{text:'Prêt ?'}],['waitSensor',{rule:'space'}],['light',{color:2}],['tone',{note:72}],['say',{text:'Bravo, tu as appuyé le premier !'}]]],
  ['Les émotions','Chaque flèche montre une émotion différente.',[R(15),['ifSensor',{rule:'up'}],['image',{text:'happy'}],END,['ifSensor',{rule:'down'}],['image',{text:'sad'}],END,['ifSensor',{rule:'left'}],['image',{text:'surprised'}],END,['ifSensor',{rule:'right'}],['image',{text:'heart'}],END,['wait',{seconds:.5}],END]],
  ['La batterie','Espace fait boum, clic fait tchak.',[R(20),['ifSensor',{rule:'space'}],['tone',{note:60,seconds:.5}],END,['ifSensor',{rule:'click'}],['tone',{note:72,seconds:.5}],END,['wait',{seconds:.5}],END]],
  ['Vrai ou faux','Flèche gauche : vrai. Flèche droite : faux.',[['say',{text:'Le soleil est une étoile. Vrai ou faux ?'}],['waitSensor',{rule:'left'}],['image',{text:'yes'}],['say',{text:'Bonne réponse !'}]]],
  ['La boîte à couleurs','Chaque touche colore l’écran.',[R(15),['ifSensor',{rule:'up'}],['light',{color:1}],END,['ifSensor',{rule:'down'}],['light',{color:2}],END,['ifSensor',{rule:'left'}],['light',{color:3}],END,['ifSensor',{rule:'right'}],['light',{color:4}],END,['wait',{seconds:.5}],END]],
  ['La sonnette','Quand on touche la porte (espace), ça sonne.',[R(5),['waitSensor',{rule:'space'}],['tone',{note:67}],['tone',{note:60}],['say',{text:'Quelqu’un est à la porte !'}],END]],
  ['Le compte à rebours','Appuie sur clic pour lancer la fusée.',[['waitSensor',{rule:'click'}],['screen',{text:'3'}],['wait',{seconds:1}],['screen',{text:'2'}],['wait',{seconds:1}],['screen',{text:'1'}],['wait',{seconds:1}],['image',{text:'arrow'}],['say',{text:'Décollage !'}]]],
  ['Le jeu de Simon','Suis l’ordre : haut, puis bas, puis espace.',[['say',{text:'Haut, bas, espace !'}],['waitSensor',{rule:'up'}],['tone',{note:60}],['waitSensor',{rule:'down'}],['tone',{note:64}],['waitSensor',{rule:'space'}],['tone',{note:67}],['image',{text:'star'}],['say',{text:'Tu as une super mémoire !'}]]],
  ['Le conteur','Chaque appui sur espace fait avancer l’histoire.',[['screen',{text:'Il était une fois…'}],['waitSensor',{rule:'space'}],['screen',{text:'un petit robot'}],['waitSensor',{rule:'space'}],['screen',{text:'qui aimait les bananes.'}],['waitSensor',{rule:'space'}],['image',{text:'heart'}],['say',{text:'Fin !'}]]]
 ],
 sphero:[
  ['Le carré','Sphero roule vers 0, 90, 180 et 270 degrés.',[['roll',{degrees:0,seconds:1}],['roll',{degrees:90,seconds:1}],['roll',{degrees:180,seconds:1}],['roll',{degrees:270,seconds:1}],['light',{color:2}]]],
  ['L’arc-en-ciel','Sphero change de couleur.',[R(2),['light',{color:1}],['wait',{seconds:.5}],['light',{color:4}],['wait',{seconds:.5}],['light',{color:2}],['wait',{seconds:.5}],['light',{color:3}],['wait',{seconds:.5}],['light',{color:5}],['wait',{seconds:.5}],END]],
  ['L’aller-retour','Sphero avance, puis recule.',[['light',{color:3}],['move',{seconds:1.5}],['wait',{seconds:.5}],['move',{seconds:1.5,reverse:true}]]],
  ['Le triangle','Trois côtés, trois virages de 120 degrés.',[R(3),['move',{seconds:1}],['turn',{degrees:120}],END]],
  ['Le rebond','En simulation, Sphero roule jusqu’à toucher un obstacle.',[['light',{color:2}],['roll',{degrees:0,seconds:2}],['ifSensor',{rule:'collision'}],['light',{color:1}],['say',{text:'Boing !'}],END]],
  ['Le phare tournant','Sphero tourne sur lui-même en clignotant.',[R(8),['turn',{degrees:45}],['light',{color:6}],['wait',{seconds:.5}],['light',{color:0}],END]],
  ['Le zigzag','Sphero roule en zigzag.',[R(3),['roll',{degrees:45,seconds:1}],['roll',{degrees:315,seconds:1}],END]],
  ['La fête','Musique et couleurs sur cet appareil et sur Sphero.',[['light',{color:5}],['tone',{note:60}],['light',{color:3}],['tone',{note:64}],['light',{color:2}],['tone',{note:67}],['say',{text:'C’est la fête !'}]]],
  ['L’étoile','Cinq branches : cinq virages de 144 degrés.',[R(5),['move',{seconds:1}],['turn',{degrees:144}],END,['light',{color:4}]]],
  ['Le feu de circulation','Vert, orange, rouge.',[['light',{color:2}],['wait',{seconds:2}],['light',{color:4}],['wait',{seconds:1}],['light',{color:1}],['wait',{seconds:2}],['light',{color:0}]]]
 ],
 ozobot:[
  ['Le tour de piste','Ozobot suit la ligne noire du cercle.',[['move',{seconds:1}],['follow',{seconds:8}],['light',{color:2}]]],
  ['Le carré','Avance et tourne de 90 degrés, quatre fois.',[R(4),['move',{seconds:1}],['turn',{degrees:90}],END]],
  ['Trouve la ligne','Ozobot avance jusqu’à trouver une ligne.',[R(10),['ifSensor',{rule:'line'}],['light',{color:2}],['say',{text:'Ligne trouvée !'}],END,['move',{seconds:.5}],END]],
  ['Le disco','Ozobot change de couleur en rythme.',[R(3),['light',{color:1}],['tone',{note:60}],['light',{color:3}],['tone',{note:64}],['light',{color:2}],['tone',{note:67}],END]],
  ['Le suiveur prudent','Il suit la ligne, puis s’arrête quand elle disparaît.',[['move',{seconds:1}],R(10),['ifSensor',{rule:'line'}],['follow',{seconds:1}],END,['ifSensor',{rule:'noLine'}],['light',{color:1}],END,END]],
  ['La toupie','Ozobot fait deux tours sur lui-même.',[['turn',{degrees:720}],['light',{color:5}],['say',{text:'J’ai le tournis !'}]]],
  ['La zone rouge','Ozobot cherche la zone rouge.',[R(12),['ifSensor',{rule:'red'}],['light',{color:1}],['say',{text:'Zone rouge !'}],END,['move',{seconds:.5}],END]],
  ['Le zigzag','Ozobot zigzague à gauche et à droite.',[R(3),['turn',{degrees:45}],['move',{seconds:1}],['turn',{degrees:90,reverse:true}],['move',{seconds:1}],['turn',{degrees:45}],END]],
  ['L’hexagone','Six côtés et six virages de 60 degrés.',[R(6),['move',{seconds:.5}],['turn',{degrees:60}],END]],
  ['Le feu de circulation','Vert, orange, rouge, puis il repart.',[['light',{color:2}],['move',{seconds:1}],['light',{color:4}],['wait',{seconds:1}],['light',{color:1}],['wait',{seconds:2}],['light',{color:2}],['move',{seconds:1}]]]
 ]
};
const list={};
for(const [family,items] of Object.entries(S))list[family]=items.map(([title,description,steps])=>({title,description,steps}));
root.RobotScenarios=list;if(typeof module!=='undefined')module.exports=list;
})(globalThis);
