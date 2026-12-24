"use strict";
(function (root) {
  const DEFAULTS = {
    enabled: true,
    mode: "auto",
    lang: "fr",
    scale: 1,
    opacity: 0.94,
    position: "cursor",
    style: "fiche",
    delay: 100,
    zoneTavern: true,
    zoneBoard: true,
    zoneHand: true,
    maxShown: 3,
    showText: true,
    showGolden: true,
    showThumb: true,
    showMeta: true,
  };

  const WITH_STANDARD = false;

  const FIELDS = [
    { key: "enabled", kind: "toggle", fr: "Extension active", en: "Extension enabled" },
    ...(WITH_STANDARD ? [{ key: "mode", kind: "select", fr: "Mode de jeu", en: "Game mode", options: [
      ["auto", { fr: "Auto (titre de la vidéo)", en: "Auto (video title)" }],
      ["bg", { fr: "Battlegrounds", en: "Battlegrounds" }],
      ["standard", { fr: "Standard (expérimental)", en: "Standard (experimental)" }]] }] : []),
    { key: "lang", kind: "select", fr: "Langue", en: "Language", options: [["fr", "Français"], ["en", "English"]] },
    { key: "scale", kind: "range", min: 0.6, max: 1.8, step: 0.05, fr: "Taille de la fiche", en: "Card size", fmt: (v) => `${Math.round(v * 100)} %` },
    { key: "opacity", kind: "range", min: 0.5, max: 1, step: 0.02, fr: "Opacité du fond", en: "Background opacity", fmt: (v) => `${Math.round(v * 100)} %` },
    { key: "style", kind: "select", fr: "Présentation", en: "Display", options: [
      ["fiche", { fr: "Petite fiche", en: "Compact sheet" }],
      ["carte", { fr: "Carte complète", en: "Full card" }]] },
    { key: "position", kind: "select", fr: "Position", en: "Position", options: [
      ["cursor", { fr: "À côté du curseur", en: "Next to cursor" }],
      ["top-left", { fr: "Coin haut gauche du lecteur", en: "Player top left" }],
      ["top-right", { fr: "Coin haut droit du lecteur", en: "Player top right" }],
      ["bottom-left", { fr: "Coin bas gauche du lecteur", en: "Player bottom left" }]] },
    { key: "delay", kind: "range", min: 40, max: 500, step: 10, fr: "Délai d'arrêt de la souris", en: "Mouse stop delay", fmt: (v) => `${v} ms` },
    { key: "zoneTavern", kind: "toggle", fr: WITH_STANDARD ? "Taverne (BG) / plateau adverse" : "Taverne", en: WITH_STANDARD ? "Tavern (BG) / opponent board" : "Tavern", group: { fr: "Zones", en: "Zones" } },
    { key: "zoneBoard", kind: "toggle", fr: "Plateau", en: "Board" },
    { key: "zoneHand", kind: "toggle", fr: "Main", en: "Hand" },
    { key: "maxShown", kind: "range", min: 1, max: 3, step: 1, fr: "Fiches au plus en cas de doute", en: "Max cards when unsure", fmt: (v) => String(v), group: { fr: "Contenu", en: "Content" } },
    { key: "showText", kind: "toggle", fr: "Texte de la carte", en: "Card text" },
    { key: "showGolden", kind: "toggle", fr: "Version dorée", en: "Golden version" },
    { key: "showThumb", kind: "toggle", fr: "Portrait", en: "Portrait" },
    { key: "showMeta", kind: "toggle", fr: "Niveau et type", en: "Tier and type" },
  ];

  const UI = {
    fr: {
      title: "Tavern Lens · réglages", reset: "Valeurs par défaut", close: "Fermer (Échap)",
      tier: "Niveau", token: "Jeton", minion: "Serviteur", spell: "Sort", cost: "coût",
      offpool: "hors pool", golden: "Dorée", abstain: "abstention", duos: "Duos",
      weapon: "Arme", location: "Lieu", hero: "Héros", mana: "mana",
      rarity: { COMMON: "commune", RARE: "rare", EPIC: "épique", LEGENDARY: "légendaire", FREE: "de base" },
      modeOn: (m) => `Mode ${m === "standard" ? "Standard" : "Battlegrounds"}`,
      keys: "Raccourcis",
      support: "Tavern Lens est gratuit. Si l'extension vous plaît, vous pouvez soutenir le projet :",
      credit: "Cartes © Blizzard Entertainment. Images : API officielle de Blizzard ; noms, textes et reconnaissance : HearthstoneJSON. Extension non affiliée à Blizzard Entertainment.",
      renderDate: (d, old) => `Images des cartes récupérées le ${d}${old ? " : plus de 30 jours, à rafraîchir (conditions de Blizzard)" : ""}.`,
      keyList: [["Alt+Maj+O", "réglages"], ["Alt+Maj+H", "activer / couper"], ["Alt+Maj+F", "signaler une erreur"],
        ["Alt+Maj+D", "mesures"], ["Alt+Maj+C", "calibrer la chaîne"], ["Alt+Maj+R", "effacer le calibrage"]],
      on: "Tavern Lens activé", off: "Tavern Lens coupé (Alt+Maj+H pour réactiver)",
      saved: "Réglages enregistrés", privacy: "Tout reste sur cet ordinateur : rien n'est envoyé.",
    },
    en: {
      title: "Tavern Lens · settings", reset: "Defaults", close: "Close (Esc)",
      tier: "Tier", token: "Token", minion: "Minion", spell: "Spell", cost: "cost",
      offpool: "not in pool", golden: "Golden", abstain: "no match", duos: "Duos",
      weapon: "Weapon", location: "Location", hero: "Hero", mana: "mana",
      rarity: { COMMON: "common", RARE: "rare", EPIC: "epic", LEGENDARY: "legendary", FREE: "basic" },
      modeOn: (m) => `${m === "standard" ? "Standard" : "Battlegrounds"} mode`,
      keys: "Shortcuts",
      support: "Tavern Lens is free. If you enjoy it, you can support the project:",
      credit: "Cards © Blizzard Entertainment. Images: Blizzard's official API; names, texts and recognition: HearthstoneJSON. Not affiliated with Blizzard Entertainment.",
      renderDate: (d, old) => `Card images fetched on ${d}${old ? ": older than 30 days, refresh needed (Blizzard terms)" : ""}.`,
      keyList: [["Alt+Shift+O", "settings"], ["Alt+Shift+H", "on / off"], ["Alt+Shift+F", "report an error"],
        ["Alt+Shift+D", "measurements"], ["Alt+Shift+C", "calibrate channel"], ["Alt+Shift+R", "clear calibration"]],
      on: "Tavern Lens on", off: "Tavern Lens off (Alt+Shift+H to turn back on)",
      saved: "Settings saved", privacy: "Everything stays on this computer: nothing is sent.",
    },
  };

  function sanitize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== "object") return out;
    for (const f of FIELDS) {
      const v = raw[f.key];
      if (v === undefined) continue;
      if (f.kind === "toggle") out[f.key] = !!v;
      else if (f.kind === "range") { const n = Number(v); if (Number.isFinite(n)) out[f.key] = Math.min(f.max, Math.max(f.min, n)); }
      else if (f.kind === "select" && f.options.some(([o]) => o === v)) out[f.key] = v;
    }
    return out;
  }

  const label = (x, lang) => (typeof x === "string" ? x : x[lang] || x.fr);

  function buildForm(doc, host, settings, onChange) {
    const lang = settings.lang;
    host.replaceChildren();
    for (const f of FIELDS) {
      if (f.group) { const g = doc.createElement("div"); g.className = "grp"; g.textContent = label(f.group, lang); host.append(g); }
      const row = doc.createElement("label");
      row.className = "row";
      const name = doc.createElement("span");
      name.textContent = f[lang] || f.fr;
      row.append(name);
      let input;
      if (f.kind === "toggle") {
        input = doc.createElement("input");
        input.type = "checkbox";
        input.checked = !!settings[f.key];
        input.addEventListener("change", () => onChange(f.key, input.checked));
      } else if (f.kind === "range") {
        const wrap = doc.createElement("span");
        wrap.className = "rg";
        input = doc.createElement("input");
        input.type = "range";
        input.min = f.min; input.max = f.max; input.step = f.step;
        input.value = settings[f.key];
        const out = doc.createElement("output");
        out.textContent = f.fmt(settings[f.key]);
        input.addEventListener("input", () => { out.textContent = f.fmt(Number(input.value)); onChange(f.key, Number(input.value)); });
        wrap.append(input, out);
        row.append(wrap);
        input.dataset.key = f.key;
        host.append(row);
        continue;
      } else {
        input = doc.createElement("select");
        for (const [v, l] of f.options) {
          const o = doc.createElement("option");
          o.value = v;
          o.textContent = label(l, lang);
          if (v === settings[f.key]) o.selected = true;
          input.append(o);
        }
        input.addEventListener("change", () => onChange(f.key, input.value));
      }
      input.dataset.key = f.key;
      row.append(input);
      host.append(row);
    }
  }

  async function load(storage) {
    try { return sanitize((await storage.get("settings")).settings); } catch (e) { return { ...DEFAULTS }; }
  }

  const api = { DEFAULTS, FIELDS, UI, sanitize, buildForm, load, WITH_STANDARD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TavernLensSettings = api;
})(typeof self !== "undefined" ? self : this);
