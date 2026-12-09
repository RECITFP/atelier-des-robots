# Validation — 9 décembre 2026

## Réalisé
- 18 tests Node passent : compilation/JSON Blockly des trois familles, simulation EV3, mBot, WeDo, arrêt, validation, trames fragmentées, corrélation des réponses, limites des commandes réelles et deux scénarios d’annulation asynchrone.
- Vérification syntaxique des JavaScript applicatifs.
- Essai dans le navigateur intégré : exécution terminée des trois exemples, mouvements et puissances visibles, bloc actif surligné, mode Mon robot EV3 visible, Jouer bloqué sans connexion, mBot2/CyberPi explicitement non pris en charge.
- Aucun message console de niveau erreur lors du parcours observé.
- Ressources locales et licence Blockly incluses ; pas de scripts chargés depuis un CDN.

## Non réalisé
- Aucun robot physique disponible : ni rotation mécanique, ni lecture de capteur réelle, ni perte radio physique vérifiée.
- Pas d’essai sur Windows ou Chromebook physique. Le navigateur intégré ne remplace pas ces plateformes.
- Pas de validation d’installation sur des appareils scolaires administrés.
- Pas de test de charge de classe, ni garantie d’arrêt matériel pour mBot/WeDo.

Les tests de protocole utilisent des réponses simulées. Une validation sur un EV3 Windows + Chrome est indispensable avant une séance avec élèves.

## Pilote radio 2,4 GHz — 9 décembre 2026
22 tests Node passent : 18 existants et 4 tests HID (handshake de version, descripteur refusé, absence de réponse, fragmentation/remplissage). Vérification syntaxique app.js et bluetooth.js réussie. WebHID ciblé sur ordinateur ; pas de support iPad. Aucun robot, clé USB ou navigateur matériel testé. Association, stabilité radio et comportement des moteurs restent à valider physiquement.

## Version 0.3.0 — connexion guidée et défis
- Neuf exemples Blockly chargés et validés avec le compilateur et RobotEngine.
- Guides en trois étapes pour WeDo, EV3 et mBot classique; variantes BLE/clé 2,4 GHz et modèles non pris en charge distingués.
- Interface inspectée dans le navigateur. 22 tests automatiques passent.
- Aucun essai de connexion sur matériel physique effectué.

## Version 0.4.0 — scène interactive
Robot dessiné par famille, piste noire, zone rouge, deux obstacles positionnables au toucher ou avec boutons. Distance, contact et capteurs de surface issus de la scène; sélection manuelle conservée. WeDo reste un montage fixe avec moteur animé. Simulation illustrative, non calibrée sur du matériel. 25 tests passent, dont distance, collision, piste/couleur et mode manuel.

## Version 0.5.0 — Mes projets
Cartes par robot/modèle, création, duplication, renommage, suppression confirmée, projet actif persistant. Sauvegarde historique conservée; import dans un nouveau projet, nom inclus dans l’export. Parcours navigateur vérifié avec rechargement. 27 tests passent, dont isolation des projets et rejet des données illisibles sans écrasement.

## Version 0.6.0 — débutant et consignes lues
Sept blocs essentiels par famille, pictogrammes dans les catégories, bascule persistante vers tous les blocs. Comparaison des programmes avant/après bascule : inchangés pour les trois robots. Lecture des consignes via synthèse vocale française à débit 0,85; bouton arrêt et annulation avant exécution. Appel vocal vérifié avec doublure navigateur, écoute réelle et voix disponibles sur les iPad à valider. 27 tests passent.

## Version 0.6.1 — voix Piper
Neuf consignes pré-synthétisées avec Piper 1.9.0 / fr_FR-siwis-medium. WAV PCM 22 050 Hz inclus dans le cache hors ligne. Crédits dans audio/CREDITS.txt. Lecture et arrêt vérifiés dans Chromium (temps de lecture progressant, aucune voix système pour les consignes); qualité perçue et lecture sur iPad physique non vérifiées. Les blocs Dire libres conservent la synthèse système.
