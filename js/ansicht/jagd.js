// Ansicht: Auf der Jagd. G = gemeinsamer Kontext aus game.js, veränderliche Werte als G.<name>.
(window.S10Views = window.S10Views || []).push((G) => {
  const {
    PLAYER_COLORS, app, confetti, esc, headBrandHtml, invite, leave, send, sfx, statusBarHtml, toast, topActionsHtml
  } = G;
  const J = window.S10Jagd;
  const { N, ANIMALS } = J;
  let T = J.terrain("hochalm"); // Gelände des gespielten Jagdgebiets (wird beim Zeichnen gesetzt)
  const AN = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));
  const DEIN = { fuchs: "deinen", hirsch: "dein", gams: "dein", murmel: "deine" };
  const HINT = { fuchs: "1 Feld · überall · hinterlässt Spuren", hirsch: "2 Felder · Wald", gams: "3 Felder · Fels", murmel: "4 Felder · Wiese" };

  // ---------- Zeichnungen ----------
  const ICON = {
    fuchs: `<svg viewBox="0 0 40 40"><path d="M7 6 L15 15 L25 15 L33 6 L31 22 L20 34 L9 22Z" fill="#e8742a" stroke="#8a3d10" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M11 22 L20 34 L29 22 L20 26Z" fill="#fff4e6"/><path d="M10 10 L14 15 L11 16Z M30 10 L26 15 L29 16Z" fill="#3a1c0a"/>
      <circle cx="15.5" cy="20" r="1.5" fill="#1a0d05"/><circle cx="24.5" cy="20" r="1.5" fill="#1a0d05"/><circle cx="20" cy="31.5" r="1.6" fill="#1a0d05"/></svg>`,
    hirsch: `<svg viewBox="0 0 40 40"><path d="M14 13 C10 9 8 5 9 2 M10 7 L6 6 M11 10 L7 11 M26 13 C30 9 32 5 31 2 M30 7 L34 6 M29 10 L33 11" stroke="#6b4423" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M13 14 L27 14 L26 26 L22 36 L18 36 L14 26Z" fill="#a8693a" stroke="#5e3a1d" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M13 14 L8 12 L12 18Z M27 14 L32 12 L28 18Z" fill="#a8693a" stroke="#5e3a1d" stroke-width="1"/>
      <circle cx="17" cy="20" r="1.4" fill="#1a0d05"/><circle cx="23" cy="20" r="1.4" fill="#1a0d05"/><ellipse cx="20" cy="34" rx="2.4" ry="1.6" fill="#2a160a"/></svg>`,
    gams: `<svg viewBox="0 0 40 40"><path d="M15 12 C14 6 15 3 18 3 C17 6 17 9 18 12 M25 12 C26 6 25 3 22 3 C23 6 23 9 22 12" stroke="#1d140c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M13 12 L27 12 L26 25 L22 36 L18 36 L14 25Z" fill="#5a3b24" stroke="#2a1a0e" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M16 12 L18 33 L20 30 L22 33 L24 12 L20 14Z" fill="#f2e9dc"/><path d="M15 15 L18 26 M25 15 L22 26" stroke="#2a1a0e" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="20" cy="34.5" rx="2.2" ry="1.4" fill="#1d140c"/></svg>`,
    murmel: `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="26" rx="11" ry="11" fill="#b98a55" stroke="#6b4a26" stroke-width="1.2"/>
      <circle cx="20" cy="15" r="8.5" fill="#c99b64" stroke="#6b4a26" stroke-width="1.2"/><circle cx="13.5" cy="9.5" r="2.4" fill="#8a6338"/><circle cx="26.5" cy="9.5" r="2.4" fill="#8a6338"/>
      <ellipse cx="20" cy="18.5" rx="4.5" ry="3.5" fill="#efdcbf"/><circle cx="16.8" cy="13.5" r="1.3" fill="#1a0d05"/><circle cx="23.2" cy="13.5" r="1.3" fill="#1a0d05"/>
      <ellipse cx="20" cy="17" rx="1.6" ry="1.1" fill="#2a160a"/><rect x="18.8" y="19.5" width="2.4" height="2.4" rx=".4" fill="#fff"/><ellipse cx="20" cy="29" rx="6" ry="6" fill="#d8b98c"/></svg>`,
  };
  const TRACK = `<svg viewBox="0 0 40 40"><g fill="#2b1c10" opacity=".85"><path d="M12 9 C9 13 10 19 13 19 C15 19 15 13 12 9Z"/><path d="M19 8 C16 12 17 18 20 18 C22 18 22 12 19 8Z"/>
    <path d="M21 23 C18 27 19 33 22 33 C24 33 24 27 21 23Z"/><path d="M28 22 C25 26 26 32 29 32 C31 32 31 26 28 22Z"/></g></svg>`;
  window.S10JagdArt = { ICON, TRACK }; // auch für die Vorführung im Stubenturnier
  const BRUCH = `<svg class="jbruch" viewBox="0 0 40 40"><path d="M8 32 L30 10" stroke="#2f6b2f" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M14 26 l-6 -2 M18 22 l-6 -3 M22 18 l-5 -4 M17 27 l1 6 M21 23 l2 6 M25 19 l3 5" stroke="#4c9a3c" stroke-width="2" stroke-linecap="round"/></svg>`;
  // Zielfernrohr-Absehen als kleines Symbol (wie beim Zielen auf dem Spielfeld)
  const RET = `<svg class="jret" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="20" cy="20" r="14" stroke-width="2.6"/>
    <path d="M2 20H11.5M28.5 20H38M20 28.5V38" stroke-width="5"/><path d="M11.5 20H17.5M22.5 20H28.5M20 22.5V28.5M20 2V17.5" stroke-width="1.8"/></g><circle cx="20" cy="20" r="2.2" fill="#ffc83d"/></svg>`;
  const variant = (i) => (i * 7 + Math.floor(i / N) * 3) % 3;

  // ---------- Klänge (live erzeugt, im Audio-Kontext der Spielstube; 🔇 schaltet sie mit ab) ----------
  // Schuss mit kurzem Nachhall, ferner Schuss (in deinem Revier), Treffer, Fuchsspur, nichts, Jagdhorn, Hochsitz, neue Runde
  // Bausteine (Ausgang, Nachhall, Rauschen, Töne) aus js/klang.js – gemeinsam mit Almsommer
  const K = window.S10Klang, { nbuf, noise, tone } = K;
  const snd = (fn) => K.play(sfx, fn);
  function horn(ctx, t, freq, dur, peak = 0.22) {
    tone(ctx, t, dur, { type: "sawtooth", f0: freq, a: 0.045, peak, vib: freq * 0.006, rev: 0.35, filter: { type: "lowpass", freq: 500, to: 2600, at: 0.08, q: 0.8 } });
    tone(ctx, t, dur, { type: "triangle", f0: freq / 2, a: 0.05, peak: peak * 0.5 });
  }
  const SND = {
    schuss: (d = 0) => snd((c, t0) => { const t = t0 + d;
      noise(c, t, 0.12, { type: "highpass", freq: 900, peak: 0.6, rev: 0.5 });
      noise(c, t, 0.35, { type: "lowpass", freq: 1800, sweepTo: 200, peak: 0.53, rev: 0.35 });
      tone(c, t, 0.28, { f0: 110, f1: 38, peak: 0.6, rev: 0.25 }); }),
    fern: (d = 0) => snd((c, t0) => { const t = t0 + d;
      noise(c, t, 0.4, { type: "lowpass", freq: 700, sweepTo: 150, a: 0.01, peak: 0.23, rev: 0.5 });
      tone(c, t, 0.35, { f0: 80, f1: 35, a: 0.01, peak: 0.23, rev: 0.3 }); }),
    treffer: (d = 0) => snd((c, t0) => { const t = t0 + d;
      tone(c, t, 0.16, { type: "triangle", f0: 520, f1: 260, peak: 0.45 }); tone(c, t + 0.01, 0.22, { f0: 180, f1: 110, peak: 0.4 });
      noise(c, t, 0.04, { type: "bandpass", freq: 2500, q: 2, peak: 0.3 }); }),
    // Fuchsspur: vier leise, gedämpfte Pfotentritte im Trab
    spur: (d = 0) => snd((c, t0) => { const t = t0 + d;
      [0, 0.13, 0.36, 0.49].forEach((x, k) => { noise(c, t + x, 0.07, { type: "lowpass", freq: 650 + k * 40, a: 0.006, peak: 0.32 }); noise(c, t + x, 0.04, { type: "bandpass", freq: 2400, q: 1, a: 0.004, peak: 0.05 }); }); }),
    // daneben: Vögel flattern auf (nur Flügelschläge, kein Ton) – wird nur ab und zu gespielt
    voegel: (d = 0) => snd((c, t0) => { const t = t0 + d;
      for (let k = 0; k < 9; k++) noise(c, t + 0.15 + k * 0.07, 0.05, { type: "bandpass", freq: 900 + k * 40, q: 1.5, peak: 0.16 * (1 - k / 11) }); }),
    hornKurz: (d = 0) => snd((c, t0) => { const t = t0 + d; horn(c, t, 440, 0.14); horn(c, t + 0.18, 440, 0.14); horn(c, t + 0.36, 587.33, 0.55); }),
    // Hochsitz: das Fernglas – weiches, aufsteigendes Rauschen und ein feiner Klick
    hochsitz: (d = 0) => snd((c, t0) => { const t = t0 + d, dur = 0.5;
      const s = c.createBufferSource(); s.buffer = nbuf(c, dur + 0.1);
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(K.out().master); s.start(t); s.stop(t + dur + 0.1);
      noise(c, t + 0.52, 0.012, { type: "highpass", freq: 3800, a: 0.001, peak: 0.18 }); }),
    // neue Runde: leiser Doppelton – du bist wieder dran
    runde: (d = 0) => snd((c, t0) => { const t = t0 + d; tone(c, t, 0.18, { f0: 660, peak: 0.12 }); tone(c, t + 0.13, 0.3, { f0: 990, peak: 0.1 }); }),
  };
  // ---------- Animationen: wann ein Schuss/Fund zum ersten Mal zu sehen war ----------
  // Zeitbasiert, damit Neuzeichnen (z. B. wenn ein Mitspieler schießt) eine laufende Animation an derselben Stelle fortsetzt.
  // Beim ersten Anzeigen (Seite neu geladen, später dazugekommen) ist alles „alt“ und wird nicht animiert.
  const born = new Map(), scopeHeard = new Set();
  let bornReady = false, seeding = false;
  const reduce = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  function age(key) {
    if (!born.has(key)) born.set(key, seeding || reduce() ? 0 : Date.now());
    const t = born.get(key);
    return t ? Date.now() - t : Infinity;
  }
  const dl = (ms) => `animation-delay:${Math.round(ms)}ms`;
  // was schon erklungen ist (beim ersten Anzeigen nichts nachträglich abspielen)
  let heard = null, shotAt = 0;

  // ---------- lokaler Zustand ----------
  let draft = null;        // Verstecken: { key, hide: {tier: [felder]}, sel }
  let aim = { key: null, t: null, i: null, scope: false, sc: null }; // Zielen in der laufenden Runde
  let sentKey = null;      // Kennung des zuletzt gesendeten Schusses
  let newsSeen = null, confettiKey = null;

  // PC mit Maus: ein Klick schießt (Feld leuchtet beim Überfahren); Touch: erster Tipp visiert an, zweiter schießt
  const fine = () => !!(window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches);
  const nameOf = (v, id) => (v.players.find((p) => p.id === id) || { name: "?" }).name;
  const gen = (name) => (/[sßxz]$/i.test(name) ? name + "’" : name + "s"); // Genitiv für „…s Revier“
  const colorOf = (v, id) => PLAYER_COLORS[Math.max(0, v.players.findIndex((p) => p.id === id)) % PLAYER_COLORS.length];
  const occupiedOf = (hide, except) => new Set(Object.entries(hide).filter(([k]) => k !== except).flatMap(([, c]) => c));
  const complete = (hide, a) => hide[a.id] && hide[a.id].length === a.len && J.connected(hide[a.id]);
  function canAdd(hide, a, i) {
    const cur = hide[a.id] || [], occ = occupiedOf(hide, a.id);
    if (cur.length >= a.len || cur.includes(i)) return false;
    if (a.terr && T[i] !== a.terr) return false;
    if (occ.has(i) || J.nb4(i).some((j) => occ.has(j))) return false;
    return !cur.length || J.nb4(i).some((j) => cur.includes(j));
  }

  // Ein Revier zeichnen. o: { shots, kills, lost (eigenes Revier: erlegtes Wild mit roten Kreuzen), hide (eigenes/aufgedeckt), scout, last, pick, aim, cand, click }
  function boardHtml(v, o) {
    const killAt = {}, killK = {}; (o.kills || []).forEach((k) => k.cells.forEach((i, n) => { killAt[i] = k.a; killK[i] = n; }));
    const rev = o.rev || "", fxOn = !!o.rev; // Animationen nur in den großen, aktuellen Revieren
    const lastAt = {}; (o.last || []).forEach((x) => { (lastAt[x.i] = lastAt[x.i] || []).push(x.by); });
    let cells = "";
    for (let i = 0; i < N * N; i++) {
      const cls = ["jcell", T[i], "v" + variant(i)], sh = o.shots && o.shots[i];
      let inner = "";
      const own = o.hide && J.ownerOf(o.hide, i), seen = o.scout && o.scout.seen && o.scout.seen[i], sres = o.scout && o.scout.res && o.scout.res[i];
      if (killAt[i]) {
        // erlegt: Feld für Feld von links aufgedeckt (nach dem Treffer), kurz grün umrandet
        const e = fxOn ? age(rev + ":k" + i) : Infinity, d = 250 + killK[i] * 110 - e;
        cls.push("down"); if (o.lost) cls.push("lost"); else if (e < 1500) cls.push("fx-glow");
        inner += `<span class="jico ${e < 900 ? "fx-wipe" : ""}" style="${e < 900 ? dl(d) : ""}">${ICON[killAt[i]]}${o.lost ? "" : BRUCH}</span>`;
        // im eigenen Revier ist erlegtes Wild ein Verlust: rote Kreuze bleiben, das Tier wird grau
        if (o.lost) inner += `<span class="jmark hitx">✕</span>`;
      }
      else if (own) { inner += `<span class="jico ${o.reveal ? "rev" : ""}">${ICON[own]}</span>`; if (sh && sh.r === "hit") inner += `<span class="jmark hitx">✕</span>`; }
      else if (sh && sh.r === "hit") {
        // Treffer: Lichtblitz, dann springt der Stern auf
        const e = fxOn ? age(rev + ":s" + i) : Infinity;
        cls.push("hit"); if (e < 600) inner += `<span class="jfx"><span class="fx-flash" style="${dl(-e)}"></span></span>`;
        inner += `<span class="jmark star ${e < 600 ? "fx-pop" : ""}" style="${e < 600 ? dl(120 - e) : ""}">✸</span>`;
      }
      else if (seen) { const e = fxOn ? age(rev + ":o" + i) : Infinity; cls.push("seen"); inner += `<span class="jico ghost ${e < 900 ? "fx-in" : ""}" style="${e < 900 ? dl(250 - e) : ""}">${ICON[seen]}</span><span class="jscope">🔭</span>`; }
      const shotE = fxOn && sh ? age(rev + ":s" + i) : fxOn && sres ? age(rev + ":o" + i) : Infinity;
      if (sh && sh.r === "track" || (!sh && sres === "track")) inner += `<span class="jico track ${shotE < 1100 ? "fx-paws" : ""}" style="--t0:${Math.round(300 - shotE)}ms">${TRACK}</span>`;
      if (sh && sh.r === "miss" || (!sh && sres === "miss") || (sh && sh.r === "track")) {
        // daneben: kleiner Staubring mit Krümeln (nicht beim Hochsitz – dort wird nur geschaut)
        if (sh && shotE < 700) inner += `<span class="jfx"><span class="fx-dust" style="${dl(-shotE)}"></span>${[[-1, -1], [1, -0.6], [-0.8, 0.9], [0.9, 1]].map(([x, y]) => `<span class="fx-crumb" style="--dx:${x * 16}px;--dy:${y * 16}px;${dl(-shotE)}"></span>`).join("")}</span>`;
        if (!(sh && sh.r === "track")) inner += `<span class="jmark jmiss ${shotE < 900 ? "fx-in" : ""}" style="${shotE < 900 ? dl((sh ? 100 : 250) - shotE) : ""}"></span>`;
      }
      if (sh) cls.push("shot"); else if (sres) cls.push("shot", "scouted");
      if (lastAt[i]) { cls.push("last"); inner += `<span class="jlast" style="--pc:${colorOf(v, lastAt[i][0])}"></span>`; }
      if (o.pick === i) { cls.push("picked"); inner += `<span class="jmark aimx">⌖</span>`; }
      if (o.aim && o.aim.i === i) cls.push("aim");
      if (o.scopeArea && o.scopeArea.includes(i)) { // ein gemeinsamer Rahmen um den ganzen Bereich: Kanten nur außen
        cls.push("scopearea");
        const r = Math.floor(i / N), c = i % N, inA = (rr, cc) => rr >= 0 && rr < N && cc >= 0 && cc < N && o.scopeArea.includes(rr * N + cc);
        if (!inA(r - 1, c)) cls.push("sa-t"); if (!inA(r + 1, c)) cls.push("sa-b"); if (!inA(r, c - 1)) cls.push("sa-l"); if (!inA(r, c + 1)) cls.push("sa-r");
      }
      if (o.cand && o.cand(i)) cls.push("cand");
      if (o.click && o.click(i)) cls.push("can");
      cells += `<div class="${cls.join(" ")}" data-ji="${i}">${inner}</div>`;
    }
    // Hochsitz: Fernglas-Blick öffnet sich über dem beobachteten 3×3-Bereich
    let scopeFx = "";
    if (fxOn && o.scout && o.scout.cells) {
      const sk = rev + ":scope:" + o.scout.cells.join(","), e = age(sk);
      // Fernglas-Geräusch zusammen mit dem Fernglas-Blick (einmal, wenn das Ergebnis neu da ist)
      if (e < 400 && !scopeHeard.has(sk)) { scopeHeard.add(sk); SND.hochsitz(); }
      if (e < 800) {
        const area = o.scout.center != null ? J.area3(o.scout.center) : o.scout.cells;
        const rs = area.map((i) => Math.floor(i / N)), cs = area.map((i) => i % N), r0 = Math.min(...rs), c0 = Math.min(...cs);
        const h = Math.max(...rs) - r0 + 1, w = Math.max(...cs) - c0 + 1;
        scopeFx = `<div class="fx-scope" style="left:${(c0 / N) * 100}%;top:${(r0 / N) * 100}%;width:${(w / N) * 100}%;height:${(h / N) * 100}%;${dl(-e)}"></div>`;
      }
    }
    return `<div class="jboard ${o.small ? "small" : ""}">${cells}${scopeFx}</div>`;
  }

  function renderJagd() {
    const v = G.view, st = v.jagd;
    if (!st) return;
    T = J.terrain(st.map);
    if (st.step === "hide") { born.clear(); sentKey = null; }
    seeding = !bornReady; bornReady = true;
    const me = G.myId, seated = st.seats.includes(me), priv = G.wattenPriv && G.wattenPriv.jagd ? G.wattenPriv : null;
    const myHide = priv && priv.hide;
    const others = st.seats.filter((id) => id !== me);
    // Stand: in der ganzen Jagd die getroffenen Tierfelder („7 von 10 getroffen“), sonst Punkte
    const score = (id) => ((st.open ? st.standing : st.pts)[id] || 0);
    const unit = (n) => (st.open ? `von ${J.FIELDS} getroffen` : n === 1 ? "Punkt" : "Punkte");
    const plus = (n) => (st.open ? "" : ` <b>+${n}</b>`);
    // ---- Klänge auslösen (nur Neues seit dem letzten Zeichnen) ----
    {
      const cur = st.cur || [], key = v.code + ":" + st.seats.join(",");
      // Schüsse der laufenden Runde stehen in „cur“; der Schuss, der eine Runde abschließt, steht sofort in „last“
      const lastRound = st.step === "review" || st.step === "final" ? st.round : st.round - 1;
      const keyOf = (r, x) => r + ":" + x.by + ":" + x.i;
      if (!heard || heard.key !== key) heard = { key, shots: new Set([...cur.map((x) => keyOf(st.round, x)), ...st.last.map((x) => keyOf(lastRound, x))]), round: st.round, step: st.step, turn: st.turn };
      else {
        const roundDone = st.round !== heard.round || (st.step === "review" && heard.step !== "review");
        const entries = (roundDone ? st.last.map((x) => [heard.round, x]) : []).concat(cur.map((x) => [st.round, x]));
        let fernNow = false, mineNow = false;
        for (const [r, x] of entries) {
          const k = keyOf(r, x);
          if (heard.shots.has(k)) continue;
          heard.shots.add(k);
          if (x.by === me) { // eigenes Ergebnis kurz nach dem eigenen Knall
            mineNow = true;
            const d = Math.max(0, 0.35 - (Date.now() - shotAt) / 1000);
            const killNow = st.kills.find((kk) => kk.round === r && kk.by.includes(me) && kk.cells.includes(x.i));
            if (x.r === "hit") SND.treffer(d); else if (x.r === "track") SND.spur(d); else if (Math.random() < 0.35) SND.voegel(d); // daneben: meist nur der Knall
            if (killNow) SND.hornKurz(d + 0.45);
          } else if (x.t === me) { SND.fern(); fernNow = true; } // jemand schießt in deinem Revier
        }
        // Der Doppelton kündigt den eigenen Zug an, nach einem fernen Schuss zeitversetzt.
        if (st.step === "play" && st.turn === me && heard.turn !== me) SND.runde(fernNow ? 0.9 : 0.2);
        heard.turn = st.turn;
        // Ende der Jagd: langes Horn, nach dem letzten Treffer/kurzen Horn
        // Ende der Jagd: Sieg- bzw. Niederlage-Ton der Spielstube (statt des langen Horns, das sich damit beißen würde) –
        // nach dem letzten Treffer/kurzen Horn; Zuschauer hören nichts
        if (st.step === "final" && heard.step !== "final" && seated) setTimeout(() => ((st.winners || []).includes(me) ? sfx.win() : sfx.lose()), mineNow || fernNow ? 1500 : 300);
        heard.round = st.round; heard.step = st.step;
      }
    }
    const follow = st.follow && st.follow[me];
    const roundKey = v.code + ":" + st.step + ":" + st.round + ":" + st.turn + ":" + (st.cur || []).filter(x => x.by === me).length;
    // Meldungen der letzten Runde (erlegtes Wild) kurz einblenden
    const lastNews = st.news[st.news.length - 1], nk = lastNews ? lastNews.round + ":" + lastNews.t + ":" + lastNews.a : "";
    if (newsSeen !== null && nk && nk !== newsSeen) st.news.filter((n) => n.round === lastNews.round).forEach((n) => {
      const who = n.by.map((id) => (id === me ? "Du" : nameOf(v, id))).join(" & ");
      toast(`🎯 ${who} ${n.by.length > 1 ? "haben" : n.by[0] === me ? "hast" : "hat"} ${n.t === me ? DEIN[n.a] : esc(gen(nameOf(v, n.t)))} ${AN[n.a].name} erlegt${st.open ? "" : ` (+${n.pts})`}`, n.by.includes(me) ? "ok" : "info");
    });
    newsSeen = nk;
    const chips = st.seats.slice().sort((a, b) => score(b) - score(a)).map((id) => `<span class="geo-score ${(st.step === "hide" ? st.ready.includes(id) : st.picked.includes(id)) ? "done" : ""}" style="--pc:${colorOf(v, id)}">
        <span class="pdot ${(v.players.find((p) => p.id === id) || {}).connected ? "" : "off"}"></span><span class="geo-score-name">${esc(nameOf(v, id))}${id === me ? " <em>(du)</em>" : ""}</span>
        <b>${score(id)}</b>${st.step === "play" ? `<span class="geo-mark">${st.picked.includes(id) ? "✓" : "…"}</span>` : st.step === "hide" ? `<span class="geo-mark">${st.ready.includes(id) ? "✓" : "…"}</span>` : ""}</span>`).join("");
    let main = "", bar = "";

    if (st.step === "hide") {
      if (seated && !st.ready.includes(me)) {
        if (!draft || draft.key !== v.code + ":" + st.seats.join(",") + ":" + st.map) draft = { key: v.code + ":" + st.seats.join(",") + ":" + st.map, hide: {}, sel: "murmel" };
        const a = AN[draft.sel], cur = draft.hide[a.id] || [];
        const all = ANIMALS.every((x) => complete(draft.hide, x));
        // PC: links das Revier in voller Höhe, rechts Tiere, Hinweis, Knöpfe; Handy: Tiere – Revier – Knöpfe untereinander
        main = `<section class="panel jsetup"><div class="jshead">
            <h3>Versteck dein Wild</h3>
            <div class="janimals">${ANIMALS.map((x) => `<button type="button" class="janimal ${x.id === draft.sel ? "on" : ""} ${complete(draft.hide, x) ? "ok" : ""}" data-jsel="${x.id}">${ICON[x.id]}<span>${x.name}<small>${HINT[x.id]}${complete(draft.hide, x) ? " · ✓" : (draft.hide[x.id] || []).length ? ` · ${draft.hide[x.id].length}/${x.len}` : ""}</small></span></button>`).join("")}</div>
            <p class="muted small jhint"><b>${a.name}: ${cur.length}/${a.len}</b> – grün umrandete Felder antippen. Form frei, aber zusammenhängend; nochmal tippen nimmt ein Feld weg.</p>
            <div class="geo-scores jsready">${chips}</div></div>
            <div class="jsboard">${boardHtml(v, { hide: draft.hide, cand: (i) => canAdd(draft.hide, a, i), click: () => true })}</div>
            <div class="jrow jsbtns"><button type="button" class="btn ghost" id="jg-rnd">🎲 Zufällig</button><button type="button" class="btn ghost" id="jg-clr" ${cur.length ? "" : "disabled"} title="${esc(a.name)} neu verstecken">↺ Neu</button>
              <button type="button" class="btn primary" id="jg-hide" ${all ? "" : "disabled"}>✓ Versteckt</button></div>
          </section>`;
      } else {
        const wait = st.seats.filter((id) => !st.ready.includes(id)).map((id) => esc(nameOf(v, id)));
        main = `<section class="panel jwait"><h3>${seated ? "Dein Wild ist versteckt" : "Die Jäger verstecken ihr Wild …"}</h3>
            <p class="muted">${wait.length ? `Warte auf ${wait.join(", ")} …` : "Gleich geht's los …"}</p>
            ${myHide ? boardHtml(v, { hide: myHide, small: true }) : ""}</section>`;
      }
    } else if (st.step === "play" || st.step === "review") {
      const review = st.step === "review", lastShot = st.last[st.last.length - 1];
      const playing = seated && !review;
      if (aim.key !== roundKey) aim = { key: roundKey, t: review && lastShot ? lastShot.t : st.turn === me ? st.target[me] : aim.t, i: null, scope: false, sc: null };
      // Nachbar-Jagd: jeder schießt nur im Revier des Nächsten im Kreis; Zuschauer können alle Reviere ansehen
      const myT = seated ? st.target[me] : null;
      if (playing) { if (aim.t !== myT && aim.t !== me) aim.t = myT; }
      else if (!st.seats.includes(aim.t)) aim.t = st.seats[0];
      const mineView = playing && aim.t === me; // Handy: eigenes Revier als eigener Reiter
      const waiting = review || st.turn !== me || sentKey === roundKey;
      const t = aim.t, myScout = priv && priv.scout;
      const scoutHere = !review && myScout && myScout.t === t ? myScout : null;
      const canScout = seated && !waiting && !follow && !myScout && t && !mineView;
      const pickHere = priv && priv.pick && priv.pick.t === t ? priv.pick.i : null;
      const tabs = (playing ? [myT] : st.seats).map((id) => `<button type="button" class="jtab ${id === t ? "on" : ""}" data-jt="${id}" style="--pc:${colorOf(v, id)}">
          <span class="jtab-name"><i></i>${playing ? `${RET} ${esc(gen(nameOf(v, id)))} Revier` : esc(nameOf(v, id))}</span><span class="jtab-left">${ANIMALS.map((a) => `<span class="${st.left[id].includes(a.id) ? "" : "gone"}">${ICON[a.id]}</span>`).join("")}</span></button>`).join("")
        + (playing ? `<button type="button" class="jtab mine ${mineView ? "on" : ""}" data-jt="${esc(me)}" style="--pc:${colorOf(v, me)}"><span class="jtab-name">🏠 Dein Revier</span>
          <span class="jtab-left">${ANIMALS.map((a) => `<span class="${st.left[me].includes(a.id) ? "" : "gone"}">${ICON[a.id]}</span>`).join("")}</span></button>` : "");
      // neueste Schüsse je Revier: aus dieser Runde, sonst aus der letzten
      const cur = st.cur || [], recent = (rv) => { const c = cur.filter((x) => x.t === rv); return c.length ? c : st.last.filter((x) => x.t === rv); };
      const lastHere = review ? st.last.slice(-1).filter(x => x.t === t) : recent(t);
      // letzter Schuss eines Jägers in Worten („Hirschpaar erlegt +3“)
      const shotOf = (id) => cur.slice().reverse().find((x) => x.by === id) || st.last.slice().reverse().find((x) => x.by === id);
      const killOf = (x) => st.kills.find((k) => k.t === x.t && k.cells.includes(x.i));
      const shotText = (x) => { const k = x.r === "hit" && killOf(x);
        return k ? `${AN[k.a].name} erlegt${plus(AN[k.a].kill + J.HIT)}` : x.r === "hit" ? `Treffer${plus(J.HIT)}` : x.r === "track" ? "🐾 Fuchsspur" : "daneben"; };
      const myTurn = seated && !review && st.turn === me;
      const revOf = (id) => (id === me ? "dein Revier" : esc(gen(nameOf(v, id))) + " Revier");
      // Zeile über dem Revier: wer ist dran, was ist zu tun
      const todo = review ? (lastShot ? `Letzter Schuss von ${lastShot.by === me ? "dir" : esc(nameOf(v, lastShot.by))}: ${shotText(lastShot)}` : "")
        : !myTurn ? (seated && st.target[st.turn] === me ? "schießt gerade in deinem Revier" : `jagt in ${revOf(st.target[st.turn])}`)
        : mineView ? "Zum Schießen ins andere Revier wechseln"
        : waiting ? "Schuss läuft …"
        : aim.scope ? (fine() ? "🔭 Klick auf die Mitte des 3×3-Bereichs, den du beobachten willst" : aim.sc != null ? "🔭 Nochmal tippen, um den Bereich zu beobachten" : "🔭 Tippe auf die Mitte des 3×3-Bereichs")
        : follow ? (aim.i != null ? "Nochmal tippen zum Schießen" : "Treffer! Schieß weiter auf ein grün umrandetes Feld")
        : fine() ? `Klick auf ein Feld in ${revOf(t).replace("dein ", "deinem ")}` : aim.i != null ? "Nochmal tippen zum Schießen" : `Tippe auf ein Feld in ${revOf(t)}`;
      const turnBar = `<div class="jturn ${review ? "over" : myTurn ? "mine" : ""} ${follow && !waiting ? "follow" : ""}" role="status" style="--pc:${review ? "var(--accent)" : colorOf(v, st.turn)}">
          <b class="jturn-who">${review ? "Jagd beendet" : myTurn ? `${RET} Du bist dran` : esc(nameOf(v, st.turn)) + " ist dran"}</b><span class="jturn-do">${todo}</span>
          <span class="jturn-rd">Runde ${st.round}${st.rounds ? `/${st.rounds}` : ""}</span></div>`;
      // Knöpfe: am Handy als feste Leiste unten, am PC in der rechten Spalte (das Revier bekommt dann die volle Höhe)
      const ready = review && st.resultReady.includes(me);
      const reviewActions = (seated ? `<button type="button" class="btn primary" data-jact="ready" ${ready ? "disabled" : ""}>${ready ? "✓ Bereit" : "Weiter"}</button>` : "")
        + (G.isHost ? '<button type="button" class="btn ghost" data-jact="results" title="Als Gastgeber direkt zum Ergebnis">Sofort weiter</button>' : "");
      const acts = review ? reviewActions : !seated || waiting || mineView ? "" : aim.scope
        ? `<button type="button" class="btn ghost" data-jact="scope">✕ Abbrechen</button>
          <button type="button" class="btn primary" data-jact="observe" ${aim.sc != null ? "" : "disabled"}>🔭 Beobachten</button>`
        : `<button type="button" class="btn ghost" data-jact="scope" ${canScout ? "" : "disabled"} title="Einmal pro Partie, kostet keinen Schuss: 3×3 beobachten – nur du siehst das Ergebnis">🔭 Hochsitz<small class="jhs">${myScout ? "schon benutzt" : "1× pro Jagd: 3×3 Felder beobachten"}</small></button>
          ${fine() ? "" : `<button type="button" class="btn primary" data-jact="shoot" ${aim.i != null ? "" : "disabled"}>${RET} Schießen</button>`}`;
      // Punktekarte eines Jägers: Punkte (ganze Jagd: Treffer) groß, wer führt, erlegtes Wild und was noch fehlt, letzter Schuss
      const duo = st.seats.length === 2, pts = score;
      const leads = (id) => st.seats.every((x) => x === id || pts(x) < pts(id));
      // Stand in Worten – ohne Abstand in Punkten: neben dem Punktestand las sich „führt mit 4 Punkten“ wie ein zweiter Stand
      const standText = (id) => { const best = Math.max(...st.seats.map(pts)), place = st.seats.filter((x) => pts(x) > pts(id)).length + 1;
        return leads(id) ? (review ? "👑 Gewonnen" : "👑 In Führung") : pts(id) === best ? "Gleichstand" : duo ? "" : `Platz ${place}`; };
      const missing = (id) => { const n = ANIMALS.length - st.kills.filter((k) => k.by.includes(id)).length; return !n ? "alle erlegt" : `noch ${n} ${n === 1 ? "Tier" : "Tiere"}`; };
      const trophies = (id) => ANIMALS.map((a) => { const got = st.kills.some((k) => k.by.includes(id) && k.a === a.id);
        return `<span class="${got ? "got" : ""}" title="${a.name}${got ? " erlegt" : " noch nicht erlegt"}">${ICON[a.id]}</span>`; }).join("");
      const card = (id) => { const x = shotOf(id), on = (v.players.find((p) => p.id === id) || {}).connected;
        return `<section class="panel jduel ${leads(id) ? "lead" : ""} ${st.turn === id && !review ? "turn" : ""}" style="--pc:${colorOf(v, id)}">
          <div class="jd-top"><span class="pdot ${on ? "" : "off"}"></span><span class="jsname">${esc(nameOf(v, id))}${id === me ? " <em>(du)</em>" : ""}</span>${st.turn === id && !review ? `<span class="jd-turn">ist dran</span>` : ""}</div>
          <div class="jd-score"><b class="jspts">${pts(id)}</b><span class="jd-unit">${unit(pts(id)).replace(" getroffen", "<i> getroffen</i>")}</span><span class="jd-stand">${standText(id)}</span></div>
          <div class="jd-wild" aria-label="Erlegtes Wild">${trophies(id)}<small>${missing(id)}</small></div>
          <p class="jd-last">${x ? `Letzter Schuss: ${shotText(x)}` : "Noch kein Schuss"}</p></section>`; };
      // ab drei Jägern: alle anderen als kurze Rangliste
      const ranking = () => { const rk = st.seats.slice().sort((a, b) => pts(b) - pts(a));
        return `<section class="panel jrank"><span class="game-label">Rangliste</span><div class="jstand">${rk.map((id) => `<div class="jsrow ${id === me ? "me" : ""} ${st.turn === id ? "j-current" : ""}" style="--pc:${colorOf(v, id)}">
          <span class="jsplace">${rk.filter((x) => pts(x) > pts(id)).length + 1}.</span><span class="pdot ${(v.players.find((p) => p.id === id) || {}).connected ? "" : "off"}"></span><span class="jsname">${esc(nameOf(v, id))}</span>
          <span class="jskills">${st.kills.filter((k) => k.by.includes(id)).map((k) => `<span title="${AN[k.a].name} aus ${esc(gen(nameOf(v, k.t)))} Revier">${ICON[k.a]}</span>`).join("")}</span><b class="jspts">${pts(id)}</b></div>`).join("")}</div></section>`; };
      // Zweites, kleines Revier: beim Spielen das eigene (dort jagt der andere), zu zweit nach dem Ende das jeweils andere
      const smallT = playing ? me : seated && duo ? st.seats.find((id) => id !== t) : null;
      const shooter = smallT && st.seats.find((id) => st.target[id] === smallT);
      const small = smallT ? `<section class="panel jmine ${!review && st.turn === shooter ? "live" : ""}" style="--pc:${colorOf(v, shooter)}">
          <div class="jhead"><h3>${smallT === me ? "Dein Revier" : esc(gen(nameOf(v, smallT))) + " Revier"}</h3><span class="muted small">hier jagt <b style="color:${colorOf(v, shooter)}">${shooter === me ? "du" : esc(nameOf(v, shooter))}</b></span></div>
          ${boardHtml(v, { rev: smallT, lost: smallT === me, shots: st.shots[smallT], kills: st.kills.filter((k) => k.t === smallT), hide: smallT === me ? myHide : st.reveal && st.reveal[smallT], last: recent(smallT), small: true })}</section>` : "";
      // Knöpfe am PC: der Hochsitz bleibt auch im Zug des anderen stehen (ausgegraut), damit nichts verrutscht
      const sideActs = review ? acts : !seated ? "" : aim.scope && acts ? acts : `<button type="button" class="btn ghost jhsbtn" data-jact="scope" ${canScout ? "" : "disabled"} title="Einmal pro Partie, kostet keinen Schuss: 3×3 beobachten – nur du siehst das Ergebnis">🔭 Hochsitz<small class="jhs">${myScout ? "schon benutzt" : "1× pro Jagd: 3×3 Felder beobachten"}</small></button>`;
      const picker = playing || (seated && duo) ? "" : `<section class="panel jrevs"><span class="game-label">Reviere ansehen</span><div class="jtabs jtabs-side">${tabs}</div></section>`;
      // links deine Jagd (Punkte, Hochsitz, Kamera), in der Mitte das Revier, rechts die Jagd des anderen (Punkte, dein Revier).
      // Zuschauer zu zweit: links und rechts die beiden Jäger
      const [idL, idR] = seated ? [me, duo ? others[0] : null] : duo ? st.seats : [null, null];
      main = `<div class="jlayout ${duo ? "duo" : ""}${myTurn ? " j-my-turn" : ""}">
          <div class="jcol jcol-l">${idL ? card(idL) : ranking()}${sideActs ? `<section class="panel jdo"><div class="jacts">${sideActs}</div>${review ? `<p class="muted small">${st.resultReady.length} von ${st.resultTotal} bereit</p>` : ""}</section>` : ""}<div id="camslot" class="jcam" data-dock="always"></div></div>
          <section class="panel jtarget ${myTurn && !mineView ? "j-active-target" : ""} ${aim.scope ? "scoping" : ""}">
            ${turnBar}
            <div class="jtabs jtabs-top">${tabs}</div>
            ${mineView ? boardHtml(v, { rev: me, lost: true, shots: st.shots[me], kills: st.kills.filter((k) => k.t === me), hide: myHide, last: recent(me) })
              : t ? boardHtml(v, { rev: t, lost: t === me, hide: review ? st.reveal[t] : null, reveal: review, shots: st.shots[t], kills: st.kills.filter((k) => k.t === t), scout: scoutHere, last: lastHere, pick: waiting ? null : pickHere, aim: waiting || aim.scope ? null : aim, scopeArea: aim.scope && aim.sc != null ? J.area3(aim.sc) : null,
              cand: follow && !waiting ? (i) => follow.includes(i) : null,
              click: (i) => seated && !waiting && (follow ? follow.includes(i) : aim.scope || !st.shots[t][i]) }) : `<p class="muted">Kein Revier mit Wild mehr.</p>`}
          </section>
          <div class="jcol jcol-r">${idR ? card(idR) : seated ? ranking() : ""}${small}${picker}</div>
        </div>`;
      if (acts) bar = `<div class="jbar">${acts}</div>`;
    } else {
      // Endstand: Jagdstrecke je Jäger, alle Reviere aufgedeckt
      if (confettiKey !== roundKey) { confettiKey = roundKey; if (st.winners && st.winners.includes(me)) confetti(); }
      const rank = st.seats.slice().sort((a, b) => score(b) - score(a)), medal = ["🥇", "🥈", "🥉"];
      main = G.podiumHtml({ items: rank.map((id) => ({ id, name: nameOf(v, id), pts: score(id), txt: `${score(id)} ${unit(score(id))}` })), winners: st.winners, restartId: "jg-restart", restartLabel: "Nochmal jagen",
          info: st.endReason === "leer" ? `${(st.cleared || []).map((id) => (id === me ? "Du" : esc(nameOf(v, id)))).join(" & ")} ${(st.cleared || []).length > 1 ? "haben" : (st.cleared || [])[0] === me ? "hast" : "hat"} ein Revier leergejagt – die Jagd ist aus!` : "Die Jagd ist vorbei – die meisten Punkte gewinnen." }) + `
        <div class="jfinal">${rank.map((id) => { const place = rank.filter((x) => score(x) > score(id)).length, kills = st.kills.filter((k) => k.by.includes(id));
          return `<section class="panel jfp" style="--pc:${colorOf(v, id)}"><div class="jfh"><span>${medal[place] || place + 1 + "."}</span><b>${esc(nameOf(v, id))}${id === me ? " <em>(du)</em>" : ""}</b><span class="jpts">${score(id)}</span></div>
            <div class="jstrecke">${kills.length ? kills.map((k) => `<span title="${AN[k.a].name} aus ${esc(gen(nameOf(v, k.t)))} Revier">${ICON[k.a]}</span>`).join("") : `<span class="muted small">nichts erlegt</span>`}</div>
            ${boardHtml(v, { lost: id === me, shots: st.shots[id], kills: st.kills.filter((k) => k.t === id), hide: st.reveal && st.reveal[id], reveal: true, small: true })}</section>`; }).join("")}</div>`;
    }

    app.innerHTML = `
      <main class="screen game jagd ${st.step === "play" || st.step === "review" ? "jwide" : ""}">
        <header class="top topbar">${headBrandHtml("jagd")}<div class="meta">${esc(st.mapName)} · ${esc(st.lengthName)}<span class="stube-code"> · Stube <b>${esc(v.code)}</b></span></div>${topActionsHtml()}</header>
        ${statusBarHtml()}
        <section class="slf-main">${st.step === "hide" ? `<div class="geo-bar jhidebar"><span class="game-label">Wild verstecken</span><div class="geo-scores">${chips}</div></div>` : ""}${main}</section>
        ${bar}
      </main>`;

    fitJagd();
    if (camWatch) { camWatch.disconnect(); const slot = app.querySelector(".jcam"); if (slot) camWatch.observe(slot); }
    const on = (id, fn) => { const el = app.querySelector(id); if (el) el.onclick = fn; };
    on("#leave", leave); on("#invite", invite);
    on("#mute", () => { sfx.toggle(); const b = app.querySelector("#mute"); if (b) b.textContent = sfx.muted ? "🔇" : "🔊"; });
    on("#toLobby", () => send({ type: "lobby" }));
    app.querySelectorAll('[data-jact="ready"]').forEach(b => b.onclick = () => send({ type: "jgReady" }));
    app.querySelectorAll('[data-jact="results"]').forEach(b => b.onclick = () => send({ type: "jgResults" }));
    on("#jg-restart", () => send({ type: "jgRestart" }));
    // Verstecken
    app.querySelectorAll("[data-jsel]").forEach((b) => b.onclick = () => { draft.sel = b.dataset.jsel; renderJagd(); });
    on("#jg-rnd", () => { draft.hide = J.randomHide(st.map); renderJagd(); });
    on("#jg-clr", () => { delete draft.hide[draft.sel]; renderJagd(); });
    on("#jg-hide", () => send({ type: "jgHide", hide: draft.hide }));
    if (st.step === "hide" && draft && seated && !st.ready.includes(me)) app.querySelectorAll(".jsetup .jcell").forEach((c) => c.onclick = () => {
      const i = Number(c.dataset.ji), a = AN[draft.sel], other = J.ownerOf(draft.hide, i);
      if (other && other !== a.id) { draft.sel = other; return renderJagd(); }               // Feld eines anderen Tiers: dieses wählen
      if (other === a.id) { draft.hide[a.id] = draft.hide[a.id].filter((x) => x !== i); return renderJagd(); } // nochmal tippen = weg
      if (!canAdd(draft.hide, a, i)) return;
      draft.hide[a.id] = (draft.hide[a.id] || []).concat(i);
      if (complete(draft.hide, a)) { const next = ANIMALS.find((x) => !complete(draft.hide, x)); if (next) draft.sel = next.id; }
      renderJagd();
    });
    // Zielen & Schießen
    app.querySelectorAll("[data-jt]").forEach((b) => b.onclick = () => { aim.t = b.dataset.jt; aim.i = null; renderJagd(); });
    // Hochsitz-Klang beim Hinaufsteigen (Knopf), nicht erst beim Beobachten; Abbrechen bleibt still
    app.querySelectorAll('[data-jact="scope"]').forEach((b) => b.onclick = () => { aim.scope = !aim.scope; aim.sc = null; renderJagd(); });
    const observe = () => { if (aim.sc == null) return; send({ type: "jgScout", round: st.round, t: aim.t, i: aim.sc }); aim.scope = false; aim.sc = null; renderJagd(); };
    const fire = () => { if (aim.i == null) return; sentKey = roundKey; shotAt = Date.now(); SND.schuss(); send({ type: "jgShoot", round: st.round, t: aim.t, i: aim.i }); renderJagd(); };
    app.querySelectorAll('[data-jact="observe"]').forEach((b) => b.onclick = observe);
    app.querySelectorAll('[data-jact="shoot"]').forEach((b) => b.onclick = fire);
    // erster Klick visiert an, ein zweiter Klick aufs selbe Feld schießt (bzw. beobachtet beim Hochsitz) – kein Weg zum Knopf nötig
    app.querySelectorAll(".jtarget .jcell.can").forEach((c) => c.onclick = () => {
      const i = Number(c.dataset.ji);
      if (aim.scope) { if (aim.sc === i || fine()) { aim.sc = i; return observe(); } aim.sc = i; return renderJagd(); }
      if (aim.i === i || fine()) { aim.i = i; return fire(); }
      aim.i = i; renderJagd();
    });
    // PC: im Hochsitz-Modus zeigt schon das Überfahren mit der Maus den 3×3-Bereich (ohne neu zu zeichnen)
    const tb = app.querySelector(".jtarget .jboard");
    if (tb && aim.scope) {
      const SIDES = ["sh-t", "sh-b", "sh-l", "sh-r"];
      const mark = (c) => { tb.querySelectorAll(".scopehover").forEach((x) => x.classList.remove("scopehover", ...SIDES));
        if (c == null) return;
        const area = J.area3(c);
        area.forEach((i) => { const el = tb.querySelector(`[data-ji="${i}"]`); if (!el) return;
          el.classList.add("scopehover");
          if (!area.includes(i - N)) el.classList.add("sh-t"); if (!area.includes(i + N)) el.classList.add("sh-b");
          if (i % N === 0 || !area.includes(i - 1)) el.classList.add("sh-l"); if (i % N === N - 1 || !area.includes(i + 1)) el.classList.add("sh-r"); }); };
      tb.onmouseover = (e) => { const c = e.target.closest(".jcell"); if (c) mark(Number(c.dataset.ji)); };
      tb.onmouseleave = () => mark(null);
    }
  }

  // Ohne Scrollen: Reviere so groß, wie die Fensterhöhe erlaubt (unter dem Revier bleibt Platz für die feste Knopfleiste)
  function fitJagd() {
    const bar = app.querySelector(".jbar"), barH = bar ? bar.offsetHeight : 0, phone = innerWidth <= 860;
    const fit = (board, below, min = 200) => {
      if (!board) return;
      board.style.maxWidth = "";
      const top = board.getBoundingClientRect().top + scrollY, room = innerHeight - top - barH - below;
      board.style.maxWidth = Math.max(min, Math.floor(room)) + "px";
    };
    // Spalte für Spalte nachmessen: ragt ihr Kasten über den Fensterrand, das Revier darin um genau so viel verkleinern
    const trim = (board, min = 200) => {
      if (!board || !board.style.maxWidth) return;
      const box = board.closest(".panel") || board, over = box.getBoundingClientRect().bottom + scrollY + (phone ? 12 : 25) - (innerHeight - barH);
      if (over > 0) board.style.maxWidth = Math.max(min, parseInt(board.style.maxWidth, 10) - Math.ceil(over)) + "px";
    };
    const target = app.querySelector(".jtarget .jboard"), mine = app.querySelector(".jmine .jboard");
    const lay = app.querySelector(".jlayout");
    // Handy: das Revier zum Schießen nutzt immer die ganze Breite (auch wenn unten die Knopfleiste steht)
    if (!phone && lay && target) {
      // Breite der mittleren Spalte aus der freien Höhe: das Revier füllt sie ganz, links und rechts teilt sich der Rest
      lay.style.removeProperty("--jw");
      const pan = target.closest(".panel"), cs = getComputedStyle(pan), frame = pan.offsetWidth - pan.clientWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), below = pan.getBoundingClientRect().bottom - target.getBoundingClientRect().bottom;
      lay.style.setProperty("--jw", Math.max(300, Math.floor(innerHeight - (target.getBoundingClientRect().top + scrollY) - below - 12)) + frame + "px");
    }
    if (!phone) fit(mine, 30, 120); // das kleine Revier rechts darf bei kleinen Fenstern auch klein werden
    const setup = app.querySelector(".jsetup .jboard"), wait = app.querySelector(".jwait .jboard");
    fit(setup, phone ? (app.querySelector(".jsetup .jrow") || { offsetHeight: 0 }).offsetHeight + 40 : 30);
    fit(wait, 30);
    trim(mine, 120);
    // Verstecken/Warten: nur eine Spalte – dort zählt der Überstand der ganzen Seite
    const pageOver = document.documentElement.scrollHeight - innerHeight;
    [setup, wait].forEach((b) => { if (b && b.style.maxWidth && pageOver > 0) b.style.maxWidth = Math.max(200, parseInt(b.style.maxWidth, 10) - pageOver - 2) + "px"; });
  }
  addEventListener("resize", () => { if (G.view && G.view.phase === "jagd") fitJagd(); });
  // Kamera eingebaut, ein- oder ausgeklappt: der Platz für das kleine Revier ändert sich
  const camWatch = window.ResizeObserver ? new ResizeObserver(() => { if (app.querySelector(".jlayout")) fitJagd(); }) : null;

  return { renderJagd };
});
