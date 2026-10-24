(function () {
  const cfg = window.APP_CONFIG;
  const S = window.SRS;
  const Store = window.Store;
  const TOPICS = window.TOPICS;
  const COMING_SOON = ["Force and Motion", "Wave Motion", "Electricity and Magnetism", "Radioactivity and Nuclear Energy"];
  const RATING_LABEL = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };
  const STATUS_LABEL = { new: "New", learning: "Learning", reviewing: "Reviewing", mastered: "Mastered" };
  const TAG_LABEL = { given: "On formula sheet", memorise: "Memorise: not given", concept: "Concept" };

  const $app = document.getElementById("app");
  const $ = (id) => document.getElementById(id);

  let user = null;
  let loginError = "";
  const progress = {};          // topicId -> { cardId: srs state }
  let view = { name: "loading" };
  let session = null;

  document.title = cfg.appName;
  $("brand-name").textContent = cfg.appName;
  if (Store.mode === "preview") $("preview-banner").hidden = false;

  // ---------- helpers ----------
  const topicById = (id) => TOPICS.find((t) => t.id === id);
  const stateOf = (topicId, cardId) => (progress[topicId] || {})[cardId];

  function counts(topic, now = Date.now()) {
    const c = { new: 0, learning: 0, reviewing: 0, mastered: 0, due: 0, total: topic.cards.length };
    topic.cards.forEach((card) => {
      const s = stateOf(topic.id, card.id);
      c[S.status(s)]++;
      if (S.isDue(s, now)) c.due++;
    });
    return c;
  }

  function bar(c) {
    const w = (n) => (100 * n) / c.total + "%";
    return `<div class="bar" role="img" aria-label="${c.mastered} mastered, ${c.reviewing} reviewing, ${c.learning} learning, ${c.new} new">
      <i class="m" style="width:${w(c.mastered)}"></i><i class="v" style="width:${w(c.reviewing)}"></i><i class="l" style="width:${w(c.learning)}"></i></div>`;
  }
  const legend = (c) => `<div class="legend">
      <span style="--c:var(--good)">${c.mastered} mastered</span>
      <span style="--c:var(--easy)">${c.reviewing} reviewing</span>
      <span style="--c:var(--hard)">${c.learning} learning</span>
      <span style="--c:var(--surface-2)">${c.new} new</span></div>`;

  function whenText(s, now = Date.now()) {
    const st = S.status(s);
    if (st === "new") return { text: "New", due: false };
    if (S.isDue(s, now)) return { text: "Due now", due: true };
    const days = Math.ceil((s.due - now) / S.DAY);
    return { text: st === "mastered" ? "Mastered" : days <= 1 ? "Review tomorrow" : `Review in ${days} d`, due: false };
  }

  function sessionLabel(due, fresh) {
    if (due && fresh) return `Study now: ${due} due + ${fresh} new`;
    if (due) return `Review ${due} due`;
    return fresh ? `Learn ${fresh} new` : "Nothing due";
  }

  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  function go(next) {
    view = next;
    render();
    window.scrollTo(0, 0);
  }

  // ---------- data ----------
  async function loadProgress() {
    await Promise.all(TOPICS.map(async (t) => {
      try { progress[t.id] = await Store.loadTopic(t.id); }
      catch (e) { progress[t.id] = progress[t.id] || {}; toast("Could not load your progress. Check your connection."); }
    }));
  }

  async function rate(topicId, cardId, rating) {
    const now = Date.now();
    const next = S.schedule(stateOf(topicId, cardId), rating, now);
    progress[topicId] = { ...(progress[topicId] || {}), [cardId]: next };
    try { await Store.saveCard(topicId, cardId, next); }
    catch (e) { toast("Not saved. Check your internet connection."); }
    return next;
  }

  // ---------- views ----------
  function viewLogin() {
    const preview = Store.mode === "preview";
    return `<section class="login">
      <div class="login-mark" aria-hidden="true">pV = nRT</div>
      <h1>${cfg.appName}</h1>
      <p>Notes for HKDSE Physics, one idea per card. Rate each card Again, Hard, Good or Easy, and the app tells you what to review and when.</p>
      ${loginError ? `<p class="error">${loginError}</p>` : ""}
      <button class="btn gbtn" id="signin" type="button">
        <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
        ${preview ? "Try the preview" : "Sign in with your school Google account"}
      </button>
      <p class="foot">${preview ? "Preview mode: no sign-in needed; progress stays on this device." : `Use your @${cfg.allowedDomain} account.`}</p>
    </section>`;
  }

  function viewHome() {
    const now = Date.now();
    const all = TOPICS.map((t) => ({ t, c: counts(t, now) }));
    const due = all.reduce((a, x) => a + x.c.due, 0);
    const fresh = all.reduce((a, x) => a + x.c.new, 0);
    const mastered = all.reduce((a, x) => a + x.c.mastered, 0);
    const first = (user.name || "").split(" ")[0];
    return `
      <div class="eyebrow">HKDSE Physics · Notes</div>
      <h1>Hi ${esc(first)}</h1>
      <section class="today" aria-labelledby="today-h">
        <h2 id="today-h">Today</h2>
        <div class="today-nums">
          <div class="num"><b>${due}</b><span>cards due</span></div>
          <div class="num"><b>${Math.min(fresh, cfg.newCardsPerSession)}</b><span>new to learn</span></div>
          <div class="num"><b>${mastered}</b><span>mastered</span></div>
        </div>
        <div class="row">
          <button class="btn" data-act="start-all" type="button" ${due + fresh === 0 ? "disabled" : ""}>${due + fresh ? sessionLabel(due, Math.min(fresh, cfg.newCardsPerSession)) : "All done for today"}</button>
        </div>
      </section>
      <section class="topic-list" aria-labelledby="topics-h">
        <h2 id="topics-h">Topics</h2>
        ${all.map(({ t, c }) => `
          <button class="topic" data-act="topic" data-topic="${t.id}" type="button">
            <div class="topic-head"><h3>${t.title}</h3><span class="pct">${c.mastered}/${c.total} mastered</span></div>
            <p>${t.blurb}</p>
            ${bar(c)}
            ${legend(c)}
          </button>`).join("")}
        <div class="soon" aria-label="Coming soon">${COMING_SOON.map((n) => `<span>${n} · soon</span>`).join("")}</div>
      </section>`;
  }

  function viewTopic() {
    const t = topicById(view.topic);
    const now = Date.now();
    const c = counts(t, now);
    const sections = t.sections.map((sec) => {
      const cards = t.cards.filter((x) => x.section === sec);
      return `<section class="section">
        <h2>${sec}</h2>
        <ul class="checklist">
          ${cards.map((card) => {
            const s = stateOf(t.id, card.id);
            const st = S.status(s);
            const w = whenText(s, now);
            return `<li><button class="item" data-act="card" data-topic="${t.id}" data-card="${card.id}" type="button">
              <span class="tick ${st}" aria-hidden="true">${st === "mastered" ? "✓" : ""}</span>
              <span class="item-title">${card.title}<span class="item-sub">${TAG_LABEL[card.tag]}${s ? " · last: " + RATING_LABEL[s.lastRating] : ""}</span></span>
              <span class="state ${w.due ? "due" : ""}">${w.text}</span>
            </button></li>`;
          }).join("")}
        </ul>
      </section>`;
    }).join("");
    return `
      <button class="btn-ghost back" data-act="home" type="button">← All topics</button>
      <div class="topic-top">
        <div class="eyebrow">${t.label}</div>
        <h1>${t.title}</h1>
        ${bar(c)}
        ${legend(c)}
        <div class="row">
          <button class="btn" data-act="start-topic" data-topic="${t.id}" type="button" ${c.due + c.new === 0 ? "disabled" : ""}>${sessionLabel(c.due, Math.min(c.new, cfg.newCardsPerSession))}</button>
          <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${t.cards[0].id}" type="button">Read from the start</button>
        </div>
      </div>
      ${sections}
      <div id="reset-area"><button class="btn-ghost" data-act="ask-reset" type="button">Reset my progress for this topic</button></div>`;
  }

  function noteHtml(card, opts = {}) {
    const block = (title, inner, cls = "block") => `<div class="${cls}"><h3>${title}</h3>${inner}</div>`;
    const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
    let h = `<div class="note-head">
        <div class="note-meta"><span class="tag ${card.tag}">${TAG_LABEL[card.tag]}</span><span>${card.section}</span></div>
        <h1>${card.title}</h1>
      </div>`;
    if (opts.showPrompt) h += `<div class="recall"><span class="eyebrow">Test yourself first</span><span>${card.prompt}</span></div>`;
    if (card.formula) h += `<div class="formula">${card.formula}</div>`;
    if (card.symbols) h += `<div class="scroll"><table><thead><tr><th>Symbol</th><th>Meaning</th><th>SI unit</th></tr></thead><tbody>
        ${card.symbols.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>`;
    if (card.table) h += `<div class="scroll"><table class="plain"><thead><tr>${card.table.head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>
        ${card.table.rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    if (card.points) h += block("Key points", list(card.points));
    if (card.diagram && window.Diagrams[card.diagram]) h += `<div class="figure">${window.Diagrams[card.diagram]()}</div>`;
    if (card.model) h += `<div class="model"><h3>Exam-style answer</h3><p><b>Q:</b> ${card.model.q}</p><p><b>A:</b> ${card.model.a}</p></div>`;
    if (card.traps) h += block("Exam traps", list(card.traps), "block traps");
    if (card.example) h += `<details class="example"><summary>Worked example: try it first</summary>
        <p class="q">${card.example.q}</p><ol>${card.example.steps.map((s) => `<li>${s}</li>`).join("")}</ol></details>`;
    return `<article class="note">${h}</article>`;
  }

  function rateBar(topicId, cardId) {
    const s = stateOf(topicId, cardId);
    const now = Date.now();
    return `<div class="rate" role="group" aria-label="How well do you know this card?">
      <div class="rate-q">How well do you know this?</div>
      <div class="rate-btns">
        ${S.RATINGS.map((r, i) => `<button class="rb ${r}" data-act="rate" data-rating="${r}" type="button" aria-keyshortcuts="${i + 1}">
          <b>${RATING_LABEL[r]}</b><small>${S.preview(s, r, now)}</small></button>`).join("")}
      </div>
    </div>`;
  }

  function viewCard() {
    const t = topicById(view.topic);
    const i = t.cards.findIndex((c) => c.id === view.card);
    const card = t.cards[i];
    const prev = t.cards[i - 1], next = t.cards[i + 1];
    return `
      <div class="session-top">
        <button class="btn-ghost back" data-act="topic" data-topic="${t.id}" type="button">← ${t.title}</button>
        <span class="session-count">${i + 1} / ${t.cards.length}</span>
      </div>
      ${noteHtml(card, { showPrompt: true })}
      <div class="pager">
        <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${prev ? prev.id : ""}" type="button" ${prev ? "" : "disabled"}>← Previous</button>
        <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${next ? next.id : ""}" type="button" ${next ? "" : "disabled"}>Next →</button>
      </div>
      ${rateBar(t.id, card.id)}`;
  }

  function buildSession(topicIds) {
    const now = Date.now();
    const due = [], fresh = [];
    topicIds.forEach((tid) => topicById(tid).cards.forEach((card) => {
      const s = stateOf(tid, card.id);
      if (!s) fresh.push({ topic: tid, card: card.id });
      else if (S.isDue(s, now)) due.push({ topic: tid, card: card.id, at: s.due });
    }));
    due.sort((a, b) => a.at - b.at);
    const queue = [...due, ...fresh.slice(0, cfg.newCardsPerSession)];
    return { queue, i: 0, revealed: false, tally: { again: 0, hard: 0, good: 0, easy: 0 }, repeats: {}, from: topicIds.length === 1 ? topicIds[0] : null };
  }

  function viewSession() {
    const item = session.queue[session.i];
    const t = topicById(item.topic);
    const card = t.cards.find((c) => c.id === item.card);
    const top = `<div class="session-top">
        <button class="btn-ghost back" data-act="end-session" type="button">← Stop</button>
        <span class="session-count">${session.i + 1} / ${session.queue.length}</span>
      </div>`;
    if (!session.revealed) {
      return `${top}
        <article class="note">
          <div class="note-meta"><span class="tag ${card.tag}">${TAG_LABEL[card.tag]}</span><span>${card.title}</span></div>
          <p class="prompt-big">${card.prompt}</p>
          <p class="foot">Answer in your head, or write it down. Then check the note.</p>
        </article>
        <button class="btn reveal" data-act="reveal" type="button">Show the note</button>`;
    }
    return `${top}${noteHtml(card)}${rateBar(item.topic, item.card)}`;
  }

  function viewDone() {
    const tl = session.tally;
    return `<section class="done">
      <div class="login-mark" aria-hidden="true">✓</div>
      <h1>Session complete</h1>
      <p>Again ${tl.again} · Hard ${tl.hard} · Good ${tl.good} · Easy ${tl.easy}</p>
      <p class="foot">Cards you found hard come back sooner. Come back tomorrow for your next review.</p>
      <div class="row">
        <button class="btn" data-act="home" type="button">Back to home</button>
        ${session.from ? `<button class="btn btn-line" data-act="topic" data-topic="${session.from}" type="button">See the checklist</button>` : ""}
      </div>
    </section>`;
  }

  function render() {
    $("topbar").hidden = !user;
    if (user) $("who-name").textContent = user.email;
    const v = view.name;
    $app.innerHTML =
      v === "loading" ? `<p class="foot">Loading…</p>` :
      v === "login" ? viewLogin() :
      v === "home" ? viewHome() :
      v === "topic" ? viewTopic() :
      v === "card" ? viewCard() :
      v === "session" ? viewSession() :
      v === "done" ? viewDone() : "";
  }

  let busy = false;
  async function rateFrom(el) {
    const rating = el.dataset.rating;
    el.classList.add("picked");
    if (view.name === "card") {
      const next = await rate(view.topic, view.card, rating);
      toast(rating === "again" ? "Saved. You'll see this again soon." : `Saved. Next review in ${next.interval === 1 ? "1 day" : next.interval + " days"}.`);
      const t = topicById(view.topic);
      const i = t.cards.findIndex((c) => c.id === view.card);
      return go(t.cards[i + 1] ? { name: "card", topic: t.id, card: t.cards[i + 1].id } : { name: "topic", topic: t.id });
    }
    if (view.name === "session") {
      const item = session.queue[session.i];
      await rate(item.topic, item.card, rating);
      session.tally[rating]++;
      const key = item.topic + "/" + item.card;
      if (rating === "again" && (session.repeats[key] || 0) < 2) {
        // show it again a few cards later in this session
        session.repeats[key] = (session.repeats[key] || 0) + 1;
        session.queue.splice(Math.min(session.i + 4, session.queue.length), 0, { topic: item.topic, card: item.card });
      }
      session.i++;
      session.revealed = false;
      return go(session.i < session.queue.length ? { name: "session" } : { name: "done" });
    }
  }

  // ---------- events ----------
  async function handle(act, el) {
    if (act === "home") return go({ name: "home" });
    if (act === "topic") return go({ name: "topic", topic: el.dataset.topic });
    if (act === "card") return el.dataset.card && go({ name: "card", topic: el.dataset.topic, card: el.dataset.card });
    if (act === "start-all" || act === "start-topic") {
      session = buildSession(act === "start-all" ? TOPICS.map((t) => t.id) : [el.dataset.topic]);
      return go(session.queue.length ? { name: "session" } : { name: "home" });
    }
    if (act === "reveal") { session.revealed = true; return go({ name: "session" }); }
    if (act === "end-session") return go(session.from ? { name: "topic", topic: session.from } : { name: "home" });
    if (act === "rate") {
      if (busy) return;
      busy = true;
      try { await rateFrom(el); } finally { busy = false; }
      return;
    }
    if (act === "ask-reset") {
      $("reset-area").innerHTML = `<div class="confirm"><p>Clear every rating for ${topicById(view.topic).title}? All cards go back to New. This cannot be undone.</p>
        <div class="row"><button class="btn btn-danger" data-act="do-reset" type="button">Clear my progress</button>
        <button class="btn btn-line" data-act="topic" data-topic="${view.topic}" type="button">Keep it</button></div></div>`;
      return;
    }
    if (act === "do-reset") {
      try { await Store.resetTopic(view.topic); progress[view.topic] = {}; toast("Progress cleared."); }
      catch (e) { toast("Could not clear progress. Check your connection."); }
      return go({ name: "topic", topic: view.topic });
    }
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el && !el.disabled) handle(el.dataset.act, el);
  });

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea")) return;
    if (view.name === "session" && !session.revealed && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      return handle("reveal");
    }
    const idx = ["1", "2", "3", "4"].indexOf(e.key);
    if (idx >= 0 && (view.name === "card" || (view.name === "session" && session.revealed))) {
      const btn = document.querySelector(`.rb.${S.RATINGS[idx]}`);
      if (btn) handle("rate", btn);
    }
  });

  $("brand").addEventListener("click", () => user && go({ name: "home" }));
  $("signout").addEventListener("click", () => Store.signOut());

  document.addEventListener("click", async (e) => {
    if (!e.target.closest("#signin")) return;
    loginError = "";
    try { await Store.signIn(); }
    catch (err) { loginError = "Sign-in failed (" + (err.code || err.message) + "). Please try again."; go({ name: "login" }); }
  });

  Store.onUser(async (u, err) => {
    user = u;
    if (!u) {
      loginError = err || "";
      return go({ name: "login" });
    }
    go({ name: "loading" });
    await loadProgress();
    go({ name: "home" });
  });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  render();
})();
