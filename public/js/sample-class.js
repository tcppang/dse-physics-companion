// Preview mode only: a made-up class so the teacher dashboard has something to show.
// Never used once Firebase is configured.
(function () {
  function build() {
    const S = window.SRS;
    const topic = window.TOPICS[0];
    let seed = 20261103;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const now = Date.now();
    // Cards students typically find harder get a higher difficulty.
    const hard = { "hg-explain-pressure": 0.35, "hg-kinetic-eq": 0.3, "hg-ek": 0.25, "hg-measure-l": 0.3, "hg-why-constant": 0.25,
      "hg-gas-graphs": 0.2, "hg-internal-energy": 0.2, "hg-measure-c": 0.2, "hg-kinetic-assumptions": 0.15, "hg-real-gas": 0.15 };
    const students = [];
    const classes = ["51-PHY", "52-PHY"];
    for (let i = 0; i < 24; i++) {
      const ability = 0.25 + rnd() * 0.7;
      const reach = Math.floor(topic.cards.length * Math.min(1, 0.15 + ability * 1.1 * rnd() + 0.2));
      const cards = {};
      let last = 0;
      topic.cards.slice(0, reach).forEach((card) => {
        let s = null;
        let t = now - (3 + Math.floor(rnd() * 18)) * S.DAY;
        const tries = 1 + Math.floor(rnd() * 3);
        for (let k = 0; k < tries && t < now; k++) {
          const p = ability - (hard[card.id] || 0) + rnd() * 0.3 - 0.15;
          const r = p > 0.75 ? "easy" : p > 0.45 ? "good" : p > 0.3 ? "hard" : "again";
          s = S.schedule(s, r, t);
          last = Math.max(last, t);
          t += (r === "again" ? 1 : s.interval) * S.DAY;
        }
        if (s) cards[card.id] = s;
      });
      const cls = classes[i % 2];
      students.push({
        uid: "sample-" + i, name: "Sample student " + String(i + 1).padStart(2, "0"),
        email: "sample" + (i + 1) + "@example.edu.hk", class: cls, classNo: Math.floor(i / 2) + 1,
        lastActive: last, progress: { [topic.id]: cards }
      });
    }
    // Two students who signed in but never rated anything
    students.push({ uid: "sample-x1", name: "Sample student 25", email: "sample25@example.edu.hk", class: "51-PHY", classNo: 13, lastActive: now - 9 * S.DAY, progress: {} });
    students.push({ uid: "sample-x2", name: "Sample student 26", email: "sample26@example.edu.hk", class: "52-PHY", classNo: 13, lastActive: 0, progress: {} });
    return students;
  }
  window.SampleClass = { build };
})();
