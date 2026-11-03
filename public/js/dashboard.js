// Teacher dashboard: class overview, hardest cards, per-student and per-card detail.
// app.js owns the state object and calls Dashboard.html(state) to render.
(function () {
  const S = window.SRS;
  const RATING_LABEL = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };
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

  // ---------- numbers ----------
  function studentStats(st, topic, now) {
    const cards = (st.progress || {})[topic.id] || {};
    const c = { new: 0, learning: 0, reviewing: 0, mastered: 0, overdue: 0, ratings7: 0, again7: 0, last: st.lastActive || 0 };
    const today = startOfToday(now);
    topic.cards.forEach((card) => {
      const s = cards[card.id];
      c[S.status(s)]++;
      if (!s) return;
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
      const d = { again: 0, hard: 0, good: 0, easy: 0, none: 0, mastered: 0, againTotal: 0 };
      students.forEach((st) => {
        const s = ((st.progress || {})[topic.id] || {})[card.id];
        if (!s) { d.none++; return; }
        d[s.lastRating]++;
        if (S.status(s) === "mastered") d.mastered++;
        d.againTotal += (s.history || []).filter((h) => h.r === "again").length;
      });
      d.started = students.length - d.none;
      d.struggle = d.started ? (d.again + d.hard) / d.started : 0;
      return { card, index, d };
    });
  }

  function filtered(state) {
    const q = (state.query || "").trim().toLowerCase();
    return state.data.students.filter((s) =>
      (state.cls === "all" || s.class === state.cls) &&
      (!q || (s.name || "").toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q)));
  }

  // ---------- pieces ----------
  function ratingBar(d, total) {
    const w = (n) => (total ? (100 * n) / total : 0) + "%";
    return `<div class="rbar" role="img" aria-label="Latest ratings: ${d.again} Again, ${d.hard} Hard, ${d.good} Good, ${d.easy} Easy, ${d.none} not rated">
      <i style="width:${w(d.again)};background:var(--again)"></i><i style="width:${w(d.hard)};background:var(--hard)"></i><i style="width:${w(d.good)};background:var(--good)"></i><i style="width:${w(d.easy)};background:var(--easy)"></i></div>`;
  }
  const ratingLegend = `<div class="legend">
      <span style="--c:var(--again)">Again</span><span style="--c:var(--hard)">Hard</span>
      <span style="--c:var(--good)">Good</span><span style="--c:var(--easy)">Easy</span><span style="--c:var(--surface-2)">Not rated yet</span></div>`;
  const tile = (value, label, sub = "") => `<div class="tile"><b>${value}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</div>`;
  const chip = (status) => `<span class="chip ${status}">${STATUS_LABEL[status]}</span>`;

  function filters(state) {
    const classes = [...new Set(state.data.students.map((s) => s.class).filter(Boolean))].sort();
    return `<div class="filters">
      <label class="field"><span>Class</span>
        <select id="d-class" data-input="cls">
          <option value="all"${state.cls === "all" ? " selected" : ""}>All classes</option>
          ${classes.map((c) => `<option value="${esc(c)}"${state.cls === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
        </select></label>
      ${window.TOPICS.length > 1 ? `<label class="field"><span>Topic</span>
        <select id="d-topic" data-input="topic">${window.TOPICS.map((t) => `<option value="${t.id}"${state.topic === t.id ? " selected" : ""}>${t.title}</option>`).join("")}</select></label>` : ""}
      <label class="field grow"><span>Find a student</span>
        <input id="d-query" data-input="query" type="search" placeholder="Name or email" value="${esc(state.query)}"></label>
      <div class="filter-btns">
        <button class="btn btn-line" data-act="d-refresh" type="button">Refresh</button>
        <button class="btn btn-line" data-act="d-csv" type="button">Download CSV</button>
      </div>
    </div>`;
  }

  // ---------- views ----------
  function overview(state) {
    const topic = window.TOPICS.find((t) => t.id === state.topic);
    const now = Date.now();
    const list = filtered(state);
    const rows = list.map((st) => ({ st, c: studentStats(st, topic, now) }));
    const active = rows.filter((r) => r.c.last > now - WEEK).length;
    const notStarted = rows.filter((r) => r.c.started === 0).length;
    const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.c.pct, 0) / rows.length) : 0;
    const ratings7 = rows.reduce((a, r) => a + r.c.ratings7, 0);

    const head = `
      <div class="eyebrow">Teacher · ${esc(topic.title)}</div>
      <h1>Class dashboard</h1>
      ${state.data.sample ? `<p class="sample-note">Sample data: these are made-up students so you can see how the dashboard works. Real students appear here once the app is connected to Firebase.</p>` : ""}
      ${filters(state)}
      <section class="tiles" aria-label="Summary">
        ${tile(rows.length, "students", `${active} active in the last 7 days`)}
        ${tile(avg + "%", "average cards mastered", `${topic.cards.length} cards in this topic`)}
        ${tile(ratings7, "ratings in the last 7 days")}
        ${tile(notStarted, "not started yet", notStarted ? "Remind them to start" : "Everyone has started")}
      </section>
      <div class="tabs" role="tablist">
        <button class="tab${state.tab === "cards" ? " on" : ""}" role="tab" aria-selected="${state.tab === "cards"}" data-act="d-tab" data-tab="cards" type="button">Hardest cards</button>
        <button class="tab${state.tab === "students" ? " on" : ""}" role="tab" aria-selected="${state.tab === "students"}" data-act="d-tab" data-tab="students" type="button">Students</button>
      </div>`;

    if (!rows.length) return head + `<p class="empty">No students match. Students appear here after they sign in for the first time.</p>`;
    return head + (state.tab === "cards" ? cardsTab(list, topic) : studentsTab(rows, state));
  }

  function cardsTab(list, topic) {
    const stats = cardStats(list, topic).sort((a, b) => b.d.struggle - a.d.struggle || b.d.againTotal - a.d.againTotal);
    return `<section class="dash-sec">
      <p class="foot">Sorted by the share of students whose latest rating was Again or Hard. Re-teach the cards at the top. Tap a card to see who needs help.</p>
      ${ratingLegend}
      <div class="scroll"><table class="dtable">
        <thead><tr><th>Card</th><th class="w-bar">Latest ratings (${list.length} students)</th><th class="n">Again / Hard</th><th class="n">Mastered</th><th class="n">Again presses</th></tr></thead>
        <tbody>${stats.map(({ card, d }) => `
          <tr class="click" data-act="d-card" data-card="${card.id}" tabindex="0">
            <td><b>${card.title}</b><small>${card.section}</small></td>
            <td class="w-bar">${ratingBar(d, list.length)}</td>
            <td class="n ${d.struggle >= 0.4 ? "warn" : ""}">${d.started ? pct(d.again + d.hard, d.started) + "%" : "–"}</td>
            <td class="n">${pct(d.mastered, list.length)}%</td>
            <td class="n">${d.againTotal}</td>
          </tr>`).join("")}</tbody>
      </table></div>
    </section>`;
  }

  function studentsTab(rows, state) {
    const key = state.sort || "class";
    const dir = state.dir || 1;
    const val = {
      class: (r) => (r.st.class || "~") + String(r.st.classNo || 99).padStart(3, "0"),
      name: (r) => (r.st.name || "").toLowerCase(),
      mastered: (r) => r.c.mastered, learning: (r) => r.c.learning, overdue: (r) => r.c.overdue,
      ratings7: (r) => r.c.ratings7, last: (r) => r.c.last
    }[key];
    rows.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);
    const th = (k, label, cls = "") => `<th class="${cls}"><button class="sort${key === k ? " on" : ""}" data-act="d-sort" data-key="${k}" type="button">${label}${key === k ? (dir > 0 ? " ↑" : " ↓") : ""}</button></th>`;
    return `<section class="dash-sec">
      <p class="foot">"Learning" = cards the student last rated Again or Hard. "Overdue" = reviews they have not done. Tap a student for card-by-card detail.</p>
      <div class="scroll"><table class="dtable">
        <thead><tr>${th("class", "Class")}${th("name", "Name")}${th("mastered", "Mastered", "w-bar")}${th("learning", "Learning", "n")}${th("overdue", "Overdue", "n")}${th("ratings7", "Ratings (7 days)", "n")}${th("last", "Last active")}</tr></thead>
        <tbody>${rows.map(({ st, c }) => `
          <tr class="click" data-act="d-student" data-uid="${esc(st.uid)}" tabindex="0">
            <td class="nowrap">${esc(st.class || "–")}${st.classNo ? " (" + st.classNo + ")" : ""}</td>
            <td><b>${esc(st.name)}</b><small>${esc(st.email)}</small></td>
            <td class="w-bar"><div class="mbar"><div class="bar"><i class="m" style="width:${c.pct}%"></i><i class="v" style="width:${pct(c.reviewing, c.total)}%"></i><i class="l" style="width:${pct(c.learning, c.total)}%"></i></div><span>${c.mastered}/${c.total}</span></div></td>
            <td class="n ${c.learning >= 5 ? "warn" : ""}">${c.learning}</td>
            <td class="n ${c.overdue >= 5 ? "warn" : ""}">${c.overdue}</td>
            <td class="n">${c.ratings7}</td>
            <td class="nowrap ${c.last < Date.now() - WEEK ? "warn" : ""}">${ago(c.last, Date.now())}</td>
          </tr>`).join("")}</tbody>
      </table></div>
    </section>`;
  }

  function studentView(state) {
    const st = state.data.students.find((s) => s.uid === state.student);
    if (!st) return `<button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button><p class="empty">Student not found.</p>`;
    const topic = window.TOPICS.find((t) => t.id === state.topic);
    const now = Date.now();
    const c = studentStats(st, topic, now);
    const cards = (st.progress || {})[topic.id] || {};
    return `
      <button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button>
      <div class="eyebrow">${esc(st.class || "No class")}${st.classNo ? " · No. " + st.classNo : ""} · ${esc(topic.title)}</div>
      <h1>${esc(st.name)}</h1>
      <p class="foot">${esc(st.email)} · last active ${ago(c.last, now).toLowerCase()}</p>
      <section class="tiles">
        ${tile(c.mastered + "/" + c.total, "cards mastered")}
        ${tile(c.learning, "cards still learning", "last rated Again or Hard")}
        ${tile(c.overdue, "reviews overdue")}
        ${tile(c.ratings7, "ratings in the last 7 days")}
      </section>
      ${topic.sections.map((sec) => `
        <section class="dash-sec">
          <h2>${sec}</h2>
          <div class="scroll"><table class="dtable cols">
            <thead><tr><th>Card</th><th>Status</th><th>Last rating</th><th class="n">Times rated</th><th class="n">Again presses</th><th>Next review</th></tr></thead>
            <tbody>${topic.cards.filter((x) => x.section === sec).map((card) => {
              const s = cards[card.id];
              const hist = (s && s.history) || [];
              return `<tr>
                <td><b>${card.title}</b></td>
                <td>${chip(S.status(s))}</td>
                <td>${s ? `<span class="rt ${s.lastRating}">${RATING_LABEL[s.lastRating]}</span> <small class="inline">${ago(s.last, now).toLowerCase()}</small>` : "–"}</td>
                <td class="n">${hist.length}</td>
                <td class="n ${hist.filter((h) => h.r === "again").length >= 2 ? "warn" : ""}">${hist.filter((h) => h.r === "again").length}</td>
                <td class="nowrap">${!s ? "–" : s.due < startOfToday(now) ? `<span class="warn">Overdue</span>` : S.isDue(s, now) ? "Today" : new Date(s.due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
              </tr>`;
            }).join("")}</tbody>
          </table></div>
        </section>`).join("")}`;
  }

  function cardView(state) {
    const topic = window.TOPICS.find((t) => t.id === state.topic);
    const card = topic.cards.find((c) => c.id === state.card);
    const list = filtered(state);
    const { d } = cardStats(list, topic).find((x) => x.card.id === card.id);
    const groups = { again: [], hard: [], good: [], easy: [], none: [] };
    list.forEach((st) => {
      const s = ((st.progress || {})[topic.id] || {})[card.id];
      groups[s ? s.lastRating : "none"].push(st);
    });
    const label = { again: "Last rated Again", hard: "Last rated Hard", good: "Last rated Good", easy: "Last rated Easy", none: "Not rated yet" };
    return `
      <button class="btn-ghost back" data-act="d-back" type="button">← Class dashboard</button>
      <div class="eyebrow">${esc(card.section)}${state.cls !== "all" ? " · " + esc(state.cls) : ""}</div>
      <h1>${card.title}</h1>
      <p class="foot">${card.prompt}</p>
      ${ratingBar(d, list.length)}
      ${ratingLegend}
      <div class="groups">${["again", "hard", "none", "good", "easy"].map((g) => `
        <section class="group">
          <h3><span class="rt ${g}">${label[g]}</span> <span class="count">${groups[g].length}</span></h3>
          ${groups[g].length ? `<ul>${groups[g].sort((a, b) => (a.class + String(a.classNo).padStart(3, "0")).localeCompare(b.class + String(b.classNo).padStart(3, "0")))
            .map((st) => `<li><button class="link" data-act="d-student" data-uid="${esc(st.uid)}" type="button">${esc(st.class)}${st.classNo ? " (" + st.classNo + ")" : ""} ${esc(st.name)}</button></li>`).join("")}</ul>` : `<p class="foot">None</p>`}
        </section>`).join("")}</div>`;
  }

  function html(state) {
    if (state.loading || (!state.data && !state.error)) return `<p class="foot">Loading class data…</p>`;
    if (state.error) return `<h1>Class dashboard</h1><p class="error">${esc(state.error)}</p><button class="btn" data-act="d-refresh" type="button">Try again</button>`;
    if (state.student) return studentView(state);
    if (state.card) return cardView(state);
    return overview(state);
  }

  // ---------- CSV export ----------
  function csv(state) {
    const topic = window.TOPICS.find((t) => t.id === state.topic);
    const now = Date.now();
    const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const head = ["Class", "No", "Name", "Email", "Mastered", "Reviewing", "Learning", "Not started", "Overdue", "Ratings last 7 days", "Last active",
      ...topic.cards.map((c) => strip(c.title))];
    const rows = filtered(state).map((st) => {
      const c = studentStats(st, topic, now);
      const cards = (st.progress || {})[topic.id] || {};
      return [st.class, st.classNo || "", st.name, st.email, c.mastered, c.reviewing, c.learning, c.new, c.overdue, c.ratings7,
        c.last ? new Date(c.last).toISOString().slice(0, 10) : "",
        ...topic.cards.map((card) => (cards[card.id] ? RATING_LABEL[cards[card.id].lastRating] : ""))];
    });
    return "﻿" + [head, ...rows].map((r) => r.map(q).join(",")).join("\r\n");
  }

  window.Dashboard = { html, csv, studentStats, cardStats };
})();
