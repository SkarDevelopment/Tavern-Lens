"use strict";
importScripts("recog.js", "hand.js");

let rec = null, hand = null;
onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    rec = new TavernLensRecog.Recognizer(m.meta, new Array(m.count), new Float32Array(m.desc));
    hand = new TavernLensHand.Hand(rec, new Uint8Array(m.raw));
    postMessage({ id: m.id, ok: true });
  } else if (m.type === "max") {
    const best = rec.maxScores(m.V);
    postMessage({ id: m.id, best }, [best.buffer]);
  } else if (m.type === "maxHand") {
    const best = hand.maxScores(m.jobs);
    postMessage({ id: m.id, best }, [best.buffer]);
  }
};
