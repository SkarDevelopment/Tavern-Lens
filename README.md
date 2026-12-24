# Tavern Lens

**Hover a card in a Hearthstone Battlegrounds YouTube video, see the card.**

Tavern Lens is a free Firefox extension. While you watch a Battlegrounds video on YouTube, stop your mouse on a minion or spell in the tavern, on the board or in the hand: the card appears next to it, with its tier, stats, full text and golden version.

It works on any channel and any video. Nothing needs to be installed by the streamer, and no image ever leaves your computer.

*[Français plus bas](#français)*

## Features

- **Tavern, board and hand.** Recognises the cards in the shop, on the warband and in the hand, even in large fanned-out hands.
- **Real card art.** Shows the official card image, or a compact sheet if you prefer.
- **Golden version.** Golden stats and text shown under the card.
- **Normal or Timewarped.** In the tavern, the extension tells them apart using the displayed stats.
- **Careful by design.** When it is not sure, it shows nothing rather than a wrong card.
- **English and French.**
- **Private.** No account, no server, no tracking. See the [privacy policy](PRIVACY.md).

## Install

Install Tavern Lens from Firefox Add-ons: [addons.mozilla.org/firefox/addon/tavern-lens](https://addons.mozilla.org/firefox/addon/tavern-lens/). Firefox 140 or later, desktop only.

This repository holds the extension's code. Card data and images belong to Blizzard and are not stored here, and the tools that generate them are not published.

## How to use

Open a Battlegrounds video on YouTube and stop the mouse on a card. That's it.

| Shortcut | Action |
|---|---|
| **Alt+Shift+O** | Open the settings panel inside the player (also from the extension icon) |
| **Alt+Shift+H** | Turn the extension off or on |
| **Alt+Shift+F** | Report a misrecognised card: saves the image and details to your Downloads, nothing is sent |
| **Alt+Shift+C** | Manual calibration, for a channel whose game view is placed or sized differently: click a tavern card, then a board card |
| **Alt+Shift+R** | Erase the current channel's calibration |
| **Alt+Shift+D** | Show recognition measurements (score, margin, timing) |

**Settings:** game mode, language, card size, opacity, position, display style (full card or compact sheet), hover delay, active zones (tavern, board, hand), number of cards shown when unsure, and what the sheet contains.

**Tips**

- Watch in 1080p or 720p, in normal, theatre or full-screen mode.
- Recognition is made for the usual Battlegrounds layout. Heavy zooms or editing effects may leave some cards without a sheet.
- If a card is wrong or missing, press Alt+Shift+F and attach the saved files to an [issue](../../issues).

## Privacy

Tavern Lens reads the video pixels around your cursor, only on youtube.com, and analyses them in your browser's memory. It makes no network requests and collects no data. Full details in the [privacy policy](PRIVACY.md).

## Support

Tavern Lens is free and will stay free. If you enjoy it, you can support the project on [Ko-fi](https://ko-fi.com/skardev).

## Credits

Card names, texts and images belong to Blizzard Entertainment. Card images come from Blizzard's official API; names, texts and recognition data come from [HearthstoneJSON](https://hearthstonejson.com). Tavern Lens is a fan project, not affiliated with or endorsed by Blizzard Entertainment. Hearthstone is a trademark of Blizzard Entertainment, Inc.

Made by SkarDev · [skardevcontact@gmail.com](mailto:skardevcontact@gmail.com)

---

## Français

**Survolez une carte dans une vidéo YouTube de Hearthstone Battlegrounds, voyez la carte.**

Tavern Lens est une extension gratuite pour Firefox. Pendant une vidéo Battlegrounds sur YouTube, arrêtez la souris sur un serviteur ou un sort de la taverne, du plateau ou de la main : la carte s'affiche à côté, avec son niveau, ses stats, son texte complet et sa version dorée.

Elle marche sur n'importe quelle chaîne et n'importe quelle vidéo. Le streamer n'a rien à installer, et aucune image ne quitte votre ordinateur.

### Fonctionnalités

- **Taverne, plateau et main**, y compris les grandes mains en éventail.
- **La vraie carte**, ou une fiche compacte si vous préférez.
- **Version dorée** : stats et texte dorés affichés sous la carte.
- **Normale ou chronodistordue** : en taverne, l'extension les distingue grâce aux stats affichées.
- **Prudente** : dans le doute, elle n'affiche rien plutôt qu'une mauvaise carte.
- **Français et anglais.**
- **Respect de la vie privée** : pas de compte, pas de serveur, pas de suivi. Voir la [politique de confidentialité](PRIVACY.md).

### Installation

Installez Tavern Lens depuis le site des modules Firefox : [addons.mozilla.org/firefox/addon/tavern-lens](https://addons.mozilla.org/firefox/addon/tavern-lens/). Firefox 140 ou plus récent, sur ordinateur.

Ce dépôt contient le code de l'extension. Les données et images des cartes appartiennent à Blizzard et n'y sont pas, et les outils qui les génèrent ne sont pas publiés.

### Utilisation

Ouvrez une vidéo Battlegrounds sur YouTube et arrêtez la souris sur une carte. C'est tout.

| Raccourci | Action |
|---|---|
| **Alt+Maj+O** | Ouvrir les réglages dans le lecteur (aussi par l'icône de l'extension) |
| **Alt+Maj+H** | Couper ou réactiver l'extension |
| **Alt+Maj+F** | Signaler une carte mal reconnue : enregistre l'image et les détails dans vos téléchargements, rien n'est envoyé |
| **Alt+Maj+C** | Calibrage manuel, pour une chaîne dont la vue du jeu est placée ou dimensionnée autrement : cliquez une carte de la taverne, puis une du plateau |
| **Alt+Maj+R** | Effacer le calibrage de la chaîne en cours |
| **Alt+Maj+D** | Afficher les mesures de reconnaissance (score, marge, temps) |

**Réglages :** mode de jeu, langue, taille, opacité, position, présentation (carte complète ou fiche compacte), délai de survol, zones actives (taverne, plateau, main), nombre de cartes affichées en cas de doute, et contenu de la fiche.

**Conseils**

- Regardez en 1080p ou 720p, en mode normal, cinéma ou plein écran.
- La reconnaissance est faite pour la disposition habituelle de Battlegrounds. Les gros zooms ou effets de montage peuvent laisser certaines cartes sans fiche.
- Si une carte est fausse ou manquante, appuyez sur Alt+Maj+F et joignez les fichiers enregistrés à un [signalement](../../issues).

### Confidentialité

Tavern Lens lit les pixels de la vidéo autour du curseur, seulement sur youtube.com, et les analyse dans la mémoire de votre navigateur. Elle ne fait aucune requête réseau et ne collecte aucune donnée. Tous les détails dans la [politique de confidentialité](PRIVACY.md).

### Soutenir

Tavern Lens est gratuit et le restera. Si l'extension vous plaît, vous pouvez soutenir le projet sur [Ko-fi](https://ko-fi.com/skardev).

### Crédits

Les noms, textes et images des cartes appartiennent à Blizzard Entertainment. Les images proviennent de l'API officielle de Blizzard ; les noms, textes et données de reconnaissance de [HearthstoneJSON](https://hearthstonejson.com). Tavern Lens est un projet de fan, ni affilié à Blizzard Entertainment ni approuvé par Blizzard. Hearthstone est une marque de Blizzard Entertainment, Inc.

Réalisé par SkarDev · [skardevcontact@gmail.com](mailto:skardevcontact@gmail.com)
