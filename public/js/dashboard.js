// Teacher dashboard: class overview, hardest cards, per-student and per-card detail.
// app.js owns the state object and calls Dashboard.html(state) to render.
(function () {
  const S = window.SRS;
  // Students see three buttons; older "easy" ratings count as Confident.
  const RATING_LABEL = { again: "Again", hard: "Not sure", good: "Confident", easy: "Confident" };
  const rk = (r) => (r === "easy" ? "good" : r);
  // the four answer groups (SRS.group): correct/incorrect × confident/hesitant
  const GLABEL = { cc: "Correct and confident", ch: "Correct with hesitation", ic: "Incorrect but confident", ih: "Incorrect and hesitant" };
  const GSHORT = { cc: "Knew it", ch: "Correct, unsure", ic: "Misconception", ih: "Gap" };
  const STATUS_LABEL = { new: "Not started", learning: "Learning", reviewing: "Reviewing", mastered: "Mastered" };
  const WEEK = 7 * S.DAY;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const strip = (html) => String(html).replace(/<[^>]+>/g, "");
  const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0);
  function startOfToday(now) { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function ago(t, now) {
    if (!t) return "Never";
    const days = Math.floor((startOfToday(now) - startOfToday(t)) / S.DAY);
    return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days + " days ago";
  }

  // ---------- student list (roster) merge ----------
  // Every roster student appears, signed in or not. Signed-in users not on the list are kept and flagged.
  function prepare(raw) {
    const roster = raw.roster || [];
    const byEmail = {};
    raw.students.forEach((u) => { byEmail[(u.email || "").toLowerCase()] = u; });
    const out = roster.map((r) => {
      const u = byEmail[r.email];
      delete byEmail[r.email];
      return {
        uid: u ? u.uid : "email:" + r.email, email: r.email, firstLogin: u ? u.firstLogin : 0, name: r.nameEn || r.email, nameZh: r.nameZh || "",
        class: r.group || r.class || "", homeroom: r.class || "", classNo: r.classNo || 0, studentId: r.studentId || "",
        lastActive: u ? u.lastActive : 0, progress: u ? u.progress : {}, activity: u ? u.activity || {} : {}, signedIn: !!u, onRoster: true,
        xpTotal: u ? u.xpTotal || 0 : 0, xpDays: u ? u.xpDays || {} : {}, boss: u ? u.boss || {} : {}
      };
    });
    Object.values(byEmail).forEach((u) => out.push({
      ...u, nameZh: "", homeroom: "", studentId: "", signedIn: true,
      onRoster: !roster.length, class: roster.length ? "Not on list" : u.class
    }));
    return { students: out, rosterCount: roster.length, sample: raw.sample, preview: raw.preview };
  }

  // The unit chosen in the dashboard, narrowed to one topic when a topic is chosen.
  function scopeOf(state) {
    const t = window.TOPICS.find((x) => x.id === state.topic) || window.TOPICS[0];
    const sec = t.sections[Number(state.sub)];
    if (state.sub == null || state.sub === "all" || sec == null) return t;
    return { ...t, sections: [sec], cards: t.cards.filter((c) => c.section === sec) };
  }
  const qcText = (right, wrong) => (right + wrong ? pct(right, right + wrong) + "%" : "–");

  // ---------- numbers ----------
  function studentStats(st, topic, now) {
    const cards = (st.progress || {})[topic.id] || {};
    const c = { g: { cc: 0, ch: 0, ic: 0, ih: 0 }, new: 0, learning: 0, reviewing: 0, mastered: 0, overdue: 0, ratings7: 0, again7: 0, last: st.lastActive || 0 };
    const today = startOfToday(now);
    topic.cards.forEach((card) => {
      const s = cards[card.id];
      c[S.status(s)]++;
      if (!s) return;
      c.g[S.group(s) || "ih"]++;
      if (s.due < today) c.overdue++;
      c.last = Math.max(c.last, s.last || 0);
      (s.history || []).forEach((h) => {
        if (h.t > now - WEEK) { c.ratings7++; if (h.r === "again") c.again7++; }
      });
    });
    c.total = topic.cards.length;
    c.started = c.total - c.new;
    c.pct = pct(c.mastered, c.total);
    return c;
  }

  function cardStats(students, topic) {
    return topic.cards.map((card, index) => {
      const d = { cc: 0, ch: 0, ic: 0, ih: 0, none: 0, mastered: 0, againTotal: 0, qcRight: 0, qcWrong: 0 };
      students.forEach((st) => {
        const s = ((st.progress || {})[topic.id] || {})[card.id];
        if (!s) { d.none++; return; }
        d[S.group(s) || "ih"]++;
        if (S.status(s) === "mastered") d.mastered++;
        d.againTotal += (s.history || []).filter((h) => h.r === "again").length;
        if (s.qc) { d.qcRight += s.qc.right; d.qcWrong += s.qc.wrong; }
      });
      d.started = students.length - d.none;
      d.wrong = d.ic + d.ih;
      d.struggle = d.started ? d.wrong / d.started : 0;
      return { card, index, d };
    });
  }

  function filtered(state) {
    const q = (state.query || "").trim().toLowerCase();
    return state.data.students.filter((s) =>
      (state.cls === "all" || s.class === state.cls) &&
      (!q || [s.name, s.nameZh, s.email, s.studentId].some((v) => String(v || "").toLowerCase().includes(q))));
  }

  // ---------- pieces ----------
  function ratingBar(d, total) {
    const w = (n) => (total ? (100 * n) / total : 0) + "%";
    return `<div class="rbar" role="img" aria-label="Latest results: ${d.ic} incorrect but confident, ${d.ih} incorrect and hesitant, ${d.ch} correct with hesitation, ${d.cc} correct and confident, ${d.none} not answered">
      <i style="width:${w(d.ic)};background:var(--again)"></i><i style="width:${w(d.ih)};background:var(--cold)"></i><i style="width:${w(d.ch)};background:var(--hard)"></i><i style="width:${w(d.cc)};background:var(--good)"></i></div>`;
  }
  const ratingLegend = `<div class="legend">
      <span style="--c:var(--again)">Incorrect but confident</span><span style="--c:var(--cold)">Incorrect and hesitant</span>
      <span style="--c:var(--hard)">Correct with hesitation</span><span style="--c:var(--good)">Correct and confident</span><span style="--c:var(--surface-2)">Not answered</span></div>`;
  const tile = (value, label, sub = "") => `<div class="tile"><b>${value}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</div>`;
  const chip = (status) => `<span class="chip ${status}">${STATUS_LABEL[status]}</span>`;

  function filters(state) {
    const classes = [...new Set(state.data.students.map((s) => s.class).filter(Boolean))].sort();
    return `<div class="filters">
      <label class="field"><span>Group</span>
        <select id="d-class" data-input="cls">
          <option value="all"${state.cls === "all" ? " selected" : ""}>All groups</option>
          ${classes.map((c) => `<option value="${esc(c)}"${state.cls === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
        </select></label>
      ${window.TOPICS.length > 1 ? `<label class="field"><span>Unit</span>
        <select id="d-topic" data-input="topic">${window.TOPICS.map((t) => `<option value="${t.id}"${state.topic === t.id ? " selected" : ""}>${t.title}</option>`).join("")}</select></label>` : ""}
      <label class="field"><span>Topic</span>
        <select id="d-sub" data-input="sub">
          <option value="all"${!state.sub || state.sub === "all" ? " selected" : ""}>All topics</option>
          ${(window.TOPICS.find((t) => t.id === state.topic) || window.TOPICS[0]).sections.map((sec, i) => `<option value="${i}"${String(state.sub) === String(i) ? " selected" : ""}>${sec}</option>`).join("")}
        </select></label>
      <label class="field grow"><span>Find a student</span>
        <input id="d-query" data-input="query" type="search" placeholder="Name, email or student ID" value="${esc(state.query)}"></label>
      <div class="filter-btns">
        <button class="btn btn-line" data-act="d-refresh" type="button">Refresh</button>
        <button class="btn btn-line" data-act="d-csv" type="button">Download CSV</button>
        <button class="btn btn-line" data-act="d-roster" type="button">Student list</button>
      </div>
    </div>`;
  }

  // when the student first signed in (0 = never): a roster student who never signed in has no First login badge
  const xpThisWeek = (st, now) => window.Game.weekDays(now).reduce((a, d) => a + ((st.xpDays || {})[d] || 0), 0);
  const signedInAt = (st) => (st.signedIn === false ? 0 : st.firstLogin || st.lastActive || 1);
  const FLAME = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 2.2c.6 3.2-1.9 4.6-1.9 7.4 0 1.3.9 2.1 1.9 2.1 1.4 0 2.1-1.2 1.8-3.1 2.6 1.7 4.2 4.4 4.2 6.9A6.4 6.4 0 0 1 12 21.8a6.4 6.4 0 0 1-6.4-6.4c0-5.4 5.6-7.9 6.8-13.2z"/></svg>`;

  // ---------- views ----------
  function overview(state) {
    const topic = scopeOf(state);
    const now = Date.now();
    const list = filtered(state);
    const goal = (window.APP_CONFIG && window.APP_CONFIG.dailyGoal) || 5;
    const rows = list.map((st) => ({
      st, c: studentStats(st, topic, now),
      streak: window.Streak.compute(st.activity, goal, now),
      badges: window.Badges.evaluate(st.progress, st.activity, window.TOPICS, goal, now, { firstLogin: signedInAt(st), boss: st.boss }).filter((b) => b.earned).length,
      lv: window.Game.level(st.xpTotal), xpWeek: xpThisWeek(st, now)
    }));
    const onStreak = rows.filter((r) => r.streak.current >= 3).length;
    const active = rows.filter((r) => r.c.last > now - WEEK).length;
    const notStarted = rows.filter((r) => r.c.started === 0).length;
    const signedIn = rows.filter((r) => r.st.signedIn !== false).length;
    const offList = rows.filter((r) => r.st.class === "Not on list").length;
    const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.c.pct, 0) / rows.length) : 0;
    const ratings7 = rows.reduce((a, r) => a + r.c.ratings7, 0);

    const head = `
      <div class="eyebrow">Teacher · ${esc(topic.title)}</div>
      <h1>Class dashboard</h1>
      ${state.data.sample ? `<p class="sample-note">Sample data: these are made-up students so you can see how the dashboard works. Upload your student list (Student list button) or connect Firebase to see real students.</p>` : ""}
      ${!state.data.sample && !state.data.rosterCount ? `<p class="sample-note">No student list uploaded yet. Upload one (Student list button) to see every student, including those who have not signed in.</p>` : ""}
      ${state.data.preview && state.data.rosterCount ? `<p class="sample-note">Preview mode: your student list is saved in this browser only. Once the app is connected to Firebase, upload it again from the live site.</p>` : ""}
      ${offList ? `<p class="sample-note">${offList} signed-in account${offList > 1 ? "s are" : " is"} not on the student list (group "Not on list").</p>` : ""}
      ${filters(state)}
      ${weekPanel(state)}
      <section class="tiles" aria-label="Summary">
        ${tile(rows.length, "students", `${signedIn} signed in · ${active} active in the last 7 days`)}
        ${tile(avg + "%", "average cards mastered", `${topic.cards.length} cards in this topic`)}
        ${tile(ratings7, "ratings in the last 7 days")}
        ${tile(onStreak, "on a 3+ day streak", `daily goal: ${goal} cards`)}
        ${tile(amendList(state).filter((a) => a.status === "pending").length, "amendments to check", "students' corrections of mistakes")}
        ${tile(notStarted, "not started yet", rows.length - signedIn ? `${rows.length - signedIn} never signed in` : notStarted ? "Remind them to start" : "Everyone has started")}
      </section>
      <div class="tabs" role="tablist">
        <button class="tab${state.tab === "cards" ? " on" : ""}" role="tab" aria-selected="${state.tab === "cards"}" data-act="d-tab" data-tab="cards" type="button">Hardest cards</button>
        <button class="tab${state.tab === "students" ? " on" : ""}" role="tab" aria-selected="${state.tab === "students"}" data-act="d-tab" data-tab="students" type="button">Students</button>
        <button class="tab${state.tab === "amend" ? " on" : ""}" role="tab" aria-selected="${state.tab === "amend"}" data-act="d-tab" data-tab="amend" type="button">Amendments${amendList(state).filter((a) => a.status === "pending").length ? ` <span class="tab-badge">${amendList(state).filter((a) => a.status === "pending").length}</span>` : ""}</button>
      </div>`;

    if (!rows.length) return head + `<p class="empty">No students match. Upload the student list, or students appear here after they sign in for the first time.</p>`;
    if (state.tab === "amend") return head + amendTab(state);
    return head + (state.tab === "cards" ? cardsTab(list, topic) : studentsTab(rows, state));
  }

  function weekPanel(state) {
    const cfg = window.APP_CONFIG;
    const groups = [...new Set(state.data.students.map((s) => s.class).filter((g) => g && g !== "Not on list"))].sort();
    if (!groups.length) return "";
    const w = state.week || { focus: {}, goal: {} }, ch = state.challenge || {};
    const from = new Date(window.Game.weekStart(Date.now())).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return `<details class="week-panel"${state.weekOpen ? " open" : ""}>
      <summary><b>This week</b> (from Mon ${from}): focus units and class-challenge goals</summary>
      <p class="foot">The focus unit becomes each group's second weekly quest ("Review 25 cards in …"). Leave it on Auto to let the app pick each student's weakest unit. The goal is the XP the whole group aims for together.</p>
      <div class="scroll"><table class="dtable">
        <thead><tr><th>Group</th><th>Focus unit</th><th class="n">XP goal</th><th class="w-bar">This week so far</th></tr></thead>
        <tbody>${groups.map((g, i) => {
          const goal = (w.goal || {})[g] || cfg.classGoal, xp = (ch[g] || {}).xp || 0;
          return `<tr><td><b>${esc(g)}</b></td>
            <td><select id="wk-focus-${i}" data-group="${esc(g)}" class="wk-focus"><option value="">Auto (weakest unit)</option>
              ${window.TOPICS.map((t) => `<option value="${t.id}"${(w.focus || {})[g] === t.id ? " selected" : ""}>${t.title}</option>`).join("")}</select></td>
            <td class="n"><input id="wk-goal-${i}" data-group="${esc(g)}" class="wk-goal" type="number" min="100" step="100" inputmode="numeric" value="${goal}"></td>
            <td class="w-bar"><div class="mbar"><div class="bar"><i class="m" style="width:${Math.min(100, (100 * xp) / goal).toFixed(1)}%"></i></div><span>${xp.toLocaleString("en")} XP</span></div></td></tr>`;
        }).join("")}</tbody></table></div>
      <div class="row"><button class="btn" data-act="d-week-save" type="button">Save this week's settings</button>${state.weekSaved ? `<span class="ok">Saved.</span>` : ""}</div>
    </details>`;
  }

  // ---------- amendments (students' corrections) ----------
  const CARD_BY_ID = {};
  window.TOPICS.forEach((t) => t.cards.forEach((c) => { CARD_BY_ID[c.id] = { t, card: c }; }));
  // amendments of the students in view (group filter and search), with the student attached
  function amendList(state) {
    const byUid = {};
    filtered(state).forEach((st) => { byUid[st.uid] = st; });
    return (state.amend || []).filter((a) => byUid[a.uid] && CARD_BY_ID[a.cardId]).map((a) => ({ ...a, st: byUid[a.uid], ...CARD_BY_ID[a.cardId] }));
  }
  function amendTab(state) {
    const all = amendList(state);
    const f = state.amendFilter || "pending";
    const list = all.filter((a) => a.status === f).sort((a, b) => (f === "pending" ? a.at - b.at : b.at - a.at));
    const n = (k) => all.filter((a) => a.status === k).length;
    const chipBtn = (k, label) => `<button class="fchip${f === k ? " on" : ""}" data-act="d-amend-filter" data-f="${k}" type="button">${label} (${n(k)})</button>`;
    return `<section class="dash-sec">
      <p class="foot">When a student answers a card wrongly, they write a correction in their own words after trying again. Mark each one <b>OK</b>, or <b>Redo</b> with a note: the student sees your note and redoes it. Oldest first.</p>
      <div class="fchips">${chipBtn("pending", "To check")}${chipBtn("redo", "Sent back")}${chipBtn("ok", "Checked")}</div>
      ${list.length ? `<div class="amend-list">${list.map((a, i) => `
        <article class="amend-item">
          <div class="ai-head"><b>${esc(a.st.name)} ${esc(a.st.nameZh || "")}</b><span class="foot">${esc(a.st.class || "")} · ${ago(a.at, Date.now())}</span></div>
          <div class="ai-card"><span class="gl g-${a.group}">${GLABEL[a.group] || ""}</span> · ${a.t.title} · <b>${a.card.title}</b></div>
          <p class="foot">Quick check: ${a.card.qc.prompt} <b>${a.card.qc.options[a.card.qc.answer]}</b> · on retry: ${a.retryOk ? `<span class="ok">right</span>` : `<span class="warn">still wrong</span>`}</p>
          <blockquote class="ai-text">${esc(a.text)}</blockquote>
          ${a.note ? `<p class="foot">Your note: ${esc(a.note)}</p>` : ""}
          <div class="ai-actions">
            <input id="amend-note-${i}" type="text" maxlength="300" placeholder="Note to the student (optional)" value="${esc(a.status === "pending" ? "" : a.note || "")}">
            <button class="btn btn-line" data-act="d-amend" data-status="redo" data-uid="${esc(a.uid)}" data-card="${a.cardId}" data-i="${i}" type="button">Redo</button>
            <button class="btn" data-act="d-amend" data-status="ok" data-uid="${esc(a.uid)}" data-card="${a.cardId}" data-i="${i}" type="button">OK</button>
          </div>
        </article>`).join("")}</div>` : `<p class="empty">${f === "pending" ? "Nothing to check right now." : "None."}</p>`}
    </section>`;
  }

  function cardsTab(list, topic) {
    const stats = cardStats(list, topic).sort((a, b) => b.d.struggle - a.d.struggle || b.d.ic - a.d.ic);
    return `<section class="dash-sec">
      <p class="foot">Each student's latest answer to each card. Sorted by the share answered wrongly. <b>Misconceptions</b> are students who were confident but wrong: re-teach these first. Tap a card to see who is in each group.</p>
      ${ratingLegend}
      <div class="scroll"><table class="dtable">
        <thead><tr><th>Card</th><th class="w-bar">Latest results (${list.length} students)</th><th class="n">Wrong</th><th class="n">Misconceptions</th><th class="n">Correct but unsure</th><th class="n">Mastered</th></tr></thead>
        <tbody>${stats.map(({ card, d }) => `
          <tr class="click" data-act="d-card" data-card="${card.id}" tabindex="0">
            <td><b>${card.title}</b><small>${card.section}</small></td>
            <td class="w-bar">${ratingBar(d, list.length)}</td>
            <td class="n ${d.struggle >= 0.4 ? "warn" : ""}">${d.started ? pct(d.wrong, d.started) + "%" : "–"}</td>
            <td class="n ${d.ic >= 2 ? "warn" : ""}">${d.ic}</td>
            <td class="n">${d.ch}</td>
            <td class="n">${pct(d.mastered, list.length)}%</td>
          </tr>`).join("")}</tbody>
      </table></div>
    </section>`;
  }

  function studentsTab(rows, state) {
    const key = state.sort || "class";
    const dir = state.dir || 1;
    const val = {
      class: (r) => (r.st.class || "~") + (r.st.homeroom || "") + String(r.st.classNo || 99).padStart(3, "0"),
      name: (r) => (r.st.name || "").toLowerCase(),
      mastered: (r) => r.c.mastered, learning: (r) => r.c.learning, misc: (r) => r.c.g.ic, overdue: (r) => r.c.overdue,
      ratings7: (r) => r.c.ratings7, last: (r) => r.c.last,
      streak: (r) => r.streak.current * 1000 + r.streak.best, badges: (r) => r.badges, level: (r) => r.st.xpTotal || 0
    }[key];
    rows.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);
    const th = (k, label, cls = "") => `<th class="${cls}"><button class="sort${key === k ? " on" : ""}" data-act="d-sort" data-key="${k}" type="button">${label}${key === k ? (dir > 0 ? " ↑" : " ↓") : ""}</button></th>`;
    return `<section class="dash-sec">
      <p class="foot">"Learning" = cards not yet answered correctly and confidently. "Misconceptions" = cards answered wrongly while confident. "Overdue" = reviews they have not done. Streak in red = it ends unless they study today. Tap a student for card-by-card detail.</p>
      <div class="scroll"><table class="dtable">
        <thead><tr>${th("class", "Group")}${th("name", "Name")}${th("mastered", "Mastered", "w-bar")}${th("learning", "Learning", "n")}${th("misc", "Misconceptions", "n")}${th("overdue", "Overdue", "n")}${th("ratings7", "Ratings (7 days)", "n")}${th("level", "Level", "n")}${th("streak", "Streak", "n")}${th("badges", "Badges", "n")}${th("last", "Last active")}</tr></thead>
        <tbody>${rows.map(({ st, c, streak, badges, lv, xpWeek }) => `
          <tr class="click" data-act="d-student" data-uid="${esc(st.uid)}" tabindex="0">
            <td class="nowrap">${esc(st.class || "–")}<small>${esc(st.homeroom)}${st.classNo ? " (" + st.classNo + ")" : ""}</small></td>
            <td><b>${esc(st.name)}</b> ${esc(st.nameZh)}<small>${esc(st.email)}</small></td>
            <td class="w-bar"><div class="mbar"><div class="bar"><i class="m" style="width:${c.pct}%"></i><i class="v" style="width:${pct(c.reviewing, c.total)}%"></i><i class="l" style="width:${pct(c.learning, c.total)}%"></i></div><span>${c.mastered}/${c.total}</span></div></td>
            <td class="n ${c.learning >= 5 ? "warn" : ""}">${c.learning}</td>
            <td class="n ${c.g.ic >= 3 ? "warn" : ""}">${c.g.ic}</td>
            <td class="n ${c.overdue >= 5 ? "warn" : ""}">${c.overdue}</td>
            <td class="n">${c.ratings7}</td>
            <td class="n" title="${(st.xpTotal || 0).toLocaleString("en")} XP in total · ${xpWeek} XP this week">${st.signedIn === false ? "–" : lv.level}</td>
            <td class="n${streak.atRisk ? " warn" : ""}" title="best ${streak.best}">${streak.current ? `<span class="flame sm${streak.todayDone ? " lit" : ""}">${FLAME}</span>${streak.current}` : "–"}</td>
            <td class="n">${badges}</td>
            <td class="nowrap ${c.last < Date.now() - WEEK ? "warn" : ""}">${st.signedIn === false ? "Not signed in" : ago(c.last, Date.now())}</td>
          </tr>`).join("")}</tbody>
      </table></div>
    </section>`;
  }

  function studentView(state) {
    const st = state.data.students.find((s) => s.uid === state.student);
    if (!st) return `<button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button><p class="empty">Student not found.</p>`;
    const topic = scopeOf(state);
    const now = Date.now();
    const c = studentStats(st, topic, now);
    const cards = (st.progress || {})[topic.id] || {};
    return `
      <button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button>
      <div class="eyebrow">${esc(st.class || "No group")}${st.homeroom ? " · " + esc(st.homeroom) : ""}${st.classNo ? " · No. " + st.classNo : ""} · ${esc(topic.title)}</div>
      <h1>${esc(st.name)} ${esc(st.nameZh)}</h1>
      <p class="foot">${esc(st.email)}${st.studentId ? " · " + esc(st.studentId) : ""} · ${st.signedIn === false ? "has not signed in yet" : "last active " + ago(c.last, now).toLowerCase()}</p>
      <section class="tiles">
        ${(() => { const g = (window.APP_CONFIG && window.APP_CONFIG.dailyGoal) || 5; const sk = window.Streak.compute(st.activity, g, now);
          const nb = window.Badges.evaluate(st.progress, st.activity, window.TOPICS, g, now, { firstLogin: signedInAt(st), boss: st.boss }).filter((b) => b.earned).length;
          const lv = window.Game.level(st.xpTotal); const bw = Object.values(st.boss || {}).filter((b) => b && b.wonAt).length;
          return tile("Level " + lv.level, lv.title, `${(st.xpTotal || 0).toLocaleString("en")} XP · ${xpThisWeek(st, now)} this week · ${bw} boss${bw === 1 ? "" : "es"} beaten`)
            + tile(sk.current + " day" + (sk.current === 1 ? "" : "s"), "current streak", `best ${sk.best} · ${nb} badges`); })()}
        ${tile(c.mastered + "/" + c.total, "cards mastered")}
        ${tile(c.g.ic, "misconceptions", "answered wrongly while confident")}
        ${tile(c.g.ch, "correct but unsure", `${c.g.ih} gaps (wrong and unsure)`)}
        ${tile(c.overdue, "reviews overdue")}
        ${tile(c.ratings7, "ratings in the last 7 days")}
      </section>
      ${topic.sections.map((sec) => `
        <section class="dash-sec">
          <h2>${sec}</h2>
          <div class="scroll"><table class="dtable cols">
            <thead><tr><th>Card</th><th>Status</th><th>Last result</th><th class="n">Times rated</th><th class="n">Quick check</th><th>Next review</th></tr></thead>
            <tbody>${topic.cards.filter((x) => x.section === sec).map((card) => {
              const s = cards[card.id];
              const hist = (s && s.history) || [];
              return `<tr>
                <td><b>${card.title}</b></td>
                <td>${chip(S.status(s))}</td>
                <td>${s ? `<span class="gl g-${S.group(s) || "ih"}">${GSHORT[S.group(s) || "ih"]}</span> <small class="inline">${ago(s.last, now).toLowerCase()}</small>` : "–"}</td>
                <td class="n">${hist.length}</td>
                <td class="n ${s && s.qc && s.qc.last === false ? "warn" : ""}">${s && s.qc ? `${s.qc.right}/${s.qc.right + s.qc.wrong}` : "–"}</td>
                <td class="nowrap">${!s ? "–" : s.due < startOfToday(now) ? `<span class="warn">Overdue</span>` : S.isDue(s, now) ? "Today" : new Date(s.due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
              </tr>`;
            }).join("")}</tbody>
          </table></div>
        </section>`).join("")}`;
  }

  function cardView(state) {
    const topic = scopeOf(state);
    const card = topic.cards.find((c) => c.id === state.card);
    const list = filtered(state);
    const { d } = cardStats(list, topic).find((x) => x.card.id === card.id);
    const groups = { ic: [], ih: [], ch: [], cc: [], none: [] };
    list.forEach((st) => {
      const s = ((st.progress || {})[topic.id] || {})[card.id];
      groups[s ? S.group(s) || "ih" : "none"].push(st);
    });
    const label = { ...GLABEL, none: "Not answered yet" };
    return `
      <button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button>
      <div class="eyebrow">${esc(card.section)}${state.cls !== "all" ? " · " + esc(state.cls) : ""}</div>
      <h1>${card.title}</h1>
      <p class="foot">Quick check: ${card.qc.prompt} (${card.qc.options[card.qc.answer]}) · ${qcText(d.qcRight, d.qcWrong)} right so far</p>
      ${ratingBar(d, list.length)}
      ${ratingLegend}
      <div class="groups">${["ic", "ih", "ch", "cc", "none"].map((g) => `
        <section class="group">
          <h3><span class="gl g-${g}">${label[g]}</span> <span class="count">${groups[g].length}</span></h3>
          ${groups[g].length ? `<ul>${groups[g].sort((a, b) => (a.class + a.homeroom + String(a.classNo).padStart(3, "0")).localeCompare(b.class + b.homeroom + String(b.classNo).padStart(3, "0")))
            .map((st) => `<li><button class="link" data-act="d-student" data-uid="${esc(st.uid)}" type="button">${esc(st.name)} ${esc(st.nameZh)} <small class="inline">${esc(st.class)}${st.homeroom ? " " + esc(st.homeroom) : ""}${st.classNo ? " (" + st.classNo + ")" : ""}</small></button></li>`).join("")}</ul>` : `<p class="foot">None</p>`}
        </section>`).join("")}</div>`;
  }

  // ---------- student list upload ----------
  const FIELDS = {
    email: ["email", "emailaddress", "schoolemail", "studentemail"],
    nameEn: ["englishname", "nameenglish", "name", "studentname", "fullname"],
    nameZh: ["chinesename", "namechinese", "中文姓名", "姓名"],
    group: ["group", "physicsgroup", "phygroup", "subjectgroup", "physicsclass"],
    form: ["form", "level"],
    class: ["class", "homeroom", "classname"],
    classNo: ["classnumber", "classno", "no", "number"],
    studentId: ["studentid", "sid", "id", "studentno"]
  };
  const norm = (v) => String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, "");

  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, fail) => {
      const sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      sc.onload = () => ok(window.XLSX);
      sc.onerror = () => fail(new Error("Could not load the spreadsheet reader. Check your internet connection."));
      document.head.appendChild(sc);
    });
  }

  // Reads every sheet, finds the header row (the one with an Email column), merges duplicates by email.
  async function parseFile(file, domain) {
    const X = await loadXLSX();
    // CSV: read as UTF-8 text so Chinese names survive (Excel files carry their own encoding)
    const wb = /\.csv$/i.test(file.name)
      ? X.read((await file.text()).replace(/^\uFEFF/, ""), { type: "string" })
      : X.read(await file.arrayBuffer(), { type: "array" });
    const byEmail = new Map();
    const problems = [];
    let sheetsUsed = 0;
    wb.SheetNames.forEach((name) => {
      const rows = X.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "", raw: false });
      const hi = rows.slice(0, 15).findIndex((r) => r.some((c) => FIELDS.email.includes(norm(c))));
      if (hi < 0) return;
      sheetsUsed++;
      const head = rows[hi].map(norm);
      const col = {};
      Object.entries(FIELDS).forEach(([k, names]) => { const i = head.findIndex((h) => names.includes(h)); if (i >= 0) col[k] = i; });
      rows.slice(hi + 1).forEach((r, i) => {
        const get = (k) => (col[k] == null ? "" : String(r[col[k]] == null ? "" : r[col[k]]).trim());
        if (r.every((c) => String(c).trim() === "")) return;
        const email = get("email").toLowerCase();
        const where = `${name} row ${hi + i + 2}`;
        if (!email) { problems.push(`${where}: no email, skipped`); return; }
        if (!/^[^@\s]+@[^@\s]+$/.test(email)) { problems.push(`${where}: "${email}" is not an email, skipped`); return; }
        if (domain && !email.endsWith("@" + domain)) problems.push(`${where}: ${email} is not a @${domain} account (kept, but this student cannot sign in)`);
        const entry = {
          email, nameEn: get("nameEn"), nameZh: get("nameZh"), group: get("group") || get("class"),
          form: get("form"), class: get("class"), classNo: parseInt(get("classNo"), 10) || 0, studentId: get("studentId")
        };
        const prev = byEmail.get(email);
        if (prev && (prev.group !== entry.group)) problems.push(`${where}: ${email} is also listed in ${prev.group}; kept ${prev.group}`);
        if (!prev) byEmail.set(email, entry);
      });
    });
    if (!sheetsUsed) throw new Error("No sheet has an Email column. The first rows of the sheet must include a header row with Email.");
    return { entries: [...byEmail.values()], problems, sheetsUsed };
  }

  function rosterView(state) {
    const r = state.rosterView;
    const groupsOf = (list) => Object.entries(list.reduce((a, e) => ((a[e.group || "(no group)"] = (a[e.group || "(no group)"] || 0) + 1), a), {})).sort();
    const top = `<button class="btn-ghost back" data-act="d-roster-close" type="button">← Class dashboard</button>
      <div class="eyebrow">Teacher</div>
      <h1>Student list</h1>`;
    if (r.loading) return top + `<p class="foot">Loading…</p>`;
    const current = r.current || [];
    const currentBlock = current.length
      ? `<p>The current list has <b>${current.length} students</b>: ${groupsOf(current).map(([g, n]) => `${esc(g)} (${n})`).join(", ")}.</p>`
      : `<p>No student list uploaded yet.</p>`;
    const help = `<section class="dash-sec">
        ${currentBlock}
        <p class="foot">Upload an Excel (.xlsx) or CSV file with a header row. Needed: <b>Email</b>. Also read if present: Group, Form, Class, Class Number, English Name, Chinese Name, Student ID. Every sheet is read, and a student listed on several sheets is counted once. Uploading replaces the whole list.</p>
        <p class="foot">Students on the list get their group, class and number automatically. Once a list exists, school accounts that are not on it cannot use the app.</p>
        <label class="btn upload-btn" for="roster-file">Choose a file</label>
        <input id="roster-file" type="file" accept=".xlsx,.xls,.csv" hidden>
        ${r.error ? `<p class="error">${esc(r.error)}</p>` : ""}
      </section>`;
    if (!r.parsed) return top + help;
    const p = r.parsed;
    return top + help + `<section class="dash-sec check">
        <h2>Check before saving: ${esc(r.fileName)}</h2>
        <p><b>${p.entries.length} students</b> found: ${groupsOf(p.entries).map(([g, n]) => `${esc(g)} (${n})`).join(", ")}.</p>
        ${current.length ? `<p class="foot">Compared with the current list: ${p.entries.filter((e) => !current.some((c) => c.email === e.email)).length} new, ${current.filter((c) => !p.entries.some((e) => e.email === c.email)).length} removed.</p>` : ""}
        ${p.problems.length ? `<div class="traps"><h3>${p.problems.length} thing${p.problems.length > 1 ? "s" : ""} to check</h3><ul>${p.problems.slice(0, 12).map((x) => `<li>${esc(x)}</li>`).join("")}${p.problems.length > 12 ? `<li>…and ${p.problems.length - 12} more</li>` : ""}</ul></div>` : `<p class="ok">No problems found.</p>`}
        <div class="scroll"><table class="dtable">
          <thead><tr><th>Group</th><th>Class</th><th class="n">No.</th><th>English name</th><th>Chinese name</th><th>Email</th></tr></thead>
          <tbody>${p.entries.slice(0, 8).map((e) => `<tr><td>${esc(e.group)}</td><td>${esc(e.class)}</td><td class="n">${e.classNo || ""}</td><td>${esc(e.nameEn)}</td><td>${esc(e.nameZh)}</td><td>${esc(e.email)}</td></tr>`).join("")}
          ${p.entries.length > 8 ? `<tr><td colspan="6" class="foot">…and ${p.entries.length - 8} more</td></tr>` : ""}</tbody>
        </table></div>
        <div class="row">
          <button class="btn" data-act="d-roster-save" type="button" ${p.entries.length ? "" : "disabled"} ${r.saving ? "disabled" : ""}>${r.saving ? "Saving…" : `Replace the student list (${p.entries.length} students)`}</button>
          <button class="btn btn-line" data-act="d-roster-cancel" type="button">Cancel</button>
        </div>
      </section>`;
  }

  function html(state) {
    if (state.loading || (!state.data && !state.error)) return `<p class="foot">Loading class data…</p>`;
    if (state.error) return `<h1>Class dashboard</h1><p class="error">${esc(state.error)}</p><button class="btn" data-act="d-refresh" type="button">Try again</button>`;
    if (state.rosterView) return rosterView(state);
    if (state.student) return studentView(state);
    if (state.card) return cardView(state);
    return overview(state);
  }

  // ---------- CSV export ----------
  function csv(state) {
    const topic = scopeOf(state);
    const now = Date.now();
    const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const head = ["Group", "Class", "No", "English name", "Chinese name", "Student ID", "Email", "Signed in", "Mastered", "Reviewing", "Learning", "Not started", "Correct and confident", "Correct with hesitation", "Incorrect but confident", "Incorrect and hesitant", "Overdue", "Ratings last 7 days", "Streak", "Best streak", "Badges", "Level", "XP total", "XP this week", "Bosses beaten", "Last active",
      ...topic.cards.map((c) => c.id)];
    const rows = filtered(state).map((st) => {
      const c = studentStats(st, topic, now);
      const cards = (st.progress || {})[topic.id] || {};
      return [st.class, st.homeroom || "", st.classNo || "", st.name, st.nameZh || "", st.studentId || "", st.email, st.signedIn === false ? "No" : "Yes", c.mastered, c.reviewing, c.learning, c.new, c.g.cc, c.g.ch, c.g.ic, c.g.ih, c.overdue, c.ratings7,
        ...(() => { const g = (window.APP_CONFIG && window.APP_CONFIG.dailyGoal) || 5; const sk = window.Streak.compute(st.activity, g, now);
          return [sk.current, sk.best, window.Badges.evaluate(st.progress, st.activity, window.TOPICS, g, now, { firstLogin: signedInAt(st), boss: st.boss }).filter((b) => b.earned).length,
            window.Game.level(st.xpTotal).level, st.xpTotal || 0, xpThisWeek(st, now), Object.values(st.boss || {}).filter((b) => b && b.wonAt).length]; })(),
        c.last ? new Date(c.last).toISOString().slice(0, 10) : "",
        ...topic.cards.map((card) => (cards[card.id] ? GLABEL[S.group(cards[card.id]) || "ih"] : ""))];
    });
    return "﻿" + [head, ...rows].map((r) => r.map(q).join(",")).join("\r\n");
  }

  window.Dashboard = { html, csv, prepare, parseFile, studentStats, cardStats };
})();
