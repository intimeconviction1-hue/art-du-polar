// Ambiance fabriquée dans le navigateur : pluie, rumeur de ville, néon, tonnerre. Aucun fichier à charger.
let ctx, sortie;
function bruit(duree) {
  const b = ctx.createBuffer(2, ctx.sampleRate * duree, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function chaine(src, type, f, q, gain) {
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain; src.connect(fl).connect(g).connect(sortie); return { fl, g };
}
function demarrer() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); sortie = ctx.createGain(); sortie.gain.value = 0; sortie.connect(ctx.destination);
  for (const [t, f, q, g] of [['highpass', 1800, 0.3, 0.05], ['bandpass', 620, 0.5, 0.1], ['lowpass', 140, 0.4, 0.34]]) { const s = bruit(4); s.loop = true; chaine(s, t, f, q, g); s.start(); }
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 100; chaine(o, 'bandpass', 1200, 7, 0.012); o.start();
  for (const f of [55, 82.4]) { const b = ctx.createOscillator(); b.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.028; b.connect(g).connect(sortie); b.start(); }
}
export function basculer() {
  if (!ctx) demarrer(); ctx.resume();
  const on = sortie.gain.value < 0.1; sortie.gain.cancelScheduledValues(ctx.currentTime); sortie.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.35); return on;
}
export function tonnerre() {
  if (!ctx || sortie.gain.value < 0.1) return;
  const s = bruit(4), { fl, g } = chaine(s, 'lowpass', 420, 0.5, 0), t = ctx.currentTime;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.5, t + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t + 3.6); fl.frequency.exponentialRampToValueAtTime(60, t + 3); s.start();
}
