// Redaktioneller Abgleich – keine automatische Löschung anhand eines ähnlichen Worts.
// node tests/questions-overlap.js [--json] [--limit=50]
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const ctx = vm.createContext({}); ctx.window = ctx;
for (const [, file] of html.matchAll(/<script src="(data\/[^"?]+\.js)(?:\?[^"]*)?"/g)) {
  if (/^data\/(fragen\/|(?:fragewand|muenz|quiz|hl|duell|wer|kurios|auktion)-data)/.test(file))
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), ctx, { filename: file });
}

const facts = [];
function add(game, id, question, answer, aliases = []) {
  if (question && answer != null) facts.push({ game, id, question: String(question), answer: String(answer), aliases: Array.isArray(aliases) ? aliases : [] });
}
const join = (...p) => p.filter(Boolean).join(" — ");
ctx.SCHLAU10_CARDS.forEach((c, i) => c.items.forEach(([q, a, alt], j) => add("Siegesserie", i+"/"+j, join(c.q, q), a, alt)));
ctx.SCHLAU10_WAND.forEach(c => Object.entries(c.q).forEach(([pt, rows]) => rows.forEach((q, i) => {
  if (!q.overlap) add("Fragewand", c.key+"/"+pt+"/"+i, q.t, q.a, q.alt);
})));
ctx.SCHLAU10_MUENZ.forEach((q, i) => add("Wer wagt, gewinnt", i, q.t, q.a, q.alt));
ctx.SCHLAU10_MUENZ_MASTER.forEach(([q, a, unit], i) => add("Masterfrage", i, join(q, unit), a));
ctx.SCHLAU10_QUIZ.schaetzen.forEach(([q, a, unit, st, flag], i) => { if (flag !== "overlap") add("Schätzen", i, join(q, unit), a); });
ctx.SCHLAU10_QUIZ.hinweis.forEach((q, i) => { if (!q.overlap) q.h.forEach((h, j) => add("Hinweis für Hinweis", i+"/"+j, h, q.a, q.alt)); });
Object.entries(ctx.SCHLAU10_HL).forEach(([key, c]) => c.items.forEach(([q, a], i) => add("Höher oder tiefer", key+"/"+i, join(c.name, c.q, q), a)));
ctx.SCHLAU10_DUELL.forEach((c, i) => c.items.forEach(([a, alt], j) => add("Listen-Duell", i+"/"+j, join(c.q, c.note), a, alt)));
ctx.SCHLAU10_WER.forEach((p, i) => {
  [p.beruf, p.land, ...p.f || [], ...p.a || [], p.fam].forEach((q, j) => add("Wer bin ich?", i+"/"+j, q, p.n, p.alt));
  add("Wer bin ich?", i+"/geb", join(p.n, "Geburtsjahr"), p.geb);
  add("Wer bin ich?", i+"/tot", join(p.n, "Todesjahr"), p.tot);
});
ctx.SCHLAU10_KURIOS.forEach((c, i) => { if (!c.overlap) add("Kaum zu glauben", i, c.s[0], c.e); });
ctx.SCHLAU10_AUKTION.forEach((c, i) => add("Unterm Hammer", i, c.n, c.p));

