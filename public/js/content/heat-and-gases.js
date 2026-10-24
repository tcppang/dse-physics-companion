// Notes for HKDSE Compulsory Part: Heat and Gases.
// Each card is one idea. Keep card ids unchanged once students start: progress is saved by id.
//
// Card fields:
//   id        unique, letters/numbers/dashes only
//   section   heading the card is grouped under
//   title     short name
//   tag       "given" (on the DSE formula list), "memorise" (formula not given) or "concept"
//   prompt    recall question shown before the note in Review mode
//   formula   HTML of the formula (optional)
//   symbols   [symbol, meaning, SI unit] rows (optional)
//   points    key points (HTML strings)
//   traps     common exam mistakes (optional)
//   model     { q, a } an exam-style explanation with a model answer (optional)
//   diagram   name of a drawing in diagrams.js (optional)
//   example   { q, steps: [] } a worked example (optional)
(function () {
  const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;

  window.TOPICS = window.TOPICS || [];
  window.TOPICS.push({
    id: "heat-gases",
    title: "Heat and Gases",
    label: "Compulsory part · Topic I",
    blurb: "Temperature, specific heat capacity, latent heat, heat transfer, gas laws and kinetic theory.",
    sections: [
      "Temperature, heat and internal energy",
      "Change of state",
      "Heat transfer",
      "Gases and kinetic theory"
    ],
    cards: [
      // ---------------- Section 1 ----------------
      {
        id: "hg-temperature",
        section: "Temperature, heat and internal energy",
        title: "Temperature and thermometers",
        tag: "concept",
        prompt: "What is a thermometric property? How do the two fixed points set up the Celsius scale?",
        points: [
          "Temperature tells how hot or cold an object is. For particles, it is related to their <b>average kinetic energy</b>.",
          "A thermometer uses a <b>thermometric property</b>: something that changes steadily with temperature, e.g. the length of a liquid column, the resistance of a wire.",
          "Celsius scale: <b>ice point</b> (pure melting ice) = 0 °C and <b>steam point</b> (steam above pure boiling water at standard atmospheric pressure) = 100 °C. Divide the gap into 100 equal parts.",
          `To find an unknown temperature: θ = ${frac("l<sub>θ</sub> − l<sub>0</sub>", "l<sub>100</sub> − l<sub>0</sub>")} × 100 °C`,
          "Two objects in contact reach the same temperature (<b>thermal equilibrium</b>); then there is no net energy flow between them."
        ],
        traps: [
          "Use the <b>change</b> in length from the ice point (l<sub>θ</sub> − l<sub>0</sub>), not the total length l<sub>θ</sub>.",
          "This method assumes the property changes <b>linearly</b> with temperature."
        ],
        diagram: "thermometer",
        example: {
          q: "The mercury column of an unmarked thermometer is 4.0 cm long at the ice point and 24.0 cm long at the steam point. Find the temperature when the column is 13.0 cm long.",
          steps: [
            `θ = ${frac("13.0 − 4.0", "24.0 − 4.0")} × 100 °C = ${frac("9.0", "20.0")} × 100 °C`,
            "θ = <b>45 °C</b>"
          ]
        }
      },
      {
        id: "hg-internal-energy",
        section: "Temperature, heat and internal energy",
        title: "Heat vs internal energy",
        tag: "concept",
        prompt: "Define internal energy. How is it different from heat and from temperature?",
        points: [
          "<b>Internal energy</b> = total <b>kinetic energy</b> (random motion) + total <b>potential energy</b> (from forces between particles) of all the particles in an object.",
          "<b>Heat</b> is energy <b>transferred</b> from a hotter object to a colder one because of a temperature difference.",
          "Temperature rises → average KE of particles increases. During a change of state → PE increases, KE stays the same.",
          "A bath of warm water has far more internal energy than a red-hot pin: it has many more particles, even though each has less KE on average."
        ],
        traps: [
          "Do not write \"an object contains heat\". It contains <b>internal energy</b>; heat is only energy on the move.",
          "Higher temperature does not always mean more internal energy. Mass matters too."
        ]
      },
      {
        id: "hg-emct",
        section: "Temperature, heat and internal energy",
        title: "E = mcΔT",
        tag: "given",
        prompt: "Write the formula for energy needed to change temperature. When can you NOT use it?",
        formula: "E = m c ΔT",
        symbols: [
          ["E", "energy transferred (gained or lost)", "J"],
          ["m", "mass of the substance", "kg"],
          ["c", "specific heat capacity: energy to raise 1 kg by 1 °C", "J kg<sup>−1</sup> °C<sup>−1</sup>"],
          ["ΔT", "change in temperature", "°C or K (same size steps)"]
        ],
        points: [
          "Use it only when the temperature changes and there is <b>no change of state</b>.",
          "ΔT is a change, so °C and K give the same number: 25 °C → 100 °C is ΔT = 75 K.",
          "With a heater of power P for time t (no energy loss): <b>Pt = mcΔT</b>.",
          "Same energy → smaller temperature rise for a larger mc (see graph)."
        ],
        traps: [
          "Mass in kg: 500 g = 0.500 kg.",
          "Real heating takes longer than calculated: energy is lost to the surroundings and to the container."
        ],
        diagram: "mcdt",
        example: {
          q: "An electric kettle rated 2000 W contains 1.5 kg of water at 25 °C (c = 4200 J kg<sup>−1</sup> °C<sup>−1</sup>). (a) Find the energy needed to heat the water to 100 °C. (b) Find the minimum time needed. State one assumption.",
          steps: [
            "(a) E = mcΔT = 1.5 × 4200 × (100 − 25) = <b>4.73 × 10<sup>5</sup> J</b>",
            "(b) Pt = E → t = 472 500 ÷ 2000 = <b>236 s</b>",
            "Assumption: no energy is lost to the surroundings or to the kettle."
          ]
        }
      },
      {
        id: "hg-heat-capacity",
        section: "Temperature, heat and internal energy",
        title: "Heat capacity vs specific heat capacity",
        tag: "memorise",
        prompt: "What is the difference between heat capacity C and specific heat capacity c? Give both units.",
        formula: `C = ${frac("E", "ΔT")} = m c`,
        symbols: [
          ["C", "heat capacity of an <b>object</b>: energy to raise the whole object by 1 °C", "J °C<sup>−1</sup> (J K<sup>−1</sup>)"],
          ["c", "specific heat capacity of a <b>material</b>: energy to raise 1 kg by 1 °C", "J kg<sup>−1</sup> °C<sup>−1</sup>"]
        ],
        points: [
          "C depends on the object (its mass and material). c depends only on the material.",
          "Water has a very large c (4200 J kg<sup>−1</sup> °C<sup>−1</sup>): it absorbs a lot of energy for a small temperature rise.",
          "Uses of water's large c: coolant in car engines, hot-water bottles. Places near the sea have milder temperatures."
        ],
        traps: [
          "Check the unit in the question: J °C<sup>−1</sup> means heat capacity C; J kg<sup>−1</sup> °C<sup>−1</sup> means specific heat capacity c."
        ],
        example: {
          q: "An aluminium block of mass 0.80 kg has c = 900 J kg<sup>−1</sup> °C<sup>−1</sup>. Find its heat capacity and the energy needed to warm it by 15 °C.",
          steps: [
            "C = mc = 0.80 × 900 = <b>720 J °C<sup>−1</sup></b>",
            "E = CΔT = 720 × 15 = <b>1.08 × 10<sup>4</sup> J</b>"
          ]
        }
      },
      {
        id: "hg-mixing",
        section: "Temperature, heat and internal energy",
        title: "Mixing: energy lost = energy gained",
        tag: "memorise",
        prompt: "Two liquids at different temperatures are mixed. Write the equation used to find the final temperature.",
        formula: "m<sub>1</sub>c<sub>1</sub>(T<sub>1</sub> − T<sub>f</sub>) = m<sub>2</sub>c<sub>2</sub>(T<sub>f</sub> − T<sub>2</sub>)",
        symbols: [
          ["m<sub>1</sub>, c<sub>1</sub>, T<sub>1</sub>", "mass, specific heat capacity, initial temperature of the HOT substance", "kg, J kg<sup>−1</sup> °C<sup>−1</sup>, °C"],
          ["m<sub>2</sub>, c<sub>2</sub>, T<sub>2</sub>", "the same for the COLD substance", "kg, J kg<sup>−1</sup> °C<sup>−1</sup>, °C"],
          ["T<sub>f</sub>", "final (common) temperature", "°C"]
        ],
        points: [
          "Write each side as a <b>positive</b> amount: hot side (T<sub>1</sub> − T<sub>f</sub>), cold side (T<sub>f</sub> − T<sub>2</sub>).",
          "State the assumption: <b>no energy is lost to the surroundings or the container</b>.",
          "If ice melts, add l<sub>f</sub>m to the \"energy gained\" side."
        ],
        traps: [
          "The final temperature must lie <b>between</b> the two starting temperatures. If not, check your algebra.",
          "In a real experiment T<sub>f</sub> is lower than calculated because some energy is lost."
        ],
        diagram: "mixing",
        example: {
          q: "0.20 kg of water at 80 °C is mixed with 0.30 kg of water at 20 °C in a well-insulated cup. Find the final temperature.",
          steps: [
            "0.20 × 4200 × (80 − T) = 0.30 × 4200 × (T − 20)",
            "16 − 0.20T = 0.30T − 6 → 0.50T = 22 → <b>T = 44 °C</b>"
          ]
        }
      },
      {
        id: "hg-measure-c",
        section: "Temperature, heat and internal energy",
        title: "Experiment: measuring c",
        tag: "concept",
        prompt: "How do you measure the specific heat capacity of a metal block? Is the result usually too high or too low, and why?",
        points: [
          "Put an electric heater and a thermometer into holes in the block. A <b>joulemeter</b> measures the energy E supplied (or use E = VIt).",
          "Measure the mass m, the initial temperature and the <b>highest</b> final temperature. Then c = E ÷ (mΔT).",
          "Improvements: wrap the block in <b>insulation</b>; put a little oil in the thermometer hole for good thermal contact; keep reading the thermometer after switching off, because the temperature keeps rising for a while.",
          "For a liquid: stir it so the temperature is the same everywhere, and use a lid."
        ],
        traps: [
          "Energy is lost to the surroundings, so ΔT is smaller than it should be. The calculated c is therefore <b>larger</b> than the true value."
        ],
        model: {
          q: "Explain why the value of c found is higher than the standard value.",
          a: "Some of the energy supplied by the heater is lost to the surroundings, so the temperature rise of the block is smaller than expected. Since c = E/(mΔT) and E is the energy supplied, a smaller ΔT gives a larger c."
        },
        diagram: "measureC",
        example: {
          q: "A 1.0 kg aluminium block is heated. The joulemeter reading increases by 18 000 J and the temperature rises from 20.0 °C to 38.0 °C. Find c.",
          steps: [
            "c = E ÷ (mΔT) = 18 000 ÷ (1.0 × 18.0) = <b>1000 J kg<sup>−1</sup> °C<sup>−1</sup></b>",
            "This is higher than the standard value (about 900) because of energy loss."
          ]
        }
      },

      // ---------------- Section 2 ----------------
      {
        id: "hg-latent",
        section: "Change of state",
        title: 'E = <span class="mi">l</span>Δm',
        tag: "given",
        prompt: "Write the formula for energy needed to change state. Which l do you use for melting and which for boiling?",
        formula: "E = l Δm",
        symbols: [
          ["E", "energy needed to change the state", "J"],
          ["l", "specific latent heat: l<sub>f</sub> for fusion (melting), l<sub>v</sub> for vaporization (boiling)", "J kg<sup>−1</sup>"],
          ["Δm", "mass that changes state", "kg"]
        ],
        points: [
          "During melting or boiling the temperature stays <b>constant</b>, so there is no ΔT in this step.",
          "Melting/freezing → l<sub>f</sub>. Boiling/condensing → l<sub>v</sub>. For water: l<sub>f</sub> = 3.34 × 10<sup>5</sup>, l<sub>v</sub> = 2.26 × 10<sup>6</sup> J kg<sup>−1</sup>.",
          "Multi-stage problems (e.g. ice at −10 °C → water at 20 °C): add every stage: mcΔT (ice) + l<sub>f</sub>m + mcΔT (water).",
          "On a heating curve, the flat parts are changes of state. The steeper sloping part belongs to the substance with smaller c (ice warms faster than water)."
        ],
        traps: [
          "In experiments, Δm is the mass that actually melted or boiled away, not the total mass.",
          "Freezing and condensing <b>release</b> the same latent heat at constant temperature."
        ],
        diagram: "heatingCurve",
        example: {
          q: "A 500 W heater is placed in crushed ice at 0 °C (l<sub>f</sub> = 3.34 × 10<sup>5</sup> J kg<sup>−1</sup>). Assuming all the heater's energy goes to the ice, how long does it take to melt 0.20 kg of ice?",
          steps: [
            "E = lΔm = 3.34 × 10<sup>5</sup> × 0.20 = 6.68 × 10<sup>4</sup> J",
            "t = E ÷ P = 66 800 ÷ 500 = <b>134 s</b>"
          ]
        }
      },
      {
        id: "hg-why-constant",
        section: "Change of state",
        title: "Why temperature stays constant during a change of state",
        tag: "concept",
        prompt: "Energy is still supplied while ice melts, but the temperature does not rise. Explain using molecules.",
        points: [
          "During melting, the energy supplied is used to overcome the <b>attractive forces between molecules</b>. The <b>potential energy</b> of the molecules increases.",
          "The <b>average kinetic energy</b> of the molecules does not change, so the temperature stays constant.",
          "Boiling needs much more energy per kg than melting (l<sub>v</sub> &gt; l<sub>f</sub>): the molecules must be separated far apart, and the gas must push back the atmosphere as it expands."
        ],
        model: {
          q: "Explain, in terms of molecules, why the temperature of water stays at 100 °C while it boils.",
          a: "The energy supplied is used to overcome the intermolecular attractive forces and separate the molecules, so their potential energy increases. Their average kinetic energy remains unchanged, so the temperature stays constant."
        },
        traps: [
          "Do not say \"the energy is used to break the molecules\". The molecules stay whole; the forces/bonds <b>between</b> them are overcome."
        ]
      },
      {
        id: "hg-evaporation",
        section: "Change of state",
        title: "Evaporation vs boiling",
        tag: "concept",
        prompt: "Give three differences between evaporation and boiling. Why does evaporation cause cooling?",
        table: {
          head: ["", "Evaporation", "Boiling"],
          rows: [
            ["Temperature", "any temperature", "only at the boiling point"],
            ["Where", "only at the surface", "throughout the liquid (bubbles)"],
            ["Speed", "slow", "fast"],
            ["Liquid's temperature", "falls (cooling effect)", "stays constant"]
          ]
        },
        points: [
          "Cooling effect: the <b>faster (more energetic) molecules escape</b> from the surface. The average KE of the molecules left behind decreases, so the temperature falls.",
          "Evaporation is faster with: higher temperature, larger surface area, wind (moving air), lower humidity.",
          "Examples: sweating cools the body; you feel cold in the wind after swimming."
        ],
        diagram: "evaporation"
      },
      {
        id: "hg-measure-l",
        section: "Change of state",
        title: "Experiment: measuring latent heat",
        tag: "concept",
        prompt: "How do you measure l<sub>f</sub> of ice? Why is a control funnel used?",
        points: [
          "Set up two funnels of <b>crushed ice at 0 °C</b>, each with a heater. Switch on only one; the other is the <b>control</b>.",
          "After time t, the extra mass melted by the heater = m<sub>experiment</sub> − m<sub>control</sub>. Then l<sub>f</sub> = E ÷ (m<sub>experiment</sub> − m<sub>control</sub>).",
          "The control shows how much ice is melted by energy from the surroundings, so we can subtract it.",
          "Crushed ice gives good contact with the heater. Ice at 0 °C (already melting) needs no energy to warm up first.",
          "For l<sub>v</sub>: put a heater in water on an electronic balance. Once the water boils steadily, record the drop in mass Δm in time t. l<sub>v</sub> = Pt ÷ Δm."
        ],
        traps: [
          "For l<sub>v</sub>, energy lost to the surroundings means less water boils away, so the measured l<sub>v</sub> is <b>too large</b>."
        ],
        diagram: "latent",
        example: {
          q: "A 50 W heater is switched on for 300 s. In this time 52 g of water is collected from the experiment funnel and 8 g from the control funnel. Find l<sub>f</sub>.",
          steps: [
            "E = Pt = 50 × 300 = 15 000 J",
            "Mass melted by the heater = 52 − 8 = 44 g = 0.044 kg",
            "l<sub>f</sub> = 15 000 ÷ 0.044 = <b>3.41 × 10<sup>5</sup> J kg<sup>−1</sup></b>"
          ]
        }
      },

      // ---------------- Section 3 ----------------
      {
        id: "hg-conduction",
        section: "Heat transfer",
        title: "Conduction",
        tag: "concept",
        prompt: "How is energy conducted through a solid? Why are metals better conductors than non-metals?",
        points: [
          "Conduction: energy passes through a material <b>without the material itself moving</b>.",
          "Particles at the hot end vibrate more vigorously and pass energy to neighbouring particles through collisions.",
          "Metals have <b>free electrons</b>. They move fast and carry energy quickly through the metal, so metals are good conductors.",
          "Liquids and especially gases are poor conductors. Materials that <b>trap air</b> (wool, foam, double glazing) are good insulators."
        ],
        traps: [
          "A metal handle feels colder than a wooden one at the same temperature because the metal conducts energy away from your hand faster. Both are at the same temperature."
        ]
      },
      {
        id: "hg-convection",
        section: "Heat transfer",
        title: "Convection",
        tag: "concept",
        prompt: "Explain how a convection current forms in a beaker of water heated at the bottom.",
        points: [
          "Convection happens only in <b>fluids</b> (liquids and gases). The fluid itself moves and carries the energy.",
          "Fluid near the heater warms up, <b>expands</b> and becomes <b>less dense</b>, so it rises. Cooler, denser fluid sinks to take its place. This forms a convection current.",
          "So heaters go at the <b>bottom</b> (kettle element) and air-conditioners at the <b>top</b> of a room.",
          "Sea breeze (daytime): land warms faster than the sea, warm air above the land rises, and cooler air from the sea moves in."
        ],
        traps: [
          "No convection in solids (particles cannot flow) or in a vacuum.",
          "Say \"warm water rises\", not \"heat rises\"."
        ],
        diagram: "convection"
      },
      {
        id: "hg-radiation",
        section: "Heat transfer",
        title: "Radiation",
        tag: "concept",
        prompt: "How is energy transferred by radiation? Which surfaces are good absorbers and emitters?",
        points: [
          "Radiation transfers energy by <b>infrared</b> (electromagnetic waves). It needs <b>no medium</b> and can travel through a vacuum, e.g. from the Sun to the Earth.",
          "All objects emit radiation. A hotter object, or one with a larger surface area, emits more.",
          "<b>Dark, dull (matt)</b> surfaces are good absorbers <b>and</b> good emitters.",
          "<b>Light, shiny</b> surfaces are poor absorbers and poor emitters: they reflect radiation."
        ],
        traps: [
          "A good absorber is also a good emitter. Students often say a black surface is a good absorber but a poor emitter."
        ]
      },
      {
        id: "hg-vacuum-flask",
        section: "Heat transfer",
        title: "Applying all three: the vacuum flask",
        tag: "concept",
        prompt: "Explain how each part of a vacuum flask reduces energy transfer.",
        points: [
          "<b>Vacuum</b> between the double glass walls: no particles, so no conduction or convection across it.",
          "<b>Silvered surfaces</b> of the walls: reflect infrared, reducing energy transfer by radiation.",
          "<b>Stopper</b> (plastic/cork, a poor conductor): reduces conduction, and stops convection and evaporation at the top.",
          "Exam tip: name the part, then the process it reduces, then how."
        ],
        diagram: "flask"
      },

      // ---------------- Section 4 ----------------
      {
        id: "hg-pressure",
        section: "Gases and kinetic theory",
        title: "Pressure p = F/A",
        tag: "memorise",
        prompt: "Define pressure and give its SI unit. How do gas molecules produce pressure?",
        formula: `p = ${frac("F", "A")}`,
        symbols: [
          ["p", "pressure", "Pa (= N m<sup>−2</sup>)"],
          ["F", "force acting perpendicular to the surface", "N"],
          ["A", "area", "m<sup>2</sup>"]
        ],
        points: [
          "Use the force <b>perpendicular</b> to the surface (for a person standing, F = weight = mg).",
          "Gas pressure comes from molecules hitting the walls.",
          "Standard atmospheric pressure ≈ 1.01 × 10<sup>5</sup> Pa."
        ],
        traps: [
          "Area conversions: 1 cm<sup>2</sup> = 10<sup>−4</sup> m<sup>2</sup>; 1 mm<sup>2</sup> = 10<sup>−6</sup> m<sup>2</sup>."
        ],
        diagram: "pressure",
        example: {
          q: "A student of mass 60 kg stands on both feet. The total area of contact with the floor is 0.040 m<sup>2</sup>. (a) Find the pressure on the floor. (b) What is the pressure if she stands on one foot?",
          steps: [
            "(a) p = F/A = (60 × 9.81) ÷ 0.040 = <b>1.47 × 10<sup>4</sup> Pa</b>",
            "(b) Area halves → pressure doubles = <b>2.94 × 10<sup>4</sup> Pa</b>"
          ]
        }
      },
      {
        id: "hg-kelvin",
        section: "Gases and kinetic theory",
        title: "Absolute zero and the kelvin scale",
        tag: "memorise",
        prompt: "What is absolute zero? Convert 27 °C to kelvin.",
        formula: "T (K) = θ (°C) + 273",
        points: [
          "<b>Absolute zero</b> (0 K = −273 °C) is the lowest possible temperature. The molecules have their minimum kinetic energy.",
          "If a p–θ graph (fixed volume) is extended backwards, it meets p = 0 at −273 °C.",
          "A temperature <b>change</b> of 1 °C equals a change of 1 K.",
          "Gas-law ratios need temperature in <b>kelvin</b>, every time."
        ],
        traps: [
          "Doubling from 20 °C to 40 °C does <b>not</b> double the temperature: 293 K → 313 K."
        ],
        diagram: "kelvin"
      },
      {
        id: "hg-gas-laws",
        section: "Gases and kinetic theory",
        title: "The gas laws",
        tag: "memorise",
        prompt: "State Boyle's law, the pressure law and Charles' law, including what is kept constant.",
        formula: `${frac("p<sub>1</sub>V<sub>1</sub>", "T<sub>1</sub>")} = ${frac("p<sub>2</sub>V<sub>2</sub>", "T<sub>2</sub>")}`,
        table: {
          head: ["Law (fixed mass of gas)", "Kept constant", "Relation"],
          rows: [
            ["Boyle's law", "T", "p<sub>1</sub>V<sub>1</sub> = p<sub>2</sub>V<sub>2</sub>"],
            ["Pressure law", "V", "p<sub>1</sub>/T<sub>1</sub> = p<sub>2</sub>/T<sub>2</sub>"],
            ["Charles' law", "p", "V<sub>1</sub>/T<sub>1</sub> = V<sub>2</sub>/T<sub>2</sub>"]
          ]
        },
        points: [
          "All three need a <b>fixed mass</b> of gas.",
          "T must be in <b>kelvin</b>. p and V can be in any unit, as long as both sides match (kPa with kPa, cm<sup>3</sup> with cm<sup>3</sup>)."
        ],
        example: {
          q: "The air in a bicycle tyre is at 2.0 × 10<sup>5</sup> Pa and 17 °C. On a hot day the air warms to 47 °C. Assuming the volume stays constant, find the new pressure.",
          steps: [
            "T<sub>1</sub> = 17 + 273 = 290 K; T<sub>2</sub> = 47 + 273 = 320 K",
            "p<sub>2</sub> = p<sub>1</sub> × T<sub>2</sub>/T<sub>1</sub> = 2.0 × 10<sup>5</sup> × 320/290 = <b>2.21 × 10<sup>5</sup> Pa</b>",
            "Using °C would wrongly give 5.5 × 10<sup>5</sup> Pa."
          ]
        }
      },
      {
        id: "hg-gas-graphs",
        section: "Gases and kinetic theory",
        title: "Gas-law graphs",
        tag: "concept",
        prompt: "Sketch p against V and p against 1/V for Boyle's law. What does a V–θ (°C) graph look like?",
        points: [
          "Boyle's law: p–V is a <b>curve</b>; p–1/V is a <b>straight line through the origin</b>.",
          "Pressure law and Charles' law: p–T and V–T (in <b>kelvin</b>) are straight lines through the origin.",
          "Against θ in <b>°C</b>, the straight lines do <b>not</b> pass through the origin. Extended back, they meet the axis at −273 °C."
        ],
        traps: [
          "\"p is inversely proportional to V\" is correct. \"p decreases as V increases\" alone is not enough to show inverse proportion.",
          "Read the axis label: is it T / K or θ / °C?"
        ],
        diagram: "gasGraphs"
      },
      {
        id: "hg-pvnrt",
        section: "Gases and kinetic theory",
        title: "pV = nRT",
        tag: "given",
        prompt: "Write the ideal gas equation with the unit of each quantity. How do you find n from a mass?",
        formula: "pV = nRT",
        symbols: [
          ["p", "gas pressure", "Pa"],
          ["V", "volume of gas", "m<sup>3</sup>"],
          ["n", "number of moles", "mol"],
          ["R", "universal gas constant = 8.31", "J mol<sup>−1</sup> K<sup>−1</sup>"],
          ["T", "absolute temperature", "K"]
        ],
        points: [
          "n = mass ÷ molar mass. Number of molecules N = nN<sub>A</sub>.",
          "Volume in m<sup>3</sup>: 1 L = 10<sup>−3</sup> m<sup>3</sup>, 1 cm<sup>3</sup> = 10<sup>−6</sup> m<sup>3</sup>. Pressure in Pa: 1 kPa = 10<sup>3</sup> Pa.",
          "Holds for an ideal gas. Real gases behave like this at <b>low pressure and high temperature</b>."
        ],
        traps: [
          "T MUST be in kelvin. Using °C is the most common mistake."
        ],
        diagram: "molecules",
        example: {
          q: "A sealed gas cylinder of volume 0.020 m<sup>3</sup> contains gas at 3.0 × 10<sup>5</sup> Pa and 27 °C. (a) Find the number of moles of gas. (b) The cylinder is heated to 127 °C. Find the new pressure.",
          steps: [
            "(a) T = 27 + 273 = 300 K. n = pV/(RT) = (3.0 × 10<sup>5</sup> × 0.020) ÷ (8.31 × 300) = <b>2.41 mol</b>",
            "(b) V and n are constant, so p ∝ T: p<sub>2</sub> = 3.0 × 10<sup>5</sup> × 400/300 = <b>4.0 × 10<sup>5</sup> Pa</b>"
          ]
        }
      },
      {
        id: "hg-kinetic-assumptions",
        section: "Gases and kinetic theory",
        title: "Kinetic theory: assumptions",
        tag: "concept",
        prompt: "State the assumptions of the kinetic theory of an ideal gas. (Aim for at least four.)",
        points: [
          "A gas has a very large number of molecules moving <b>randomly</b>.",
          "The <b>volume of the molecules</b> is negligible compared with the volume of the container.",
          "All collisions (with each other and with the walls) are <b>perfectly elastic</b>.",
          "There are <b>no intermolecular forces</b> except during collisions.",
          "The <b>time of a collision</b> is negligible compared with the time between collisions."
        ],
        traps: [
          "Because there are no intermolecular forces, an ideal gas has no PE: its internal energy is all KE and depends only on T."
        ]
      },
      {
        id: "hg-explain-pressure",
        section: "Gases and kinetic theory",
        title: "Explaining the gas laws with molecules",
        tag: "concept",
        prompt: "Using kinetic theory, explain why the pressure of a gas rises when it is heated at constant volume.",
        points: [
          "<b>Gas pressure</b>: molecules hit the walls and rebound. Each collision has a <b>change of momentum</b>, so the wall feels a force. Force per unit area = pressure.",
          "<b>Boyle's law</b> (T constant, V decreases): average speed unchanged, but molecules hit the walls <b>more frequently</b> → pressure increases.",
          "<b>Pressure law</b> (V constant, T increases): molecules move faster, so they hit the walls <b>more frequently</b> and <b>harder</b> (larger change of momentum) → pressure increases.",
          "<b>Charles' law</b> (p constant, T increases): molecules move faster, so the volume must increase to keep the collision rate per unit area down and the pressure unchanged."
        ],
        model: {
          q: "A sealed can of gas is heated. Explain why the pressure increases.",
          a: "When the temperature rises, the average kinetic energy of the molecules increases, so they move faster. They collide with the walls more frequently and with a greater change of momentum each time. The average force on the walls increases, so the pressure increases."
        },
        diagram: "molecules"
      },
      {
        id: "hg-kinetic-eq",
        section: "Gases and kinetic theory",
        title: `pV = ⅓Nm⟨c²⟩`,
        tag: "given",
        prompt: "Write the kinetic theory equation. What does ⟨c²⟩ mean, and how do you get the r.m.s. speed?",
        formula: `pV = ${frac("1", "3")} N m ⟨c<sup>2</sup>⟩`,
        symbols: [
          ["p, V", "pressure and volume of the gas", "Pa, m<sup>3</sup>"],
          ["N", "number of molecules", "(no unit)"],
          ["m", "mass of ONE molecule", "kg"],
          ["⟨c<sup>2</sup>⟩", "mean square speed (average of c<sup>2</sup>)", "m<sup>2</sup> s<sup>−2</sup>"]
        ],
        points: [
          "Nm = total mass of the gas, so pV = ⅓M⟨c<sup>2</sup>⟩ where M is the total mass in kg.",
          "r.m.s. speed = √⟨c<sup>2</sup>⟩.",
          "Combined with pV = nRT: ⟨c<sup>2</sup>⟩ ∝ T. Double T (in K) → r.m.s. speed × √2."
        ],
        traps: [
          "Do not forget the square root at the end when asked for the r.m.s. speed."
        ],
        example: {
          q: "A container of volume 0.050 m<sup>3</sup> holds 0.060 kg of a gas at a pressure of 1.0 × 10<sup>5</sup> Pa. (a) Find the r.m.s. speed of the gas molecules. (b) The kelvin temperature is doubled at constant volume. Find the new r.m.s. speed.",
          steps: [
            "(a) ⟨c<sup>2</sup>⟩ = 3pV/(Nm) = (3 × 1.0 × 10<sup>5</sup> × 0.050) ÷ 0.060 = 2.5 × 10<sup>5</sup> m<sup>2</sup> s<sup>−2</sup>",
            "r.m.s. speed = √(2.5 × 10<sup>5</sup>) = <b>500 m s<sup>−1</sup></b>",
            "(b) ⟨c<sup>2</sup>⟩ ∝ T, so new speed = 500 × √2 = <b>707 m s<sup>−1</sup></b>"
          ]
        }
      },
      {
        id: "hg-ek",
        section: "Gases and kinetic theory",
        title: "Average molecular KE",
        tag: "given",
        prompt: "Write the formula for the average KE of one gas molecule. What does it depend on?",
        formula: `E<sub>K</sub> = ${frac("3RT", "2N<sub>A</sub>")}`,
        symbols: [
          ["E<sub>K</sub>", "AVERAGE kinetic energy of ONE molecule", "J"],
          ["R", "universal gas constant = 8.31", "J mol<sup>−1</sup> K<sup>−1</sup>"],
          ["T", "absolute temperature", "K"],
          ["N<sub>A</sub>", "Avogadro constant = 6.02 × 10<sup>23</sup>", "mol<sup>−1</sup>"]
        ],
        points: [
          "E<sub>K</sub> depends <b>only on T</b> (in K), not on the type of gas.",
          "At the same T, heavier molecules move more slowly but have the same average KE.",
          "Total KE of n moles of an ideal gas = (3/2)nRT."
        ],
        traps: [
          "Answers are tiny (about 10<sup>−21</sup> J). A big answer means you forgot N<sub>A</sub>."
        ],
        diagram: "ek",
        example: {
          q: "(a) Find the average kinetic energy of an air molecule at 27 °C. (b) At what temperature, in °C, would this average kinetic energy be doubled?",
          steps: [
            "(a) T = 300 K. E<sub>K</sub> = (3 × 8.31 × 300) ÷ (2 × 6.02 × 10<sup>23</sup>) = <b>6.21 × 10<sup>−21</sup> J</b>",
            "(b) E<sub>K</sub> ∝ T, so T must double: 600 K = 600 − 273 = <b>327 °C</b> (not 54 °C)"
          ]
        }
      },
      {
        id: "hg-real-gas",
        section: "Gases and kinetic theory",
        title: "Real gases vs ideal gases",
        tag: "concept",
        prompt: "Under what conditions does a real gas behave like an ideal gas? Why?",
        points: [
          "A real gas behaves like an ideal gas at <b>high temperature</b> and <b>low pressure</b>.",
          "Low pressure: molecules are far apart, so their own volume is negligible compared with the container.",
          "High temperature: molecules move fast, so the effect of intermolecular forces is negligible.",
          "At low temperature or high pressure, real gases deviate from pV = nRT and may liquefy."
        ]
      }
    ]
  });
})();
