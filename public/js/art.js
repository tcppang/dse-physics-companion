// Illustrations: unit icons, badge artwork and the home-page journey map.
// Everything is inline SVG coloured with currentColor / CSS variables, so it follows light and dark mode.
(function (root) {
  const SW = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';

  // 48 x 48 icons
  const ICON = {
    // units
    heat: `<rect x="18" y="5" width="11" height="29" rx="5.5" ${SW}/><circle cx="23.5" cy="37" r="7.5" fill="currentColor"/>
      <line x1="23.5" y1="15" x2="23.5" y2="33" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M36 9c3 3-3 5 0 8s-3 5 0 8" ${SW} stroke-width="2.5"/><path d="M42 13c3 3-3 5 0 8" ${SW} stroke-width="2.5"/>`,
    mech: `<path d="M24 4c7.5 6 9.5 14 7 24H17c-2.5-10-.5-18 7-24z" ${SW}/><circle cx="24" cy="16.5" r="3.5" fill="currentColor"/>
      <path d="M17 24l-6.5 8.5H17M31 24l6.5 8.5H31" ${SW}/><path d="M20 31.5c0 5 1.8 9 4 12.5 2.2-3.5 4-7.5 4-12.5z" fill="currentColor" opacity=".55"/>`,
    wave: `<path d="M3 17c5-8 9-8 14 0s9 8 14 0 9-8 14 0" ${SW}/><path d="M3 31c5-8 9-8 14 0s9 8 14 0 9-8 14 0" ${SW} opacity=".6"/>`,
    em: `<path d="M11 7v16a13 13 0 0 0 26 0V7" fill="none" stroke="currentColor" stroke-width="7.5"/>
      <path d="M11 7v6M37 7v6" stroke="var(--surface)" stroke-width="4.5"/>
      <path d="M5 41l4-4M43 41l-4-4M24 44v-4" ${SW} stroke-width="2.5"/>`,
    nuc: `<circle cx="24" cy="24" r="4.5" fill="currentColor"/>
      <ellipse cx="24" cy="24" rx="19" ry="7.5" ${SW} stroke-width="2.5"/>
      <ellipse cx="24" cy="24" rx="19" ry="7.5" ${SW} stroke-width="2.5" transform="rotate(60 24 24)"/>
      <ellipse cx="24" cy="24" rx="19" ry="7.5" ${SW} stroke-width="2.5" transform="rotate(120 24 24)"/>`,
    // badge groups
    streak: `<path d="M25 3c1.3 6.5-3.8 9.3-3.8 15 0 2.6 1.8 4.2 3.8 4.2 2.8 0 4.2-2.4 3.6-6.2 5.2 3.4 8.4 8.8 8.4 13.8A13 13 0 0 1 24 43a13 13 0 0 1-13-13c0-10.8 11.4-15.8 14-27z" fill="currentColor"/>
      <path d="M24 42c-4 0-6.5-3-6.5-6.4 0-4 3.5-6 5.5-9.6.8 3 4.6 4.4 6.6 8.4A6.6 6.6 0 0 1 24 42z" fill="var(--surface)" opacity=".75"/>`,
    mastery: `<path d="M15 6h18v9a9 9 0 0 1-18 0z" fill="currentColor"/><path d="M15 9H9.5a5.5 5.5 0 0 0 6 8.5M33 9h5.5a5.5 5.5 0 0 1-6 8.5" ${SW} stroke-width="2.5"/>
      <path d="M24 24v8" ${SW}/><rect x="16" y="33" width="16" height="8" rx="2" fill="currentColor"/>`,
    formula: `<rect x="8" y="5" width="32" height="38" rx="4" ${SW} stroke-width="2.5"/>
      <text x="24" y="29" text-anchor="middle" font-family="STIX Two Text, Times New Roman, serif" font-style="italic" font-size="15" fill="currentColor">f(x)</text>
      <path d="M14 36h20" ${SW} stroke-width="2" opacity=".6"/>`,
    qc: `<circle cx="22" cy="26" r="16" ${SW} stroke-width="2.5"/><circle cx="22" cy="26" r="9" ${SW} stroke-width="2.5"/><circle cx="22" cy="26" r="3" fill="currentColor"/>
      <path d="M22 26L40 8" ${SW}/><path d="M33 6l7 2 2 7" ${SW} stroke-width="2.5"/>`,
    effort: `<path d="M12 24h24" ${SW} stroke-width="4"/><rect x="5" y="14" width="6" height="20" rx="2" fill="currentColor"/><rect x="37" y="14" width="6" height="20" rx="2" fill="currentColor"/>
      <rect x="11" y="17" width="4" height="14" rx="1.5" fill="currentColor" opacity=".6"/><rect x="33" y="17" width="4" height="14" rx="1.5" fill="currentColor" opacity=".6"/>`,
    explorer: `<circle cx="24" cy="24" r="18" ${SW} stroke-width="2.5"/><path d="M24 9l5 15h-10z" fill="currentColor"/><path d="M24 39l5-15h-10z" fill="currentColor" opacity=".4"/>`,
    comeback: `<path d="M37 26a13 13 0 1 1-4.2-10" ${SW}/><path d="M35 6v10h-10" ${SW}/>`,
    // first login: a door opening onto sparkles
    "first-login": `<path d="M10 43V7h20v36" ${SW} stroke-width="2.5"/><path d="M10 7l14 4v34l-14-2z" fill="currentColor" opacity=".85"/>
      <circle cx="20" cy="27" r="1.8" fill="var(--surface)"/>
      <path d="M38 6v8M34 10h8M41 22v6M38 25h6M33 33v4M31 35h4" ${SW} stroke-width="2.2"/>`,
    boss: `<path d="M6 36l-2-22 11 9 9-15 9 15 11-9-2 22z" fill="currentColor"/><rect x="6" y="38" width="36" height="5" rx="2" fill="currentColor"/>
      <circle cx="24" cy="27" r="3.2" fill="var(--surface)"/><circle cx="13" cy="29" r="2.2" fill="var(--surface)"/><circle cx="35" cy="29" r="2.2" fill="var(--surface)"/>`,
    amend: `<path d="M9 39l2-9 21-21a4 4 0 0 1 6 6L17 36z" fill="currentColor"/><path d="M28 13l6 6" stroke="var(--surface)" stroke-width="2.5"/>
      <path d="M8 44h32" ${SW} stroke-width="2.5"/>`,
    flag: `<path d="M12 44V5" ${SW}/><path d="M13 6h24l-6 8 6 8H13z" fill="currentColor"/>`
  };

  function icon(name, size = 48, cls = "") {
    return `<svg class="art-icon ${cls}" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${ICON[name] || ""}</svg>`;
  }

  // Medal: coloured ring, picture in the middle, optional number tag at the bottom.
  function medal(b, size = 64) {
    const pic = b.id.startsWith("unit-") ? b.id.slice(5) : b.id.startsWith("boss-") ? "boss" : ["explorer", "comeback", "first-login"].includes(b.id) ? b.id : b.cat;
    const unitCls = b.id.startsWith("unit-") ? " u-" + pic : b.id.startsWith("boss-") ? " u-" + b.id.slice(5) : "";
    const tag = { "★": "ALL", "✓": "", "f": "", "↺": "" }[b.glyph] ?? b.glyph;
    const fullTag = b.id === "formula-all" ? "ALL" : b.id.startsWith("qc-") || b.id.startsWith("formula-") ? String(b.goal) : tag;
    const tw = Math.max(18, fullTag.length * 7.5 + 10);
    return `<svg class="medal c-${b.cat}${unitCls}${b.earned ? "" : " locked"}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="32" cy="32" r="30" class="m-ring"/><circle cx="32" cy="32" r="24" class="m-face"/>
      <g class="m-pic" transform="translate(${fullTag ? 16 : 14} ${fullTag ? 11 : 13}) scale(${fullTag ? 0.66 : 0.75})">${ICON[pic] || ICON.mastery}</g>
      ${fullTag ? `<rect x="${32 - tw / 2}" y="45" width="${tw}" height="14" rx="7" class="m-tag"/><text x="32" y="55.5" text-anchor="middle" class="m-tagtext">${fullTag}</text>` : ""}
    </svg>`;
  }

  // ---------- journey map ----------
  const SHORT = { heat: "Heat", mech: "Mechanics", wave: "Waves", em: "E & M", nuc: "Nuclear" };

  // stops: [{id, title, pct (0..1 of the unit mastered), cleared}] ; overall: 0..1 of the way to the goal
  function journey(stops, overall, layout) {
    const wide = layout === "wide";
    const W = wide ? 760 : 360, H = wide ? 230 : 140 + stops.length * 112;
    const pts = wide
      ? [[34, 120], ...stops.map((_, i) => [150 + i * 118, i % 2 ? 158 : 82]), [726, 120]]
      : [[180, 34], ...stops.map((_, i) => [i % 2 ? 266 : 94, 120 + i * 112]), [180, H - 40]];
    // smooth path through the points (Catmull-Rom → cubic Bézier)
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
    }
    const R = 31, C = 2 * Math.PI * (R - 4);
    const stopSvg = stops.map((s, i) => {
      const [x, y] = pts[i + 1];
      const below = wide ? (i % 2 ? y + R + 20 : y - R - 28) : y + 5;
      const lx = wide ? x : i % 2 ? x - R - 12 : x + R + 12;
      const anchor = wide ? "middle" : i % 2 ? "end" : "start";
      const ly = wide ? below : y - 4;
      return `<g class="j-stop u-${s.id}${s.cleared ? " cleared" : ""}" data-act="topic" data-topic="${s.id}" role="button" tabindex="0" aria-label="${s.title}: ${Math.round(s.pct * 100)}% mastered">
        <circle cx="${x}" cy="${y}" r="${R}" class="j-bg"/>
        <circle cx="${x}" cy="${y}" r="${R - 4}" class="j-track"/>
        ${s.pct > 0 ? `<circle cx="${x}" cy="${y}" r="${R - 4}" class="j-fill" stroke-dasharray="${(C * Math.min(1, s.pct)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>` : ""}
        <g class="j-pic" transform="translate(${x - 17} ${y - 17}) scale(0.71)">${ICON[s.id]}</g>
        ${s.cleared ? `<circle cx="${x + 22}" cy="${y - 22}" r="10" class="j-check"/><path d="M${x + 17},${y - 22} l3.5,3.5 6,-7" class="j-tick"/>` : ""}
        <text x="${lx}" y="${ly}" text-anchor="${anchor}" class="j-name">${SHORT[s.id] || s.title}</text>
        <text x="${lx}" y="${ly + 16}" text-anchor="${anchor}" class="j-pct">${Math.round(s.pct * 100)}%</text>
      </g>`;
    }).join("");
    const [sx, sy] = pts[0], [fx, fy] = pts[pts.length - 1];
    return `<svg class="journey ${layout}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your journey to Level 4: ${Math.round(overall * 100)}% of the way">
      <path d="${d}" class="j-road"/>
      ${overall > 0 ? `<path d="${d}" class="j-done" pathLength="100" stroke-dasharray="${(overall * 100).toFixed(1)} 100"/>` : ""}
      <path d="${d}" class="j-guide" pathLength="100"/>
      <circle cx="${sx}" cy="${sy}" r="9" class="j-start"/><text x="${sx}" y="${wide ? sy + 28 : sy - 16}" text-anchor="middle" class="j-small">Start</text>
      ${stopSvg}
      <g class="j-flag${overall >= 1 ? " reached" : ""}" transform="translate(${fx - 20} ${fy - 44}) scale(0.9)">${ICON.flag}</g>
      <text x="${fx}" y="${fy + 22}" text-anchor="middle" class="j-name">Level 4</text>
      <g class="j-you" data-progress="${overall}"><circle r="13" class="j-you-dot"/><text y="4.5" text-anchor="middle" class="j-you-text">You</text></g>
    </svg>`;
  }

  // After the journey is on the page, move the "You" marker along the road.
  function placeMarkers(rootEl) {
    (rootEl || document).querySelectorAll("svg.journey").forEach((svg) => {
      const path = svg.querySelector(".j-guide"), you = svg.querySelector(".j-you");
      if (!path || !you || !path.getTotalLength) return;
      const p = Number(you.dataset.progress) || 0;
      const L = path.getTotalLength();
      const pt = path.getPointAtLength(Math.max(0.001, Math.min(1, p)) * L);
      you.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    });
  }

  root.Art = { icon, medal, journey, placeMarkers, ICON, SHORT };
})(window);
