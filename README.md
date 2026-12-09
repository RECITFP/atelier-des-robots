# L’atelier des robots

Une webapp en français pour apprendre à programmer au primaire avec des blocs Blockly emboîtables. Sans compte, sans publicité et sans application officielle nécessaire pendant l’utilisation normale.

**Version 0.1.0 — prototype pédagogique.** Les simulations sont testées dans le navigateur. Les pilotes matériels sont implémentés mais **aucun essai sur robot physique ni sur PC Windows/Chromebook physique n’a été réalisé**. Ne pas présenter cette version comme une compatibilité matérielle certifiée.

## Ouvrir

[Ouvrir l’atelier](https://jfmeuniercow.github.io/atelier-des-robots/)

L’accueil sert uniquement à choisir WeDo 2.0, EV3 ou mBot. Chaque robot possède ses blocs et les modes **Simulation / Mon robot**. La simulation reste utilisable sans Bluetooth. Les modèles mBot Ranger, Mega, mBot2/Neo et 2,4 GHz sont présents pour identification ; leur simulation est le modèle pédagogique commun du mBot classique, pas une reproduction complète de leur matériel.

## Fonctionnalités

- Blocs emboîtables, séquence, attente, répétition, condition et attente de capteur.
- Moteurs, lumières, notes, voix de l’ordinateur et affichage EV3.
- Simulation de trajet EV3/mBot et de moteurs WeDo ; valeurs des capteurs modifiées manuellement.
- Surlignage du bloc actif, arrêt, aide, annulation, recentrage.
- Sauvegardes locales distinctes par robot/modèle, import et export JSON.
- Ressources Blockly 12.3.1 embarquées : aucun CDN nécessaire.
- Mise en cache hors ligne après installation complète du service worker. La première visite exige Internet.

## Connexion réelle

| Robot | Pilote présent | Conditions |
|---|---|---|
| WeDo 2.0 | Web Bluetooth BLE | Chrome compatible, autorisation Bluetooth, moteur/capteurs reconnus |
| EV3 | Web Serial sur Bluetooth classique SPP | Première cible : Chrome récent sur Windows, association Windows préalable, micrologiciel LEGO |
| mBot classique mCore BLE | Web Bluetooth | Module BLE Makeblock, micrologiciel de communication mBlock déjà présent, modèle confirmé par un adulte |
| mBot classique 2,4 GHz | Non | La clé USB radio n’est pas un module BLE |
| mBot Ranger / Mega / mBot2-Neo | Non | Protocoles distincts ; connexion désactivée, aucun ordre mCore envoyé |

Safari iPad ne fournit pas nativement les API matérielles nécessaires à cette webapp. Les navigateurs et politiques de gestion des écoles peuvent interdire Bluetooth ou Web Serial. Une API disponible dans le navigateur ne prouve pas qu’un robot fonctionnera.

Les échanges se font **directement entre le navigateur et le robot**, pas via GitHub. Pas de serveur de commande ni de Scratch Link requis pour les pilotes présents. Un robot se connecte à un seul appareil à la fois. Plusieurs élèves utilisent leurs simulations et plusieurs équipes peuvent utiliser des robots distincts en parallèle. Aucun mode d’édition collaborative n’est implémenté.

## Premier essai EV3 sur Windows

1. Charger/allumer l’EV3. Garder son micrologiciel LEGO ; ne pas installer ev3dev pour ce pilote.
2. Sur EV3, activer **Bluetooth** et **Visibilité**. Désactiver **iPhone/iPad/iPod** pour l’association à Windows.
3. Dans les réglages Bluetooth Windows, ajouter l’EV3 et confirmer le code affiché. Fermer toute application qui occupe déjà son port.
4. Ouvrir l’atelier dans **Chrome à jour**, choisir **EV3 → Mon robot**.
5. Vérifier le montage et cocher la confirmation adulte. Cliquer **Connecter mon robot**, puis sélectionner le port Bluetooth correspondant à l’EV3, parfois nommé « Standard Serial over Bluetooth ». Ne pas sélectionner un port d’un autre appareil.
6. L’app interroge la batterie de la brique avant d’activer Jouer. Si elle ne répond pas, la connexion est refusée.
7. Pour le premier essai, moteur libre de charge : choisir **Nouveau**, puis accrocher un bloc **Moteur A, 20 %, 1 seconde** sous le départ vert. Brancher un moteur sur A, puis Jouer.
8. Pour le défi carré fourni par **Exemple** : roues motrices B/C, **gyroscope sur la prise 2**. Le montage doit correspondre au sens des commandes ; le virage est interrompu après 20 secondes s’il n’atteint pas la cible.
9. Tester Arrêter, puis une sortie de page. Vérifier physiquement l’arrêt avant une utilisation en classe.

Capteurs EV3 attendus : prise 1 tactile, prise 2 gyroscope, prise 3 couleur, prise 4 ultrasons. Les commandes moteurs EV3 portent un délai d’arrêt exécuté par la brique ; les virages utilisent de courtes impulsions et des lectures du gyroscope. Texte EV3 limité à 24 caractères ASCII (accents translittérés). La voix reste celle de l’ordinateur.

## Premier essai WeDo / mBot

- WeDo : allumer le hub, choisir Mon robot, puis sélectionner son nom. Rebrancher les accessoires s’ils ne sont pas détectés. Un moteur n’est commandé qu’après identification sur la prise choisie. Les valeurs de proximité WeDo sont relatives, pas des centimètres.
- mBot : vérifier la mention **mCore** sur la carte et la présence d’un module BLE. Le nom « Makeblock » ne suffit pas à identifier le robot. Éteindre les autres robots lors du premier appairage. Le pilote reconnaît une réponse de micrologiciel, pas automatiquement le modèle physique.
- mBot : ultrasons sur prise 3 et détecteur de ligne sur prise 2 par défaut, réglables avant connexion dans le panneau adulte. Luminosité présentée sur une échelle pédagogique 0–100 %.
- Si le micrologiciel a été remplacé par un programme autonome, une remise en place du micrologiciel compatible peut être nécessaire avec un outil de maintenance. La webapp ne réalise pas cette opération.

## Limites et arrêt

En réel, puissance plafonnée à 40 % et mouvements temporisés limités à 2 secondes par bloc ; le bloc WeDo « Démarrer » continu est refusé. Durée du programme limitée à 5 minutes, attente de capteur limitée à 60 secondes. Les commandes ne constituent pas une preuve de mouvement mécanique.

WeDo et mBot peuvent continuer à tourner si la liaison est interrompue avant réception de l’arrêt. Le navigateur ne peut pas garantir l’envoi d’un arrêt à la fermeture, à la suspension de l’ordinateur ou en cas de perte radio. Un adulte doit pouvoir éteindre le robot. Arrêter le programme demande l’arrêt des moteurs ; cela ne coupe pas l’alimentation du robot.

La simulation n’est pas un moteur physique : pas de collisions, de mesure automatique d’obstacle, ni de suivi de ligne calculé depuis le dessin. Le panneau Capteurs sert à expérimenter des conditions. Les essais individuels de moteur affichent leur puissance sans déplacer le dessin.

## Données des élèves

Les programmes sont enregistrés dans le stockage local du navigateur, sans envoi à un serveur. Sur un appareil partagé, le prochain utilisateur du même profil de navigateur retrouve les programmes : utiliser Exporter/Importer pour des copies individuelles. Effacer les données du site peut supprimer les sauvegardes. GitHub Pages reste l’hébergeur et reçoit les requêtes ordinaires de consultation du site.

## Développement et tests

Aucune compilation ni installation npm nécessaire pour servir le site.

```sh
python3 -m http.server 8769 --bind 127.0.0.1
# puis http://127.0.0.1:8769
npm test  # Node 20+, aucune dépendance à installer
```

- `app.js` : navigation, éditeur, stockage et interface.
- `engine.js` : interpréteur borné ; aucun eval ni JavaScript généré exécuté.
- `bluetooth.js` : Web Serial EV3 et Web Bluetooth WeDo/mBot, encodeurs et parseurs.
- `blocks/` : définitions et compilateurs structurels Blockly.
- `tests/` : tests headless des blocs, simulations, annulation, trames et réponses simulées.

## Déploiement GitHub Pages

Paramètres du dépôt → Pages → Deploy from a branch → `main` → `/ (root)`. Le fichier `.nojekyll` permet de servir les fichiers statiques tels quels. HTTPS est nécessaire pour les API matérielles. Incrémenter le nom du cache dans `sw.js` lors d’une mise à jour ; fermer tous les onglets de l’atelier puis rouvrir pour activer une nouvelle version en attente.

## Références

- [Chrome : Bluetooth classique via Web Serial](https://developer.chrome.com/blog/serial-over-bluetooth/)
- [Microsoft MakeCode : association Bluetooth EV3](https://makecode.mindstorms.com/bluetooth)
- [EV3 iOS — référence des commandes, MIT](https://github.com/andiikaa/ev3ios)
- [Micrologiciel mBot Makeblock — référence du protocole](https://github.com/Makeblock-official/Makeblock-Libraries/blob/master/examples/Firmware_For_mBlock/mbot_firmware/mbot_firmware.ino)
- [Compatibilité Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)

Les encodeurs de ce projet sont des implémentations indépendantes des formats de trames. Aucun micrologiciel constructeur n’est inclus. Blockly est distribué sous [Apache 2.0](vendor/blockly/LICENSE). Voir [THIRD_PARTY.md](THIRD_PARTY.md).

## mBot classique avec clé USB 2,4 GHz
Pilote WebHID expérimental pour la clé VID 0416 / PID FFFF ; aucun essai physique effectué. Utiliser Chrome sur ordinateur avec WebHID autorisé. Safari et iPad ne permettent pas cette connexion directe. Aucun logiciel mBlock ou mLink ne tourne pendant l’utilisation, mais le robot doit déjà avoir un micrologiciel compatible avec les commandes mCore.
1. Installer le module radio dans le mBot et allumer le robot.
2. Si nécessaire, presser le bouton du module jusqu’au clignotement rapide, puis brancher sa clé au PC ; attendre que le voyant soit fixe. Associer une équipe à la fois.
3. Dans mBot, choisir Mon robot puis « mBot classique — clé USB 2,4 GHz ».
4. Confirmer le modèle et sélectionner la clé dans la fenêtre de connexion.
5. Une réponse de version du robot est nécessaire avant d’autoriser Jouer. Essayer d’abord une lumière, puis un mouvement de 1 seconde à 20 %.
Une connexion USB ne garantit pas la liaison radio. Si le robot ne répond pas, vérifier l’association, les piles et le micrologiciel. La connexion ne téléverse ni ne remplace le micrologiciel. Si un moteur continue après une perte radio, éteindre le robot.

Format indépendant : rapport HID 0 ; premier octet = longueur utile, puis trame série FF55, remplissage à la taille du descripteur USB. Sources consultées : https://github.com/xeecos/python-for-mbot/blob/master/lib/mBot.py et https://qiniu.makeblock.com/makeblock-download/mblock/docs/getting-started-with-mblock.pdf . Aucun code tiers copié.
