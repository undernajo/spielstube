// Ansicht (aus game.js ausgelagert). G = gemeinsamer Kontext aus game.js, veränderliche Werte als G.<name>.
(window.S10Views = window.S10Views || []).push((G) => {
  const {
    PLAYER_COLORS, app, esc, headBrandHtml, invite, leave, send, sfx, statusBarHtml, topActionsHtml
  } = G;

  // ---------- Wer wagt, gewinnt ----------
  let mzRendered = null;
  const ABCD = ["A", "B", "C", "D"];
  // was man gerade einstellt, bleibt beim Neuzeichnen erhalten (andere setzen oder antworten derweil)
  let betKey = null, betVal = 0, distKey = null, dist = [0, 0, 0, 0], ansKey = null, ansText = "";
  const coin = (n) => `${n} ${n === 1 ? "Münze" : "Münzen"}`;
  const sgn = (n) => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n);
  const num = (m, x) => m.year ? String(x) : x.toLocaleString("de-DE", { maximumFractionDigits: 3 });
  const optTxt = (m, x) => `${num(m, x)}${m.unit ? " " + m.unit : ""}`;

  function renderMuenz() {
    const ai = window.S10AI.controls();
    const v = G.view, st = v.muenz;
    if (!st) return;
    const me = G.myId, seated = st.seats.includes(me);
    const priv = seated && G.wattenPriv && G.wattenPriv.mz && G.wattenPriv.idx === st.idx && G.wattenPriv.step === st.step ? G.wattenPriv : null;
    const nameOf = (id) => (v.players.find((p) => p.id === id) || { name: "?" }).name;
    const colorOf = (id) => PLAYER_COLORS[Math.max(0, v.players.findIndex((p) => p.id === id)) % PLAYER_COLORS.length];
    const key = [v.code, me, st.idx, st.move, st.step, JSON.stringify(priv), JSON.stringify(v.players.map((p) => [p.id, p.connected, p.paused]))].join("|");
    if (mzRendered === key && app.querySelector(".mz-main")) return;
    mzRendered = key;
    const myCoins = st.coins[me] || 0;
    const done = st.step === "bet" ? st.betDone : st.step === "answer" ? st.pickDone : st.step === "master" ? st.distDone : [];
    const iDone = seated && done.includes(me);
    const waiting = st.need.filter((id) => !done.includes(id));
    const waitHtml = (what) => `<div class="mz-wait"><span>${waiting.length ? `Warten auf ${waiting.map((id) => `<b style="color:${colorOf(id)}">${esc(nameOf(id))}</b>`).join(", ")} …` : "Alle fertig!"}</span>
      ${G.isHost && waiting.length ? `<button type="button" id="mz-skip" class="btn ghost small">Nicht warten</button>` : ""}<small class="muted">${what}</small></div>`;
    const catHead = (small) => st.cat ? `<div class="ku-q mz-cat">${st.step === "reveal" ? `<span class="ico">${st.cat.ico}</span>` : ""}<div><small>${small}</small><b>${esc(st.cat.name)}</b></div></div>` : "";

    const questionKey = st.step === "answer" && seated && !iDone
      ? JSON.stringify([v.code, me, st.idx, st.q.t]) : null;
    const keepInput = questionKey && questionKey === ansKey && app.querySelector("#mz-a");
    if (questionKey !== ansKey) { ansKey = questionKey; ansText = ""; }
    const stake = priv && priv.bet != null ? `Dein Einsatz: <b>${coin(priv.bet)}</b> · kleine Tippfehler zählen trotzdem` : "";
    let panel = "";
    if (st.step === "bet") {
      if (betKey !== v.code + ":" + st.idx) { betKey = v.code + ":" + st.idx; betVal = 10; }
      const { lo, hi, gap } = window.S10Muenz.betRange(st, me);
      const bonus = hi > window.S10Muenz.BASE_MAX
        ? `<p class="ku-ask">🔥 <b>Aufholchance!</b> Du liegst ${gap} Münzen zurück und darfst bis zu <b>${coin(hi)}</b> setzen.</p>`
        : "";
      betVal = Math.max(lo, Math.min(betVal, hi));
      const quick = [...new Set([lo, 10, 15, 20, hi].map((x) => Math.max(lo, Math.min(x, hi))))];
      const form = !seated ? `<p class="muted small">Du schaust zu.</p>`
        : iDone ? `<div class="mz-locked">🔒 Dein Einsatz: <b>${priv && priv.bet != null ? coin(priv.bet) : "abgegeben"}</b></div>${waitHtml("Die Einsätze sind verdeckt – aufgedeckt wird mit der Antwort.")}`
        : `${bonus}<p class="ku-ask">Du hast <b>${coin(myCoins)}</b>. ${lo === hi ? `Du setzt diesmal alles: <b>${coin(hi)}</b>.` : `Wie viel setzt du auf diese Kategorie (${lo} bis ${hi})?`} Richtig verdoppelt den Einsatz, falsch ist er weg.</p>
          <div class="mz-bet"><input id="mz-range" type="range" min="${lo}" max="${hi}" ${lo === hi ? "disabled" : ""} step="1" value="${betVal}"><b id="mz-betval">${betVal}</b><span>🪙</span></div>
          <div class="au-bids">${quick.map((x) => `<button type="button" class="btn au-q" data-mzq="${x}">${x}</button>`).join("")}</div>
          <button type="button" id="mz-betgo" class="btn primary">Einsatz abgeben</button>`;
      panel = `${catHead(`Frage ${st.idx + 1} von ${st.total} · Kategorie`)}${form}`;
    } else if (st.step === "answer") {
      const form = !seated ? `<p class="muted small">Du schaust zu.</p>`
        : iDone ? `<div class="mz-locked">🔒 Deine Antwort: <b>${priv && priv.pick != null ? (priv.pick ? esc(priv.pick) : "weiß ich nicht") : "abgegeben"}</b></div>${waitHtml("Aufgelöst wird, wenn alle geantwortet haben.")}`
        : `<form class="mz-aform"><input id="mz-a" type="text" enterkeyhint="send" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Deine Antwort"><button type="submit" class="btn primary">Antworten</button></form>
          <button type="button" id="mz-pass" class="linkbtn">Weiß ich nicht</button>`;
      panel = `${catHead(`Frage ${st.idx + 1} von ${st.total}`)}
        <p class="mz-qt">${esc(st.q.t)}</p>
        ${seated ? `<p id="mz-stake" class="muted small" ${stake ? "" : "hidden"}>${stake}</p>` : ""}${form}`;
    } else if (st.step === "reveal" && st.last) {
      const L = st.last;
      const rows = st.seats.map((id) => { const r = L.res[id], d = r.ok ? r.bet : -r.bet;
        // Zweifelsfall: nicht automatisch erkannte Antwort – der Gastgeber kann sie werten
        const judge = G.isHost && r.given && !r.auto ? `<button type="button" class="btn ghost small mz-judge" data-mzjudge="${esc(id)}" data-ok="${r.ok ? 0 : 1}">${r.ok ? "doch falsch" : "zählt doch"}</button>` : "";
        return `<tr style="--pc:${colorOf(id)}"><td><i class="pdot"></i>${esc(nameOf(id))}${id === me ? " (du)" : ""}</td><td>${r.bet}</td>
          <td class="mz-given">${r.ok ? "✓" : "✗"} ${r.given ? `„${esc(r.given)}“` : `<span class="muted">${r.given === "" ? "weiß nicht" : "keine"}</span>`}${r.judged ? ` <small class="muted">(gewertet)</small>` : ""} ${judge}</td>
          <td class="${d > 0 ? "pos" : d < 0 ? "neg" : ""}">${sgn(d)}</td><td><b>${r.after}</b>${r.trost ? ` <span class="mz-trost" title="Auf 0 gefallen – Trostmünze">🪙 Trost</span>` : ""}</td></tr>`; }).join("");
      const last = st.idx + 1 >= st.total, doubt = st.seats.some((id) => L.res[id].given && !L.res[id].auto);
      panel = `${catHead(`Frage ${st.idx + 1} von ${st.total} · Auflösung`)}<p class="mz-qt">${esc(st.q.t)}</p>
        <div class="ku-opt mz-opt right mz-sol"><span class="l">✓</span><span class="t">${esc(L.a)}</span></div>
        <table class="mz-tab"><thead><tr><th>Spieler</th><th>Einsatz</th><th>Antwort</th><th>±</th><th>Münzen</th></tr></thead><tbody>${rows}</tbody></table>
        ${doubt ? `<p class="muted small">${G.isHost ? "Nicht erkannte Antworten kannst du mit „zählt doch“ als richtig werten." : "Nicht erkannte Antworten kann der Gastgeber noch als richtig werten."}</p>` : ""}
        <div class="wer-row pult-move ai-review-actions">${seated || G.isHost ? `<button type="button" id="mz-next" class="btn primary next-btn">${last ? "Zur Masterfrage" : "Nächste Frage"}</button>` : ""}${ai.check("muenz", { Kategorie: st.cat.name, Frage: st.q.t, Lösung: L.a, Spielerantworten: st.seats.map(id => L.res[id].given).filter(Boolean) })}</div>`;
    } else if (st.step === "master" || st.step === "mreveal") {
      const m = st.master, open = st.step === "mreveal";
      let body = "";
      if (!open && seated && !iDone) {
        if (distKey !== v.code + ":" + st.total) { distKey = v.code + ":" + st.total; dist = [0, 0, 0, 0]; }
        const rest = myCoins - dist.reduce((a, b) => a + b, 0);
        body = `<p class="ku-ask">Verteile <b>${myCoins === 1 ? "deine 1 Münze" : "alle " + coin(myCoins)}</b> auf die vier Antworten. Du behältst nur, was auf der richtigen liegt.</p>
          <div class="mz-dist">${m.opts.map((x, i) => `<div class="mz-drow"><span class="l">${ABCD[i]}</span><span class="t">${esc(optTxt(m, x))}</span>
            <button type="button" class="btn ghost mz-pm" data-mzd="${i}" data-step="-1" ${dist[i] <= 0 ? "disabled" : ""}>−</button>
            <input type="number" min="0" max="${myCoins}" inputmode="numeric" class="mz-din" data-mzi="${i}" value="${dist[i]}">
            <button type="button" class="btn ghost mz-pm" data-mzd="${i}" data-step="1" ${rest <= 0 ? "disabled" : ""}>+</button>
            <button type="button" class="linkbtn mz-allin" data-mzall="${i}">alles</button></div>`).join("")}</div>
          <div class="mz-rest ${rest === 0 ? "ok" : rest < 0 ? "bad" : ""}">${rest === 0 ? "Alles verteilt ✓" : rest > 0 ? `Noch zu verteilen: <b>${coin(rest)}</b>` : `<b>${coin(-rest)}</b> zu viel verteilt`}</div>
          <div class="au-bids"><button type="button" id="mz-even" class="btn au-q">Gleichmäßig</button><button type="button" id="mz-clear" class="btn au-q">Zurücksetzen</button></div>
          <button type="button" id="mz-distgo" class="btn primary" ${rest !== 0 ? "disabled" : ""}>Verteilung abgeben</button>`;
      } else if (!open) {
        const d = priv && priv.dist;
        body = `${d ? `<div class="mz-dist">${m.opts.map((x, i) => `<div class="mz-drow ro"><span class="l">${ABCD[i]}</span><span class="t">${esc(optTxt(m, x))}</span><b>${d[i]} 🪙</b></div>`).join("")}</div>` : ""}
          ${seated ? waitHtml("Die Verteilungen werden gleichzeitig aufgedeckt.") : `<p class="muted small">Du schaust zu.</p>${waitHtml("")}`}`;
      } else {
        const opts = m.opts.map((x, i) => `<div class="ku-opt mz-opt ${i === m.right ? "right" : "dim"}"><span class="l">${ABCD[i]}</span><span class="t">${esc(optTxt(m, x))}</span></div>`).join("");
        const rows = st.seats.map((id) => { const r = st.mres[id];
          return `<tr style="--pc:${colorOf(id)}"><td><i class="pdot"></i>${esc(nameOf(id))}${id === me ? " (du)" : ""}</td>${r.dist.map((n, i) => `<td class="${i === m.right ? "pos" : "muted"}">${n}</td>`).join("")}<td><b>${r.after}</b></td></tr>`; }).join("");
        body = `<div class="ku-opts">${opts}</div>
          <table class="mz-tab"><thead><tr><th>Spieler</th>${ABCD.map((l, i) => `<th>${l}${i === m.right ? " ✓" : ""}</th>`).join("")}<th>Endstand</th></tr></thead><tbody>${rows}</tbody></table>
          <div class="wer-row pult-move ai-review-actions">${seated || G.isHost ? `<button type="button" id="mz-finish" class="btn primary next-btn">Zum Ergebnis</button>` : ""}${ai.check("muenz", { Typ: "Masterfrage", Frage: m.t, Optionen: m.opts.map(x => optTxt(m,x)), Lösung: optTxt(m,m.opts[m.right]) })}</div>`;
      }
      panel = `<div class="ku-q mz-cat mz-master"><span class="ico">👑</span><div><small>Zum Schluss</small><b>Die Masterfrage</b></div></div>
        <p class="mz-qt">${esc(m.t)}</p>${body}`;
    } else if (st.step === "final") {
      const items = st.seats.map((id) => ({ id, name: nameOf(id), pts: st.coins[id], txt: coin(st.coins[id]) }));
      panel = v.qb ? `<div class="banner win"><b>${(st.winners || []).map((id) => esc(nameOf(id))).join(" & ")} ${(st.winners || []).length > 1 ? "gewinnen" : "gewinnt"} die Etappe!</b></div>`
        : G.podiumHtml({ items, winners: st.winners || [], restartId: "mz-restart", info: `Wer wagt, gewinnt · ${st.total} Fragen + Masterfrage · Start mit ${st.start} Münzen` });
    }

    const status = (id) => st.step === "final" || st.step === "reveal" || st.step === "mreveal" ? "" : done.includes(id) ? "fertig ✓" : st.need.includes(id) ? (st.step === "bet" ? "setzt …" : st.step === "answer" ? "überlegt …" : "verteilt …") : "fehlt";
    const pult = st.seats.map((id) => ({ id, name: nameOf(id), pts: st.coins[id], ptsTxt: `${st.coins[id]} 🪙`, done: done.includes(id), txt: status(id) }));
    const stack = `<div class="ku-stack"><div class="panel quiz-card qz-card ku-card mz-card">${panel}</div></div>`;
    const board = st.seats.slice().sort((a, b) => st.coins[b] - st.coins[a]).map((id) => `<li style="--pc:${colorOf(id)}"><i class="pdot"></i><span>${esc(nameOf(id))}${id === me ? " (du)" : ""}${status(id) ? `<small class="au-money">${status(id)}</small>` : ""}</span><b>${st.coins[id]} 🪙</b></li>`).join("");
    const meta = st.step === "final" ? "Ende" : ["master", "mreveal"].includes(st.step) ? "Masterfrage" : `Frage ${st.idx + 1}/${st.total}`;
    // Das Eingabefeld nicht ersetzen: Fokus, Auswahl und laufende Tastatureingaben bleiben erhalten.
    if (keepInput) {
      G.pultUpdate(pult);
      app.querySelector(".tk-board").innerHTML = board;
      const hint = app.querySelector("#mz-stake");
      hint.innerHTML = stake;
      hint.hidden = !stake;
      app.querySelectorAll(".mz > .status, .mz > .pause-note").forEach(el => el.remove());
      app.querySelector(".mz-main").insertAdjacentHTML("beforebegin", statusBarHtml());
      return;
    }
    app.innerHTML = `
      <main class="screen game ku mz">
        <header class="top topbar">
          ${headBrandHtml("muenz")}
          <div class="meta">${meta}<span class="stube-code"> · Stube <b>${esc(v.code)}</b></span></div>
          ${topActionsHtml()}
        </header>
        ${statusBarHtml()}
        <section class="ku-main mz-main">
          ${st.step !== "final" ? G.pultWrap(stack, pult) : stack}
          <aside class="tk-side"><div class="wer-flbl">Münzen</div><ul class="tk-board">${board}</ul></aside>
        </section>
      </main>`;

    ai.bind(app);
    const on = (id, fn) => { const el = app.querySelector(id); if (el) el.onclick = fn; };
    on("#leave", leave); on("#invite", invite);
    on("#mute", () => { sfx.toggle(); const b = app.querySelector("#mute"); if (b) b.textContent = sfx.muted ? "🔇" : "🔊"; });
    on("#toLobby", () => send({ type: "lobby" }));
    on("#mz-restart", () => send({ type: "mzRestart" }));
    on("#mz-skip", () => send({ type: "mzSkip" }));
    on("#mz-next", () => send({ type: "mzNext", k: st.idx }));
    on("#mz-finish", () => send({ type: "mzFinish" }));
    // Einsatz
    const range = app.querySelector("#mz-range"), out = app.querySelector("#mz-betval");
    if (range) range.oninput = () => { betVal = Number(range.value); out.textContent = betVal; };
    app.querySelectorAll("[data-mzq]").forEach((b) => b.onclick = () => { betVal = Number(b.dataset.mzq); if (range) range.value = betVal; if (out) out.textContent = betVal; });
    on("#mz-betgo", () => { const b = app.querySelector("#mz-betgo"); b.disabled = true; send({ type: "mzBet", k: st.idx, amt: betVal }); });
    // Antwort eintippen (Text bleibt beim Neuzeichnen erhalten)
    const aIn = app.querySelector("#mz-a"), aForm = app.querySelector(".mz-aform");
    if (aIn) {
      aIn.value = ansText;
      aIn.oninput = () => { ansText = aIn.value; };
      aIn.focus();
    }
    if (aForm) aForm.onsubmit = (e) => { e.preventDefault(); const t = aIn.value.trim();
      if (!t) { aIn.focus(); aIn.classList.add("shake"); setTimeout(() => aIn.classList.remove("shake"), 400); return; }
      aForm.querySelector("button").disabled = true; send({ type: "mzAnswer", k: st.idx, text: t }); };
    on("#mz-pass", () => send({ type: "mzAnswer", k: st.idx, pass: true }));
    app.querySelectorAll("[data-mzjudge]").forEach((b) => b.onclick = () => send({ type: "mzJudge", k: st.idx, id: b.dataset.mzjudge, ok: b.dataset.ok === "1" }));
    // Masterfrage: Verteilung
    const redraw = () => { mzRendered = null; renderMuenz(); };
    app.querySelectorAll("[data-mzd]").forEach((b) => b.onclick = () => { const i = Number(b.dataset.mzd); dist[i] = Math.max(0, dist[i] + Number(b.dataset.step)); redraw(); });
    app.querySelectorAll("[data-mzall]").forEach((b) => b.onclick = () => { dist = [0, 0, 0, 0]; dist[Number(b.dataset.mzall)] = myCoins; redraw(); });
    app.querySelectorAll("[data-mzi]").forEach((inp) => inp.onchange = () => { dist[Number(inp.dataset.mzi)] = Math.max(0, Math.round(Number(inp.value) || 0)); redraw(); });
    on("#mz-even", () => { const b = Math.floor(myCoins / 4); dist = [0, 1, 2, 3].map((i) => b + (i < myCoins - 4 * b ? 1 : 0)); redraw(); });
    on("#mz-clear", () => { dist = [0, 0, 0, 0]; redraw(); });
    on("#mz-distgo", () => { const b = app.querySelector("#mz-distgo"); b.disabled = true; send({ type: "mzMaster", dist: dist.slice() }); });
  }

  return {
    renderMuenz,
  };
});
