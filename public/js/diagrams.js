// Inline SVG diagrams for the note cards. Colours come from CSS classes so they work in light and dark mode.
// Conventions: axes end in an arrowhead; flow arrows sit in the middle of each segment.
(function () {
  const r = (n) => Math.round(n * 10) / 10;

  // Filled triangle pointing along angle (degrees, 0 = right, 90 = down in SVG coords)
  function head(x, y, deg, cls = "k", size = 9) {
    const a = (deg * Math.PI) / 180;
    const tip = [x + size * Math.cos(a), y + size * Math.sin(a)];
    const b1 = [x + (size * 0.55) * Math.cos(a + 2.4), y + (size * 0.55) * Math.sin(a + 2.4)];
    const b2 = [x + (size * 0.55) * Math.cos(a - 2.4), y + (size * 0.55) * Math.sin(a - 2.4)];
    return `<polygon class="fill-${cls}" points="${[tip, b1, b2].map(p => p.map(r).join(",")).join(" ")}"/>`;
  }
  // Straight segment with one arrowhead at its middle
  function flow(x1, y1, x2, y2, cls = "k") {
    const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return `<line class="s-${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` + head((x1 + x2) / 2, (y1 + y2) / 2, deg, cls);
  }
  // Arrow with head at the end (forces, axes)
  function arrow(x1, y1, x2, y2, cls = "k") {
    const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const a = (deg * Math.PI) / 180;
    return `<line class="s-${cls}" x1="${x1}" y1="${y1}" x2="${r(x2 - 8 * Math.cos(a))}" y2="${r(y2 - 8 * Math.sin(a))}"/>` + head(x2 - 8 * Math.cos(a), y2 - 8 * Math.sin(a), deg, cls);
  }
  function axes(ox, oy, xEnd, yTop, xLabel, yLabel) {
    return arrow(ox, oy, xEnd, oy) + arrow(ox, oy, ox, yTop) +
      `<text class="lbl" x="${xEnd}" y="${oy + 22}" text-anchor="end">${xLabel}</text>` +
      `<text class="lbl" x="${ox + 8}" y="${yTop + 4}">${yLabel}</text>`;
  }
  // Subscript inside SVG text: sub("l", "f") → l with a small lowered f
  const sub = (base, s) => `${base}<tspan dy="4" font-size="0.75em">${s}</tspan><tspan dy="-4">\u200B</tspan>`;
  const svg = (w, h, body, label) =>
    `<svg class="dg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

  const D = {};

  D.thermometer = () => {
    const x = (L) => 70 + L * 16; // 1 cm = 16 px
    return svg(560, 170, `
      <rect class="glass" x="80" y="62" width="${x(27) - 80}" height="20" rx="10"/>
      <circle class="glass" cx="68" cy="72" r="20"/>
      <circle class="fill-hot" cx="68" cy="72" r="14"/>
      <rect class="fill-hot" x="72" y="68" width="${x(13) - 72}" height="8"/>
      ${[4, 24, 13].map((L, i) => `
        <line class="s-mut dash" x1="${x(L)}" y1="40" x2="${x(L)}" y2="104"/>
        <text class="lbl" x="${x(L)}" y="${i === 2 ? 128 : 30}" text-anchor="middle">${["0 °C (ice point)", "100 °C (steam point)", "θ = ?"][i]}</text>
        <text class="small" x="${x(L)}" y="${i === 2 ? 146 : 122}" text-anchor="middle">${["l₀ = 4.0 cm", "l₁₀₀ = 24.0 cm", sub("l", "θ") + " = 13.0 cm"][i]}</text>`).join("")}
    `, "Liquid-in-glass thermometer with ice point, steam point and unknown temperature marked");
  };

  D.mcdt = () => {
    const ox = 70, oy = 240;
    const yR = (x) => 210 - (x - ox) * (150 / 400);
    const yB = (x) => 210 - (x - ox) * (50 / 400);
    const a = 250, b = 350;
    return svg(520, 280, `
      ${axes(ox, oy, 500, 20, "Energy supplied E / J", "Temperature T / °C")}
      <line class="s-hot thick" x1="${ox}" y1="210" x2="470" y2="${yR(470)}"/>
      <line class="s-cold thick" x1="${ox}" y1="210" x2="470" y2="${yB(470)}"/>
      <polyline class="s-mut dash" fill="none" points="${a},${yR(a)} ${b},${yR(a)} ${b},${yR(b)}"/>
      <polyline class="s-mut dash" fill="none" points="${a},${yB(a)} ${b},${yB(a)} ${b},${yB(b)}"/>
      <text class="small" x="${(a + b) / 2}" y="${yR(a) + 16}" text-anchor="middle">same E</text>
      <text class="small" x="${(a + b) / 2}" y="${yB(a) + 16}" text-anchor="middle">same E</text>
      <text class="lbl t-hot" x="${b + 8}" y="${(yR(a) + yR(b)) / 2 + 4}">large ΔT</text>
      <text class="lbl t-cold" x="${b + 8}" y="${(yB(a) + yB(b)) / 2 + 4}">small ΔT</text>
      <text class="lbl t-hot" x="120" y="60">small mc</text>
      <text class="lbl t-cold" x="380" y="215">large mc</text>
    `, "Temperature against energy: a line for small mc is steeper than a line for large mc");
  };

  D.mixing = () => svg(520, 260, `
      ${axes(70, 230, 500, 20, "time", "temperature / °C")}
      <path class="s-hot thick" fill="none" d="M70,50 C160,120 260,138 480,140"/>
      <path class="s-cold thick" fill="none" d="M70,212 C160,160 260,142 480,140"/>
      <line class="s-mut dash" x1="70" y1="140" x2="490" y2="140"/>
      <text class="lbl" x="90" y="134">final temperature ${sub("T", "f")}</text>
      <text class="lbl t-hot" x="140" y="62">hot water loses energy</text>
      <text class="lbl t-cold" x="140" y="204">cold water gains energy</text>
    `, "Hot and cold water temperatures meet at the final temperature");

  D.heatingCurve = () => {
    const y = (t) => 190 - 1.2 * t;
    const pts = [[70, y(-20)], [90, y(0)], [230, y(0)], [400, y(100)], [500, y(100)], [525, y(130)]];
    return svg(560, 290, `
      ${axes(70, 250, 550, 20, "time t (constant power) / s", "temperature / °C")}
      <line class="s-mut dash" x1="70" y1="${y(0)}" x2="540" y2="${y(0)}"/>
      <line class="s-mut dash" x1="70" y1="${y(100)}" x2="540" y2="${y(100)}"/>
      <text class="small" x="62" y="${y(0) + 4}" text-anchor="end">0</text>
      <text class="small" x="62" y="${y(100) + 4}" text-anchor="end">100</text>
      <polyline class="s-hot thick" fill="none" points="${pts.map(p => p.join(",")).join(" ")}"/>
      <text class="small" x="100" y="${y(-20) + 6}">ice warms</text>
      <text class="lbl t-acc" x="160" y="${y(0) - 26}" text-anchor="middle">melting</text>
      <text class="small" x="160" y="${y(0) - 10}" text-anchor="middle">E = ${sub("l", "f")}Δm, T constant</text>
      <text class="small" x="330" y="${y(50) + 4}">water warms</text>
      <text class="small" x="330" y="${y(50) + 20}">E = mcΔT</text>
      <text class="lbl t-acc" x="450" y="${y(100) - 26}" text-anchor="middle">boiling</text>
      <text class="small" x="450" y="${y(100) - 10}" text-anchor="middle">E = ${sub("l", "v")}Δm</text>
      <text class="small" x="530" y="${y(130) - 8}" text-anchor="middle">steam</text>
      <text class="small t-mut" x="290" y="282" text-anchor="middle">Not to scale: boiling really takes about 5 × as long as warming the water from 0 to 100 °C</text>
    `, "Heating curve of ice to steam with flat sections at 0 °C and 100 °C");
  };

  D.measureC = () => svg(600, 290, `<g transform="translate(60,0)">
      <rect class="lag" x="120" y="80" width="200" height="180" rx="6"/>
      <rect class="metal" x="145" y="100" width="150" height="140"/>
      <rect class="fill-hot" x="185" y="70" width="14" height="140" rx="3"/>
      <rect class="glass" x="245" y="20" width="10" height="190" rx="5"/>
      <circle class="fill-hot" cx="250" cy="208" r="7"/>
      <rect class="fill-hot" x="248" y="120" width="4" height="86"/>
      <path class="s-k" fill="none" d="M188,70 V45 H420 V115"/>
      <path class="s-k" fill="none" d="M196,70 V55 H400 V115"/>
      <rect class="box" x="370" y="115" width="110" height="50" rx="4"/>
      <text class="lbl" x="425" y="145" text-anchor="middle">joulemeter</text>
      <path class="s-k" fill="none" d="M425,165 V200"/>
      <rect class="box" x="370" y="200" width="110" height="44" rx="4"/>
      <text class="lbl" x="425" y="227" text-anchor="middle">12 V supply</text>
      <line class="s-mut" x1="230" y1="160" x2="60" y2="160"/>
      <text class="lbl" x="56" y="156" text-anchor="end">metal</text>
      <text class="lbl" x="56" y="172" text-anchor="end">block</text>
      <line class="s-mut" x1="130" y1="250" x2="60" y2="276"/>
      <text class="lbl" x="56" y="282" text-anchor="end">insulation</text>
      <line class="s-mut" x1="186" y1="96" x2="60" y2="96"/>
      <text class="lbl" x="56" y="100" text-anchor="end">heater</text>
      <line class="s-mut" x1="245" y1="36" x2="60" y2="36"/>
      <text class="lbl" x="56" y="40" text-anchor="end">thermometer</text></g>
    `, "Metal block with heater and thermometer, wrapped in insulation, heater connected through a joulemeter");

  D.latent = () => {
    const funnel = (cx, on) => {
      const ice = [];
      for (let row = 0; row < 5; row++) {
        const half = 62 - row * 11;
        for (let x = cx - half + 6; x < cx + half - 6; x += 15) ice.push(`<rect class="ice" x="${x}" y="${78 + row * 15}" width="11" height="11" rx="2"/>`);
      }
      return `
        <polygon class="glass" points="${cx - 70},70 ${cx + 70},70 ${cx + 8},160 ${cx + 8},190 ${cx - 8},190 ${cx - 8},160"/>
        ${ice.join("")}
        <rect class="${on ? "fill-hot" : "fill-mut"}" x="${cx - 5}" y="30" width="10" height="110" rx="3"/>
        <path class="s-${on ? "k" : "mut"}" fill="none" d="M${cx - 2},30 V12 M${cx + 2},30 V12"/>
        <path class="glass" d="M${cx - 34},205 V260 H${cx + 34} V205"/>
        <rect class="water" x="${cx - 32}" y="240" width="64" height="18"/>
        <line class="s-cold" x1="${cx}" y1="192" x2="${cx}" y2="236" stroke-dasharray="3 5"/>
        <text class="lbl" x="${cx}" y="282" text-anchor="middle">${on ? "heater ON (experiment)" : "heater OFF (control)"}</text>`;
    };
    return svg(540, 295, funnel(150, true) + funnel(390, false) +
      `<text class="small" x="162" y="20">to joulemeter</text>
       <text class="small" x="402" y="20">not connected</text>
       <text class="small" x="270" y="110" text-anchor="middle">crushed ice</text>
       <text class="small" x="270" y="124" text-anchor="middle">at 0 °C</text>`,
      "Two funnels of crushed ice; one heater switched on, one off as a control; melted water collected in beakers");
  };

  D.evaporation = () => {
    const slow = [[90, 170], [150, 200], [210, 160], [270, 210], [330, 175], [390, 205], [450, 165], [120, 230], [300, 240], [420, 235], [180, 240]];
    return svg(540, 290, `
      <rect class="water" x="40" y="130" width="460" height="125"/>
      <line class="s-cold thick" x1="40" y1="130" x2="500" y2="130"/>
      ${slow.map(([x, y]) => `<circle class="mol" cx="${x}" cy="${y}" r="6"/>`).join("")}
      <circle class="mol-hot" cx="160" cy="66" r="6"/>${arrow(160, 66, 140, 24, "hot")}
      <circle class="mol-hot" cx="350" cy="80" r="6"/>${arrow(350, 80, 378, 34, "hot")}
      <text class="lbl" x="400" y="80">fast molecules escape</text>
      <text class="lbl" x="400" y="96">from the surface</text>
      <text class="small" x="270" y="278" text-anchor="middle">slower molecules are left behind → average KE ↓ → temperature ↓</text>
    `, "Fast molecules escaping from a liquid surface, leaving slower ones behind");
  };

  D.convection = () => {
    // loop: up the left, across the top, down the right, back along the bottom
    const L = 190, R = 330, T = 80, B = 225;
    return svg(540, 300, `
      <path class="glass" d="M140,40 V260 H380 V40"/>
      <rect class="water" x="142" y="60" width="236" height="198"/>
      ${flow(L, B, L, T, "hot")}${flow(L, T, R, T, "hot")}${flow(R, T, R, B, "cold")}${flow(R, B, L, B, "cold")}
      <polygon class="fill-hot" points="${L - 18},290 ${L + 18},290 ${L},265"/>
      <text class="lbl" x="${L + 26}" y="286">heat</text>
      <text class="lbl t-hot" x="130" y="140" text-anchor="end">warm water</text>
      <text class="lbl t-hot" x="130" y="156" text-anchor="end">expands, less</text>
      <text class="lbl t-hot" x="130" y="172" text-anchor="end">dense → rises</text>
      <text class="lbl t-cold" x="390" y="140">cooler water</text>
      <text class="lbl t-cold" x="390" y="156">denser → sinks</text>
      <text class="small" x="260" y="${T - 10}" text-anchor="middle">convection current</text>
    `, "Convection current in a beaker heated at the bottom left");
  };

  D.flask = () => svg(560, 330, `
      <rect class="box" x="60" y="40" width="160" height="270" rx="12"/>
      <rect class="glass" x="78" y="70" width="124" height="225" rx="30"/>
      <rect class="silver" x="80" y="72" width="120" height="221" rx="28"/>
      <rect class="vac" x="88" y="80" width="104" height="205" rx="22"/>
      <rect class="silver" x="96" y="88" width="88" height="189" rx="16"/>
      <rect class="water-hot" x="99" y="130" width="82" height="144" rx="14"/>
      <rect class="stopper" x="100" y="58" width="80" height="44" rx="6"/>
      <line class="s-mut" x1="180" y1="78" x2="260" y2="60"/>
      <text class="lbl" x="266" y="56">stopper (plastic/cork): reduces conduction,</text>
      <text class="lbl" x="266" y="72">and stops convection and evaporation</text>
      <line class="s-mut" x1="198" y1="140" x2="260" y2="130"/>
      <text class="lbl" x="266" y="126">silvered surfaces: reflect infrared,</text>
      <text class="lbl" x="266" y="142">reducing radiation</text>
      <line class="s-mut" x1="190" y1="210" x2="260" y2="205"/>
      <text class="lbl" x="266" y="201">vacuum between the double walls:</text>
      <text class="lbl" x="266" y="217">no conduction or convection</text>
      <line class="s-mut" x1="150" y1="250" x2="260" y2="270"/>
      <text class="lbl" x="266" y="274">hot liquid</text>
    `, "Cross-section of a vacuum flask with stopper, silvered double walls and vacuum gap");

  D.pressure = () => svg(520, 220, `
      <line class="s-k thick" x1="40" y1="150" x2="480" y2="150"/>
      <rect class="fill-cold" x="90" y="95" width="150" height="55"/>
      <rect class="fill-hot" x="350" y="30" width="40" height="120"/>
      ${[105, 135, 165, 195, 225].map(x => arrow(x, 155, x, 185, "cold")).join("")}
      ${[358, 370, 382].map(x => arrow(x, 155, x, 200, "hot")).join("")}
      <text class="lbl" x="165" y="85" text-anchor="middle">large A → small p</text>
      <text class="lbl" x="370" y="22" text-anchor="middle">small A → large p</text>
      <text class="small" x="260" y="212" text-anchor="middle">same weight F on the floor</text>
    `, "Same weight spread over a large or a small area");

  D.kelvin = () => {
    const X = (t) => 330 + t * 0.8;
    const Y = (t) => 230 - (t + 273) * 0.3;
    return svg(540, 270, `
      ${arrow(40, 230, 520, 230)}${arrow(X(0), 230, X(0), 22)}
      <text class="lbl" x="520" y="220" text-anchor="end">θ / °C</text>
      <text class="lbl" x="${X(0) + 8}" y="26">p (fixed V)</text>
      <line class="s-hot dash thick" x1="${X(-273)}" y1="230" x2="${X(0)}" y2="${Y(0)}"/>
      <line class="s-hot thick" x1="${X(0)}" y1="${Y(0)}" x2="${X(200)}" y2="${Y(200)}"/>
      ${[0, 50, 100, 150, 200].map(t => `<circle class="fill-hot" cx="${X(t)}" cy="${Y(t)}" r="4"/>`).join("")}
      <circle class="fill-k" cx="${X(-273)}" cy="230" r="5"/>
      <text class="lbl" x="${X(-273)}" y="252" text-anchor="middle">−273 °C</text>
      <text class="small" x="${X(-273)}" y="266" text-anchor="middle">= 0 K (absolute zero)</text>
      ${[100, 200].map(t => `<line class="s-k" x1="${X(t)}" y1="230" x2="${X(t)}" y2="236"/><text class="small" x="${X(t)}" y="250" text-anchor="middle">${t}</text>`).join("")}
      <text class="small" x="${X(0) - 6}" y="250" text-anchor="end">0</text>
      <text class="small t-hot" x="${X(80)}" y="${Y(80) + 30}">measured data</text>
      <text class="small" x="70" y="140">extend the line back:</text>
      <text class="small" x="70" y="156">p = 0 at −273 °C</text>
    `, "Pressure against Celsius temperature: the line extended back meets zero pressure at −273 °C");
  };

  D.gasGraphs = () => {
    const panel = (ox, oy, xl, yl, body, title, ax = 30) => `
      <g transform="translate(${ox},${oy})">
        ${ax === 30 ? axes(30, 140, 230, 10, xl, yl) : arrow(10, 140, 230, 140) + arrow(ax, 140, ax, 10) +
          `<text class="lbl" x="230" y="162" text-anchor="end">${xl}</text><text class="lbl" x="${ax + 8}" y="14">${yl}</text>`}
        ${body}
        <text class="lbl t-acc" x="130" y="182" text-anchor="middle">${title}</text>
      </g>`;
    const hyper = Array.from({ length: 30 }, (_, i) => { const v = 0.35 + i * 0.12; return [30 + v * 50, 140 - 40 / v]; })
      .map(p => p.map(r).join(",")).join(" ");
    return svg(540, 410, `
      ${panel(0, 0, "V", "p", `<polyline class="s-hot thick" fill="none" points="${hyper}"/>`, "Boyle's law: p ∝ 1/V (curve)")}
      ${panel(270, 0, "1/V", "p", `<line class="s-hot thick" x1="30" y1="140" x2="200" y2="30"/>`, "Boyle's law: p–1/V straight line")}
      ${panel(0, 205, "T / K", "p", `<line class="s-hot thick" x1="30" y1="140" x2="200" y2="40"/>`, "Pressure law: p ∝ T (fixed V)")}
      ${panel(270, 205, "θ / °C", "V", `<line class="s-hot dash" x1="30" y1="140" x2="120" y2="92"/><line class="s-hot thick" x1="120" y1="92" x2="210" y2="44"/><circle class="fill-k" cx="30" cy="140" r="4"/><text class="small" x="30" y="158" text-anchor="middle">−273</text><text class="small" x="114" y="156" text-anchor="end">0</text>`, "Charles' law: V–θ meets −273 °C", 120)}
    `, "Four gas-law graphs: p against V, p against 1/V, p against T in kelvin, V against θ in Celsius");
  };

  D.molecules = () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mols = [];
    for (let i = 0; i < 16; i++) {
      const x = 90 + rnd() * 230, y = 70 + rnd() * 140, a = rnd() * 360;
      const rad = (a * Math.PI) / 180;
      mols.push(`<circle class="mol" cx="${r(x)}" cy="${r(y)}" r="6"/>` + arrow(r(x), r(y), r(x + 24 * Math.cos(rad)), r(y + 24 * Math.sin(rad)), "cold"));
    }
    return svg(540, 270, `
      <path class="s-k thick" fill="none" d="M360,50 H70 V230 H360"/>
      <rect class="metal" x="350" y="52" width="16" height="176"/>
      <rect class="metal" x="366" y="134" width="120" height="12"/>
      ${arrow(520, 120, 480, 120, "hot")}
      <text class="lbl t-hot" x="500" y="108" text-anchor="middle">push in</text>
      <text class="small" x="440" y="170" text-anchor="middle">V ↓ → more collisions</text>
      <text class="small" x="440" y="186" text-anchor="middle">per second → p ↑</text>
      ${mols.join("")}
      <circle class="mol-hot" cx="96" cy="140" r="6"/>
      ${arrow(96, 140, 74, 140, "hot")}
      <text class="small" x="210" y="254" text-anchor="middle">molecules hit the walls and rebound: change of momentum → force on wall</text>
    `, "Gas molecules moving randomly in a cylinder with a piston");
  };

  D.ek = () => svg(520, 250, `
      ${axes(70, 210, 500, 20, "absolute temperature T / K", "average KE of one molecule")}
      <line class="s-hot thick" x1="70" y1="210" x2="470" y2="50"/>
      <text class="lbl" x="300" y="170">${sub("E", "K")} ∝ T (in kelvin)</text>
      <text class="small" x="300" y="188">same T → same average KE for any gas</text>
      <text class="small" x="80" y="236">0 K</text>
    `, "Average kinetic energy of a molecule is proportional to kelvin temperature");

  window.Diagrams = D;
})();
