(function () {
  const cfg = window.APP_CONFIG;
  const S = window.SRS;
  const Store = window.Store;
  const TOPICS = window.TOPICS;
  const COMING_SOON = [];
  // Three buttons for students. They map onto the scheduler's ratings; "easy" is kept only so
  // older saved ratings still display (as Confident).
  const BUTTONS = [
    { rating: "again", label: "Again", hint: "I didn't know it" },
    { rating: "hard", label: "Not sure", hint: "I half knew it" },
    { rating: "good", label: "Confident", hint: "I knew it" }
  ];
  const RATING_LABEL = { again: "Again", hard: "Not sure", good: "Confident", easy: "Confident" };
  const STATUS_LABEL = { new: "New", learning: "Learning", reviewing: "Reviewing", mastered: "Mastered" };
  const KIND_LABEL = { formula: "Formula card", concept: "Question" };

  const $app = document.getElementById("app");
  const $ = (id) => document.getElementById(id);

  let user = null;
  let loginError = "";
  const progress = {};          // topicId -> { cardId: srs state }
  let view = { name: "loading" };
  let session = null;
  let profile = null;
  let activity = {};            // { "2026-11-04": cards rated that day }
  let firstLoginAt = 0;         // when this student first opened the app
  let welcomePending = false;   // show the First login badge after the first screen appears
  const dash = { sub: "all", fromCard: null, data: null, loading: false, error: "", cls: "all", topic: TOPICS[0].id, tab: "cards", sort: "class", dir: 1, query: "", student: null, card: null };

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
    try { activity = await Store.loadActivity(); } catch (e) { activity = activity || {}; }
  }

  // ---------- streak and badges ----------
  const streakNow = () => window.Streak.compute(activity, cfg.dailyGoal, Date.now());
  const badgesNow = () => window.Badges.evaluate(progress, activity, TOPICS, cfg.dailyGoal, Date.now(), { firstLogin: firstLoginAt });
  const FLAME = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 2.2c.6 3.2-1.9 4.6-1.9 7.4 0 1.3.9 2.1 1.9 2.1 1.4 0 2.1-1.2 1.8-3.1 2.6 1.7 4.2 4.4 4.2 6.9A6.4 6.4 0 0 1 12 21.8a6.4 6.4 0 0 1-6.4-6.4c0-5.4 5.6-7.9 6.8-13.2z"/></svg>`;

  const medal = (b, size = 64) => window.Art.medal(b, size);

  // Home-page journey map: Start → the units → the Level 4 flag (goal: 80% of all cards mastered).
  function journeyMap(all) {
    const stops = all.map(({ t, c }) => ({ id: t.id, title: t.title, pct: c.total ? c.mastered / c.total : 0, cleared: c.mastered >= Math.ceil(0.8 * c.total) }));
    const mastered = all.reduce((a, x) => a + x.c.mastered, 0), total = all.reduce((a, x) => a + x.c.total, 0);
    const overall = total ? Math.min(1, mastered / (0.8 * total)) : 0;
    const cleared = stops.filter((x) => x.cleared).length;
    return `<section class="journey-card" aria-labelledby="journey-h">
      <div class="bs-head"><h2 id="journey-h">Your road to Level 4</h2><span class="pct">${Math.round(overall * 100)}%</span></div>
      <p class="foot">Master 80% of a unit to clear its stop (${cleared} of ${stops.length} cleared). Reach the flag by mastering 80% of all cards. Tap a stop to study it.</p>
      <div class="journey-wrap">${window.Art.journey(stops, overall, "wide")}${window.Art.journey(stops, overall, "tall")}</div>
    </section>`;
  }

  // Pop-up for a reached daily goal or a new badge; queued so several show one after another.
  const popQueue = [];
  let popTimer = null;
  function celebrate(html) {
    popQueue.push(html);
    if (!popTimer) showNextPop();
  }
  function showNextPop() {
    const old = document.querySelector(".celebrate");
    if (old) old.remove();
    const html = popQueue.shift();
    if (!html) { popTimer = null; return; }
    const el = document.createElement("div");
    el.className = "celebrate";
    el.setAttribute("role", "status");
    el.innerHTML = `<div class="celebrate-card">${html}<small>Tap to close</small></div>`;
    el.addEventListener("click", () => { clearTimeout(popTimer); showNextPop(); });
    document.body.appendChild(el);
    popTimer = setTimeout(showNextPop, 3600);
  }

  function streakPanel() {
    const st = streakNow();
    const left = Math.max(0, st.goal - st.todayCount);
    const msg = st.todayDone ? (st.nextMilestone ? `Daily goal done. ${st.nextMilestone - st.current} more day${st.nextMilestone - st.current === 1 ? "" : "s"} to the ${st.nextMilestone}-day badge.` : "Daily goal done. See you tomorrow!")
      : st.atRisk ? `Review ${left} more card${left === 1 ? "" : "s"} today to keep your ${st.kept}-day streak.`
      : `Review ${left} card${left === 1 ? "" : "s"} today to start a streak.`;
    const stateLabel = { done: "goal reached", saved: "streak saver used", partial: "some cards", missed: "missed", none: "no study", today: "today" };
    return `<section class="streak-card${st.todayDone ? " lit" : ""}${st.atRisk ? " risk" : ""}" aria-label="Your streak">
      <div class="streak-main">
        <span class="flame big">${FLAME}</span>
        <div class="streak-num"><b>${st.current}</b><span>day streak</span></div>
        <div class="savers" title="Earn one for every 7 days in a row (up to ${window.Streak.MAX_SAVERS}). Used up automatically on a missed day.">
          <b>${st.savers}</b><span>streak saver${st.savers === 1 ? "" : "s"}</span></div>
      </div>
      <div class="week" role="list">${st.week.map((d) => `<span class="wd s-${d.state}" role="listitem" aria-label="${d.key}: ${stateLabel[d.state]}"><i></i><small>${d.label}</small></span>`).join("")}</div>
      <div class="goal"><div class="goalbar"><i style="width:${Math.min(100, (100 * st.todayCount) / st.goal)}%"></i></div><span>${Math.min(st.todayCount, st.goal)} / ${st.goal} cards today</span></div>
      <p class="streak-msg">${msg}</p>
    </section>`;
  }

  function badgeStrip() {
    const list = badgesNow();
    const earned = list.filter((b) => b.earned);
    const next = list.filter((b) => !b.earned).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
    return `<button class="badge-strip" data-act="badges" type="button">
      <div class="bs-head"><h2>Badges</h2><span class="pct">${earned.length} / ${list.length}</span></div>
      <div class="bs-row">${earned.slice(-6).map((b) => medal(b, 44)).join("") || `<span class="foot">No badges yet: your first one is close.</span>`}</div>
      ${next ? `<p class="foot">Next: <b>${next.title}</b> · ${next.value} / ${next.goal}</p>` : ""}
    </button>`;
  }

  function viewBadges() {
    const list = badgesNow();
    const st = streakNow();
    const cats = Object.keys(window.Badges.CAT_LABEL);
    return `
      <button class="btn-ghost back" data-act="home" type="button">← Home</button>
      <div class="eyebrow">Your collection</div>
      <h1>Badges</h1>
      <p class="foot">${list.filter((b) => b.earned).length} of ${list.length} collected · best streak ${st.best} day${st.best === 1 ? "" : "s"}</p>
      ${cats.map((cat) => {
        const items = list.filter((b) => b.cat === cat);
        if (!items.length) return "";
        return `<section class="section"><h2>${window.Badges.CAT_LABEL[cat]}</h2>
          <div class="badge-grid">${items.map((b) => `
            <div class="badge-tile${b.earned ? " earned" : ""}">
              ${medal(b)}
              <div class="bt-text"><b>${esc(b.title)}</b><span>${esc(b.desc)}</span>
                ${b.earned ? `<span class="bt-got">Collected</span>` : `<div class="goalbar small"><i style="width:${(100 * b.value) / b.goal}%"></i></div><span class="bt-prog">${b.value} / ${b.goal}</span>`}
              </div>
            </div>`).join("")}</div></section>`;
      }).join("")}`;
  }

  async function rate(topicId, cardId, rating, qcRight) {
    const now = Date.now();
    const next = S.schedule(stateOf(topicId, cardId), rating, now);
    if (qcRight != null) {
      const q = next.qc || { right: 0, wrong: 0 };
      next.qc = { right: q.right + (qcRight ? 1 : 0), wrong: q.wrong + (qcRight ? 0 : 1), last: qcRight };
    }
    const beforeStreak = streakNow();
    const beforeBadges = new Set(badgesNow().filter((b) => b.earned).map((b) => b.id));
    progress[topicId] = { ...(progress[topicId] || {}), [cardId]: next };
    const day = window.Streak.dayKey(now);
    activity = { ...activity, [day]: (activity[day] || 0) + 1 };
    try { await Promise.all([Store.saveCard(topicId, cardId, next), Store.bumpActivity(day)]); }
    catch (e) { toast("Not saved. Check your internet connection."); }
    const st = streakNow();
    if (st.todayDone && !beforeStreak.todayDone) {
      celebrate(`<span class="flame huge">${FLAME}</span><b class="cel-title">${st.current}-day streak!</b><span>Daily goal reached. Come back tomorrow to keep it going.</span>`);
    }
    badgesNow().filter((b) => b.earned && !beforeBadges.has(b.id)).forEach((b) =>
      celebrate(`${medal(b, 96)}<b class="cel-title">New badge: ${esc(b.title)}</b><span>${esc(b.desc)}</span>`));
    return next;
  }

  // ---------- views ----------
  function viewLogin() {
    const preview = Store.mode === "preview";
    return `<section class="login">
      <div class="login-mark" aria-hidden="true">pV = nRT</div>
      <h1>${cfg.appName}</h1>
      <p>HKDSE Physics flashcards, one idea per card. After each card, tap Again, Not sure or Confident, and the app tells you what to review and when.</p>
      ${loginError ? `<p class="error">${loginError}</p>` : ""}
      ${preview ? `<div class="row">
        <button class="btn" id="signin" data-role="student" type="button">Try as a student</button>
        <button class="btn btn-line" id="signin-teacher" data-role="teacher" type="button">Try as a teacher</button>
      </div>` : `<button class="btn gbtn" id="signin" type="button">
        <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
        Sign in with Google
      </button>`}
      <p class="foot">${preview ? "Preview mode: no sign-in needed; progress stays on this device. The teacher view shows a sample class." : `Students: use your @${cfg.allowedDomain} account. Teachers: use the account your administrator added.`}</p>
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
      ${profile ? `<p class="foot">${esc(profile.class)}${profile.homeroom ? " · " + esc(profile.homeroom) : ""}${profile.classNo ? ", no. " + esc(profile.classNo) : ""}${profile.fromRoster ? "" : ` · <button class="btn-ghost inline-btn" data-act="profile" type="button">Change</button>`}</p>` : ""}
      ${user.role === "student" ? streakPanel() : ""}
      ${user.role === "student" ? badgeStrip() : ""}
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
      ${journeyMap(all)}
      <section class="topic-list" aria-labelledby="topics-h">
        <h2 id="topics-h">Units</h2>
        ${all.map(({ t, c }) => `
          <button class="topic u-${t.id}" data-act="topic" data-topic="${t.id}" type="button">
            <span class="unit-icon" aria-hidden="true">${window.Art.icon(t.id, 40)}</span>
            <span class="topic-body">
              <span class="topic-head"><h3>${t.title}</h3><span class="pct">${c.mastered}/${c.total} mastered</span></span>
              <p>${t.blurb}</p>
              ${bar(c)}
              ${legend(c)}
            </span>
          </button>`).join("")}
        ${COMING_SOON.length ? `<div class="soon" aria-label="Coming soon">${COMING_SOON.map((n) => `<span>${n} · soon</span>`).join("")}</div>` : ""}
      </section>`;
  }

  // ---------- unit page: filter by topic, formula cards only ----------
  function filteredCards(t, f) {
    f = f || {};
    const sec = f.topic == null || f.topic === "all" ? null : t.sections[Number(f.topic)];
    return t.cards.filter((c) => (sec == null || c.section === sec) && (!f.formula || c.kind === "formula"));
  }

  function viewTopic() {
    const t = topicById(view.topic);
    const f = view.filter || (view.filter = { topic: "all", formula: false });
    const now = Date.now();
    const list = filteredCards(t, f);
    const c = counts({ ...t, cards: list }, now);
    const chip = (val, label, on) => `<button class="fchip${on ? " on" : ""}" data-act="filter-topic" data-val="${val}" type="button" aria-pressed="${on}">${label}</button>`;
    const sections = t.sections.filter((sec) => list.some((x) => x.section === sec)).map((sec) => {
      const cards = list.filter((x) => x.section === sec);
      return `<section class="section">
        <h2>${sec}</h2>
        <ul class="checklist">
          ${cards.map((card) => {
            const s = stateOf(t.id, card.id);
            const st = S.status(s);
            const w = whenText(s, now);
            return `<li><button class="item" data-act="card" data-topic="${t.id}" data-card="${card.id}" type="button">
              <span class="tick ${st}" aria-hidden="true">${st === "mastered" ? "✓" : ""}</span>
              <span class="item-title">${card.kind === "formula" ? `<span class="fml-inline">${card.formula}</span>` : card.title}<span class="item-sub">${card.zh}${card.kind === "formula" ? ` · ${card.given ? "GIVEN" : "NOT GIVEN"}` : ""}${s ? " · last: " + RATING_LABEL[s.lastRating] : ""}</span></span>
              <span class="state ${w.due ? "due" : ""}">${w.text}</span>
            </button></li>`;
          }).join("")}
        </ul>
      </section>`;
    }).join("");
    return `
      <button class="btn-ghost back" data-act="home" type="button">← All units</button>
      <div class="topic-top">
        <div class="eyebrow">${t.label}</div>
        <h1 class="unit-title u-${t.id}"><span class="unit-icon" aria-hidden="true">${window.Art.icon(t.id, 36)}</span>${t.title}</h1>
        <div class="fchips" role="group" aria-label="Filter by topic">
          ${chip("all", "All topics", f.topic === "all")}
          ${t.sections.map((sec, i) => chip(i, sec, String(f.topic) === String(i))).join("")}
        </div>
        <label class="ftoggle"><input type="checkbox" id="f-formula" data-filter="formula" ${f.formula ? "checked" : ""}> Formula cards only</label>
        ${bar(c)}
        ${legend(c)}
        <div class="row">
          <button class="btn" data-act="start-topic" data-topic="${t.id}" type="button" ${c.due + c.new === 0 ? "disabled" : ""}>${c.due + c.new ? sessionLabel(c.due, Math.min(c.new, cfg.newCardsPerSession)) : "Nothing due here"}</button>
          <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${list[0] ? list[0].id : ""}" type="button" ${list.length ? "" : "disabled"}>Go through ${list.length} card${list.length === 1 ? "" : "s"}</button>
        </div>
      </div>
      ${sections || `<p class="empty">No cards match these filters.</p>`}
      <div id="reset-area"><button class="btn-ghost" data-act="ask-reset" type="button">Reset my progress for this unit</button></div>`;
  }

  // ---------- one flashcard: question side, then answer side ----------
  // Each drawing gets its own ids so arrowheads keep working when several are on the page.
  let figCount = 0;
  function uniqueIds(svg) {
    const p = "f" + (++figCount) + "-";
    return svg.replace(/id="([\w-]+)"/g, `id="${p}$1"`).replace(/url\(#([\w-]+)\)/g, `url(#${p}$1)`);
  }
  // Question-side drawing: remove answer parts, as described in the export's README.
  const frontCache = {};
  function frontSvg(card) {
    if (frontCache[card.id] != null) return frontCache[card.id];
    if (!card.svg) return (frontCache[card.id] = "");
    const doc = new DOMParser().parseFromString(card.svg, "image/svg+xml");
    const root = doc.documentElement;
    if (root.nodeName !== "svg") return (frontCache[card.id] = "");
    root.querySelectorAll("text").forEach((el) => {
      const cls = el.getAttribute("class") || "";
      if (cls.includes("keep")) return;
      const t = el.textContent.trim(), coloured = /\blb[argp]\b/.test(cls);
      if ((coloured && t.length > 3) || t.length > 12) el.remove();
    });
    root.querySelectorAll(".ans").forEach((el) => el.remove());
    return (frontCache[card.id] = new XMLSerializer().serializeToString(root));
  }

  function quickCheck(card, face) {
    const q = card.qc;
    const picked = face.picked;
    const done = picked != null;
    return `<div class="qc">
      <span class="eyebrow">Quick check</span>
      <p class="qc-q">${q.prompt}</p>
      <div class="qc-opts">${q.options.map((o, i) => {
        const cls = !done ? "" : i === q.answer ? " right" : i === picked ? " wrong" : " dim";
        return `<button class="qc-opt${cls}" data-act="qc" data-i="${i}" type="button" ${done ? "disabled" : ""}>${o}${done && i === q.answer ? ' <span aria-label="correct answer">✓</span>' : done && i === picked ? ' <span aria-label="your answer">✗</span>' : ""}</button>`;
      }).join("")}</div>
      ${done ? `<p class="qc-fb ${picked === q.answer ? "ok" : "no"}" role="status">${picked === q.answer ? "✓ Correct!" : "✗ Not quite."} Show the answer to see why.</p>` : ""}
    </div>`;
  }

  function formulaBox(card) {
    if (card.kind !== "formula") return "";
    return `<div class="fbox">
      <div class="frow"><div class="formula">${card.formula}</div>
        <span class="badge ${card.given ? "given" : "notgiven"}">${card.given ? "GIVEN on the formula sheet" : "NOT GIVEN: memorise"}</span></div>
      <div class="scroll"><table><thead><tr><th>Symbol</th><th>Meaning</th><th>SI unit</th></tr></thead><tbody>
        ${card.symbols.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
    </div>`;
  }

  function flashcard(t, card, face) {
    const meta = `<div class="note-meta"><span class="tag k-${card.kind}">${KIND_LABEL[card.kind]}</span><span>${t.title} · ${card.section}</span></div>`;
    if (!face.revealed) {
      const fig = frontSvg(card);
      return `<article class="note fc">
        ${meta}
        <p class="prompt-big">${card.question}</p>
        ${fig ? `<div class="fc-fig">${uniqueIds(fig)}</div>` : ""}
        ${quickCheck(card, face)}
      </article>
      <div class="actionbar"><button class="btn reveal" data-act="reveal" type="button">Show the answer</button></div>`;
    }
    const q = card.qc;
    const picked = face.picked;
    return `<article class="note fc back">
      ${meta}
      <p class="fc-q-small">${card.question}</p>
      ${card.zh ? `<p class="zh" lang="zh-HK">${card.zh}</p>` : ""}
      ${formulaBox(card)}
      <p class="fc-a">${card.answer}</p>
      ${card.svg ? `<div class="fc-fig">${uniqueIds(card.svg)}</div>` : ""}
      <div class="model qc-back">
        <h3>Quick check</h3>
        <p>${q.prompt}</p>
        <p><b>Answer:</b> ${q.options[q.answer]}${picked == null ? "" : picked === q.answer ? ` <span class="ok">(you got it right)</span>` : ` <span class="no">(you chose: ${q.options[picked]})</span>`}</p>
        <p>${q.explanation}</p>
      </div>
    </article>`;
  }

  function rateBar(topicId, cardId) {
    const s = stateOf(topicId, cardId);
    const now = Date.now();
    return `<div class="actionbar rate" role="group" aria-label="How well did you know this card?">
      <div class="rate-btns">
        ${BUTTONS.map((b, i) => `<button class="rb ${b.rating}" data-act="rate" data-rating="${b.rating}" type="button" aria-keyshortcuts="${i + 1}">
          <b>${b.label}</b><small><span class="hint">${b.hint} · </span>${S.preview(s, b.rating, now)}</small></button>`).join("")}
      </div>
    </div>`;
  }

  function viewCard() {
    const t = topicById(view.topic);
    const list = filteredCards(t, view.filter);
    const cards = list.some((c) => c.id === view.card) ? list : t.cards;
    const i = cards.findIndex((c) => c.id === view.card);
    const card = cards[i];
    const prev = cards[i - 1], next = cards[i + 1];
    const face = view.face || (view.face = { revealed: false, picked: null });
    return `
      <div class="session-top">
        <button class="btn-ghost back" data-act="topic" data-topic="${t.id}" type="button">← ${t.title}</button>
        <span class="session-count">${i + 1} / ${cards.length}</span>
      </div>
      ${flashcard(t, card, face)}
      <div class="pager">
        <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${prev ? prev.id : ""}" type="button" ${prev ? "" : "disabled"}>← Previous</button>
        <button class="btn btn-line" data-act="card" data-topic="${t.id}" data-card="${next ? next.id : ""}" type="button" ${next ? "" : "disabled"}>Next →</button>
      </div>
      ${face.revealed ? rateBar(t.id, card.id) : ""}`;
  }

  function buildSession(topicIds, filter) {
    const now = Date.now();
    const due = [], fresh = [];
    topicIds.forEach((tid) => filteredCards(topicById(tid), filter).forEach((card) => {
      const s = stateOf(tid, card.id);
      if (!s) fresh.push({ topic: tid, card: card.id });
      else if (S.isDue(s, now)) due.push({ topic: tid, card: card.id, at: s.due });
    }));
    due.sort((a, b) => a.at - b.at);
    const queue = [...due, ...fresh.slice(0, cfg.newCardsPerSession)];
    return { queue, i: 0, face: { revealed: false, picked: null }, tally: { again: 0, hard: 0, good: 0 }, qc: { right: 0, total: 0 }, repeats: {}, from: topicIds.length === 1 ? topicIds[0] : null };
  }

  function viewSession() {
    const item = session.queue[session.i];
    const t = topicById(item.topic);
    const card = t.cards.find((c) => c.id === item.card);
    return `<div class="session-top">
        <button class="btn-ghost back" data-act="end-session" type="button">← Stop</button>
        <span class="session-count">${session.i + 1} / ${session.queue.length}</span>
      </div>
      ${flashcard(t, card, session.face)}
      ${session.face.revealed ? rateBar(item.topic, item.card) : ""}`;
  }

  function viewDone() {
    const tl = session.tally;
    return `<section class="done">
      <div class="login-mark" aria-hidden="true">✓</div>
      <h1>Session complete</h1>
      <p>Again ${tl.again} · Not sure ${tl.hard} · Confident ${tl.good}</p>
      ${session.qc.total ? `<p>Quick checks: ${session.qc.right} / ${session.qc.total} correct</p>` : ""}
      <p class="foot">Cards you found hard come back sooner. Come back tomorrow for your next review.</p>
      ${(() => { const st = streakNow(); return `<p class="done-streak"><span class="flame${st.todayDone ? " lit" : ""}">${FLAME}</span> ${st.current}-day streak${st.todayDone ? "" : ` · ${st.goal - st.todayCount} more card${st.goal - st.todayCount === 1 ? "" : "s"} for today's goal`}</p>`; })()}
      <div class="row">
        <button class="btn" data-act="home" type="button">Back to home</button>
        ${session.from ? `<button class="btn btn-line" data-act="topic" data-topic="${session.from}" type="button">Back to ${topicById(session.from).title}</button>` : ""}
      </div>
    </section>`;
  }

  function viewProfile() {
    const p = profile || {};
    return `<section class="login">
      <div class="eyebrow">One-time setup</div>
      <h1>Which physics group are you in?</h1>
      <p>Your teacher uses this to see how your class is doing.</p>
      <form id="profile-form" class="profile-form">
        <label class="field"><span>Physics group</span>
          <select id="p-class" required>
            <option value="">Choose…</option>
            ${cfg.classes.map((c) => `<option${p.class === c ? " selected" : ""}>${c}</option>`).join("")}
          </select></label>
        <label class="field"><span>Class number</span>
          <input id="p-no" type="number" inputmode="numeric" min="1" max="45" required value="${p.classNo || ""}"></label>
        <button class="btn" type="submit">Save and continue</button>
      </form>
    </section>`;
  }

  async function loadDash() {
    dash.loading = true; dash.error = "";
    render();
    try { dash.data = window.Dashboard.prepare(await Store.loadClassData()); }
    catch (e) { dash.error = "Could not load class data (" + (e.code || e.message) + "). Check that your email is in the teacher list in firestore.rules, then try again."; }
    dash.loading = false;
    render();
  }

  function render() {
    $("topbar").hidden = !user;
    $("teacher-nav").hidden = !(user && user.role === "teacher");
    document.querySelectorAll("#teacher-nav [data-act]").forEach((b) => b.classList.toggle("on", (b.dataset.act === "dash") === (view.name === "dash")));
    if (user) $("who-name").textContent = user.email;
    const chip = $("streak-chip");
    chip.hidden = !user || user.role === "teacher" || ["login", "profile", "not-listed", "loading"].includes(view.name);
    if (!chip.hidden) {
      const st = streakNow();
      chip.className = "streak-chip" + (st.todayDone ? " lit" : "") + (st.atRisk ? " risk" : "");
      chip.innerHTML = `<span class="flame">${FLAME}</span><b>${st.current}</b>`;
      chip.setAttribute("aria-label", `${st.current}-day streak. Open badges.`);
    }
    const v = view.name;
    $app.classList.toggle("wide", v === "dash");
    $app.classList.toggle("cardview", v === "card" || v === "session");
    document.querySelector(".topbar-in").classList.toggle("cardview", v === "card" || v === "session");
    document.querySelector(".topbar-in").classList.toggle("wide", v === "dash");
    $app.innerHTML =
      v === "loading" ? `<p class="foot">Loading…</p>` :
      v === "login" ? viewLogin() :
      v === "profile" ? viewProfile() :
      v === "not-listed" ? `<section class="login"><h1>You're not on the physics student list</h1>
        <p>${esc(user.email)} is not on this year's list, so you can't use the app yet. If you take physics, ask your teacher to add you, then sign in again.</p>
        <p class="foot">Signed in with the wrong account? Use Sign out at the top.</p></section>` :
      v === "dash" ? window.Dashboard.html(dash) :
      v === "home" ? viewHome() :
      v === "topic" ? viewTopic() :
      v === "card" ? viewCard() :
      v === "session" ? viewSession() :
      v === "done" ? viewDone() :
      v === "badges" ? viewBadges() : "";
    if (v === "home") window.Art.placeMarkers($app);
  }

  async function handleDash(act, el) {
    const keepScroll = act === "d-tab" || act === "d-sort";
    if (act === "d-tab") dash.tab = el.dataset.tab;
    if (act === "d-sort") {
      dash.dir = dash.sort === el.dataset.key ? -dash.dir : (["class", "name"].includes(el.dataset.key) ? 1 : -1);
      dash.sort = el.dataset.key;
    }
    if (act === "d-student") { dash.fromCard = dash.card; dash.student = el.dataset.uid; dash.card = null; }
    if (act === "d-card") { dash.card = el.dataset.card; dash.student = null; }
    if (act === "d-back") {
      // from a student opened via a card, go back to that card; otherwise to the overview
      if (dash.student && dash.fromCard) { dash.student = null; dash.card = dash.fromCard; dash.fromCard = null; }
      else { dash.student = dash.card = null; }
    }
    if (act === "d-refresh") return loadDash();
    if (act === "d-roster") {
      dash.rosterView = { loading: true };
      go({ name: "dash" });
      return Store.loadRoster()
        .then((list) => { dash.rosterView = { current: list }; })
        .catch((e) => { dash.rosterView = { current: [], error: "Could not load the current list (" + (e.code || e.message) + ")." }; })
        .then(render);
    }
    if (act === "d-roster-close") { dash.rosterView = null; return go({ name: "dash" }); }
    if (act === "d-roster-cancel") { dash.rosterView = { current: dash.rosterView.current }; return render(); }
    if (act === "d-roster-save") {
      const rv = dash.rosterView;
      rv.saving = true; render();
      try {
        await Store.saveRoster(rv.parsed.entries);
        toast(`Student list saved: ${rv.parsed.entries.length} students.`);
        dash.rosterView = null;
        go({ name: "dash" });
        return loadDash();
      } catch (e) {
        rv.saving = false;
        rv.error = "Could not save the list (" + (e.code || e.message) + "). Check that your email is in the teacher list in firestore.rules.";
        return render();
      }
    }
    if (act === "d-csv") return downloadCsv();
    if (keepScroll) render(); else go({ name: "dash" });
  }

  function downloadCsv() {
    const blob = new Blob([window.Dashboard.csv(dash)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${dash.topic}-${dash.cls === "all" ? "all-classes" : dash.cls}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  let busy = false;
  // true / false once the quick check was answered, null if it was skipped
  const qcResult = (card, face) => (face && face.picked != null ? face.picked === card.qc.answer : null);

  async function rateFrom(el) {
    const rating = el.dataset.rating;
    el.classList.add("picked");
    if (view.name === "card") {
      const t = topicById(view.topic);
      const card = t.cards.find((c) => c.id === view.card);
      const next = await rate(view.topic, view.card, rating, qcResult(card, view.face));
      toast(rating === "again" ? "Saved. You'll see this again soon." : `Saved. Next review in ${next.interval === 1 ? "1 day" : next.interval + " days"}.`);
      const list = filteredCards(t, view.filter);
      const i = list.findIndex((c) => c.id === view.card);
      return go(list[i + 1] ? { name: "card", topic: t.id, card: list[i + 1].id, filter: view.filter } : { name: "topic", topic: t.id, filter: view.filter });
    }
    if (view.name === "session") {
      const item = session.queue[session.i];
      const card = topicById(item.topic).cards.find((c) => c.id === item.card);
      const qcRight = qcResult(card, session.face);
      await rate(item.topic, item.card, rating, qcRight);
      session.tally[rating]++;
      if (qcRight != null) { session.qc.total++; if (qcRight) session.qc.right++; }
      const key = item.topic + "/" + item.card;
      if (rating === "again" && (session.repeats[key] || 0) < 2) {
        // show it again a few cards later in this session
        session.repeats[key] = (session.repeats[key] || 0) + 1;
        session.queue.splice(Math.min(session.i + 4, session.queue.length), 0, { topic: item.topic, card: item.card });
      }
      session.i++;
      session.face = { revealed: false, picked: null };
      return go(session.i < session.queue.length ? { name: "session" } : { name: "done" });
    }
  }

  // ---------- events ----------
  async function handle(act, el) {
    if (act === "home") {
      if (user.role === "teacher" && !progress[TOPICS[0].id]) await loadProgress();
      return go({ name: "home" });
    }
    if (act === "profile") return go({ name: "profile" });
    if (act === "badges") return go({ name: "badges" });
    if (act === "dash") { dash.student = dash.card = null; go({ name: "dash" }); return dash.data ? null : loadDash(); }
    if (act.startsWith("d-")) return handleDash(act, el);
    // the unit page's filters are kept while moving between it and its cards
    const keepFilter = (topic) => (view.topic === topic ? view.filter : null);
    if (act === "topic") return go({ name: "topic", topic: el.dataset.topic, filter: keepFilter(el.dataset.topic) });
    if (act === "card") return el.dataset.card && go({ name: "card", topic: el.dataset.topic, card: el.dataset.card, filter: keepFilter(el.dataset.topic) });
    if (act === "filter-topic") { view.filter.topic = el.dataset.val; return render(); }
    if (act === "start-all" || act === "start-topic") {
      session = act === "start-all" ? buildSession(TOPICS.map((t) => t.id)) : buildSession([el.dataset.topic], view.filter);
      if (!session.queue.length) return;
      return go({ name: "session" });
    }
    if (act === "qc") {
      const face = view.name === "session" ? session.face : view.face;
      if (face.picked == null) face.picked = Number(el.dataset.i);
      return render();
    }
    if (act === "reveal") {
      (view.name === "session" ? session.face : view.face).revealed = true;
      return go(view);
    }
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
    const face = view.name === "session" ? session.face : view.name === "card" ? view.face : null;
    if (!face) return;
    if (!face.revealed && (e.key === " " || e.key === "Enter") && !e.target.closest("button")) {
      e.preventDefault();
      return handle("reveal");
    }
    const idx = ["1", "2", "3"].indexOf(e.key);
    if (idx >= 0 && face.revealed) {
      const btn = document.querySelector(`.rb.${BUTTONS[idx].rating}`);
      if (btn) handle("rate", btn);
    }
  });

  // Swipe left / right on a card to go to the next / previous card (iPad and phone).
  let touch = null;
  document.addEventListener("touchstart", (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (view.name !== "card" || e.touches.length !== 1 || (el && el.closest(".fchips, .scroll, input, select"))) { touch = null; return; }
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!touch || view.name !== "card") return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    const quick = Date.now() - touch.t < 600;
    touch = null;
    if (!quick || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const btn = document.querySelectorAll(".pager [data-act=card]")[dx < 0 ? 1 : 0];
    if (btn && !btn.disabled) handle("card", btn);
  }, { passive: true });

  $("brand").addEventListener("click", () => user && go({ name: "home" }));
  $("signout").addEventListener("click", () => Store.signOut());

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("#signin, #signin-teacher");
    if (!btn) return;
    loginError = "";
    try { await Store.signIn(btn.dataset.role); }
    catch (err) { loginError = "Sign-in failed (" + (err.code || err.message) + "). Please try again."; go({ name: "login" }); }
  });

  Store.onUser(async (u, err) => {
    user = u;
    if (!u) {
      // forget the previous person's data (shared iPads)
      Object.keys(progress).forEach((k) => delete progress[k]);
      profile = null; session = null; activity = {}; firstLoginAt = 0; welcomePending = false;
      Object.assign(dash, { sub: "all", data: null, error: "", cls: "all", query: "", student: null, card: null, fromCard: null, rosterView: null });
      loginError = err || "";
      return go({ name: "login" });
    }
    go({ name: "loading" });
    if (u.role === "teacher") {
      go({ name: "dash" });
      return loadDash();
    }
    let roster = { entry: null, rosterExists: false };
    try { roster = await Store.getRosterEntry(); } catch (e) { /* offline: fall back to the saved profile */ }
    if (roster.entry) {
      const r = roster.entry;
      profile = { class: r.group || r.class, homeroom: r.class || "", classNo: r.classNo || 0, fromRoster: true };
      Store.saveProfile({ class: profile.class, homeroom: profile.homeroom, classNo: profile.classNo }).catch(() => {});
    } else if (roster.rosterExists) {
      return go({ name: "not-listed" });
    } else {
      try { profile = await Store.getProfile(); } catch (e) { profile = null; }
    }
    await loadProgress();
    try {
      const fl = await Store.firstLogin();
      firstLoginAt = fl.at;
      welcomePending = fl.first;
    } catch (e) { firstLoginAt = Date.now(); }
    go(profile ? { name: "home" } : { name: "profile" });
    if (profile) showWelcome();
  });

  // Welcome pop-up with the First login badge (once per student, the first time they open the app).
  function showWelcome() {
    if (!welcomePending) return;
    welcomePending = false;
    const b = badgesNow().find((x) => x.id === "first-login");
    celebrate(`${medal(b, 96)}<b class="cel-title">Welcome! Your first badge</b><span>You earned <b>First login</b> just by opening the app. ${badgesNow().length - 1} more to collect.</span>
      <button class="btn" data-act="badges" type="button">See my badges</button>`);
  }

  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "profile-form") return;
    e.preventDefault();
    const p = { class: $("p-class").value, classNo: parseInt($("p-no").value, 10) || 0 };
    try { await Store.saveProfile(p); profile = p; go({ name: "home" }); showWelcome(); }
    catch (err) { toast("Could not save. Check your internet connection."); }
  });

  document.addEventListener("change", (e) => {
    if (e.target.dataset && e.target.dataset.filter === "formula" && view.filter) { view.filter.formula = e.target.checked; render(); }
  });

  document.addEventListener("change", async (e) => {
    if (e.target.id !== "roster-file" || !e.target.files[0]) return;
    const file = e.target.files[0];
    const rv = dash.rosterView;
    rv.error = ""; rv.parsed = null; rv.fileName = file.name;
    try { rv.parsed = await window.Dashboard.parseFile(file, cfg.allowedDomain); }
    catch (err) { rv.error = err.message; }
    render();
  });

  // Dashboard filters
  document.addEventListener("input", (e) => {
    const k = e.target.dataset && e.target.dataset.input;
    if (!k) return;
    dash[k] = e.target.value;
    if (k === "topic") dash.sub = "all";
    const id = e.target.id, pos = e.target.selectionStart;
    render();
    const again = $(id);
    if (again) { again.focus(); if (pos != null && again.setSelectionRange) try { again.setSelectionRange(pos, pos); } catch (err) {} }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr.click, svg [role=button][data-act]")) {
      e.preventDefault();
      handle(e.target.dataset.act, e.target);
    }
  });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  render();
})();