const norm = s => String(s).toLowerCase().replace(/ß/g, "ss").normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
const stop = new Set("wie was wer welche welcher welches welchen welchem in im am auf aus die der das den dem des ein eine einer eines und oder mit von fur ist sind war waren wird wurde gibt man es sich heisst heissen nennt steht hat haben viele viel ungefahr etwa rund circa gemeint jahr jahren".split(" "));
const words = s => [...new Set(norm(s).split(" ").filter(t => t.length >= 3 && !stop.has(t)).map(t => t.length > 5 ? t.replace(/(?:ern|en|er|es|e|s)$/, "") : t))];
const df = new Map(), index = new Map(), matches = [];
function pair(a, b, common, score, reason) {
  if (a.game === b.game) return;
  matches.push({ score: Math.round(score * 10) / 10, reason, common, a: printable(a), b: printable(b) });
}
function printable({ game, id, question, answer }) { return { game, id, question, answer }; }
for (const f of facts) {
  f.tokens = words(f.question);
  for (const t of f.tokens) df.set(t, (df.get(t) || 0) + 1);
}
const exact = new Map(), seenPairs = new Set();
for (const [i, f] of facts.entries()) {
  const key = norm(f.question);
  if (f.tokens.length >= 2) {
    for (const j of exact.get(key) || []) {
      const o = facts[j];
      if (f.game !== o.game) {
        const same = [f.answer, ...f.aliases].map(norm).some(x => [o.answer, ...o.aliases].map(norm).includes(x));
        pair(o, f, f.tokens, 100, same ? "gleicher Fragetext und Antwort" : "gleicher Fragetext – Antwort prüfen");
        seenPairs.add(j+":"+i);
      }
    }
    if (!exact.has(key)) exact.set(key, []);
    exact.get(key).push(i);
  }
  // Ein gemeinsamer Antwortwert allein ist kein Duplikat (z.B. „Italien“ oder „12“).
  const keys = [...new Set([f.answer, ...f.aliases].map(norm).filter(x => x && !["true", "false"].includes(x)))];
  const candidates = new Set(keys.flatMap(k => index.get(k) || []));
  for (const j of candidates) {
    const o = facts[j];
    if (o.game === f.game || seenPairs.has(j+":"+i)) continue;
    const common = f.tokens.filter(t => o.tokens.includes(t));
    const score = common.reduce((sum, t) => sum + Math.log(1 + facts.length / df.get(t)), 0);
    if (common.length >= 1 && score >= 6) pair(o, f, common, score, "gleiche Antwort, ähnliche Begriffe");
  }
  for (const k of keys) {
    if (!index.has(k)) index.set(k, []);
    index.get(k).push(i);
  }
}
matches.sort((a, b) => b.score - a.score);
const counts = Object.fromEntries([...new Set(facts.map(f => f.game))].map(g => [g, facts.filter(f => f.game === g).length]));
const limit = Math.max(0, Number(process.argv.find(a => a.startsWith("--limit="))?.split("=")[1] ?? 50));

// Optionaler Faktenabgleich für „Kaum zu glauben“: eine wahre Aussage kann
// dieselbe Information wie eine Frage + Antwort eines anderen Spiels enthalten,
// ohne dass die Antworttexte übereinstimmen. Treffer sind Prüfkandidaten.
function kuriosMatches() {
  const others = facts.filter(f => f.game !== "Kaum zu glauben").map(f => ({...f, terms: words(join(f.question, f.answer))}));
  const ks = facts.filter(f => f.game === "Kaum zu glauben").map(f => ({...f, terms: words(f.question)}));
  const freq = new Map(), index = new Map(), hits=[];
  for (const [i,f] of others.entries()) for (const w of f.terms) {
    freq.set(w,(freq.get(w)||0)+1);
    if(!index.has(w)) index.set(w,[]);
    index.get(w).push(i);
  }
  for(const f of ks){
    const candidates = new Set(f.terms.flatMap(w => index.get(w)||[]));
    for(const i of candidates){
      const o=others[i], common=f.terms.filter(w=>o.terms.includes(w));
      if(common.length<2 || !common.some(w=>(freq.get(w)||0)<=100)) continue;
      const score=common.reduce((sum,w)=>sum+Math.log(1+others.length/(freq.get(w)||1)),0);
      if(score>=14) hits.push({score:Math.round(score*10)/10,common,a:printable(f),b:printable(o)});
    }
  }
  return hits.sort((a,b)=>b.score-a.score);
}
if (process.argv.includes("--kurios")) {
  const candidates = kuriosMatches();
  if (process.argv.includes("--json")) console.log(JSON.stringify({total:candidates.length,candidates}, null, 2));
  else {
    console.log(candidates.length+" mögliche Kaum-zu-glauben-Überschneidungen");
    for(const m of candidates.slice(0,limit)) console.log(m.score+" "+m.a.id+" "+m.a.question+" | "+m.b.game+" "+m.b.id+" "+m.b.question+" → "+m.b.answer);
  }
} else if (process.argv.includes("--json")) console.log(JSON.stringify({ counts, total: matches.length, candidates: matches }, null, 2));
else {
  console.table(counts);
  console.log(matches.length + " Prüfkandidaten (keine bestätigten Dubletten).");
  for (const m of matches.slice(0, limit)) {
    console.log("\n[" + m.score + "] " + m.reason);
    for (const f of [m.a, m.b]) console.log("  " + f.game + " [" + f.id + "]: " + f.question + " → " + f.answer);
  }
}
