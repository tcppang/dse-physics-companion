// Spaced-repetition scheduler for note cards.
// Again → see it again in 10 minutes; Hard/Good/Easy → push the next review further away.
// A card is "mastered" when the latest rating is Good/Easy and it was rated Good/Easy
// on at least two different days.
(function (root) {
  const MIN = 60 * 1000;
  const DAY = 24 * 60 * MIN;
  const RATINGS = ["again", "hard", "good", "easy"];

  function dayKey(t) {
    const d = new Date(t);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function endOfToday(now) {
    const d = new Date(now);
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  // Returns a new state; never mutates the old one.
  function schedule(prev, rating, now) {
    if (!RATINGS.includes(rating)) throw new Error("Unknown rating: " + rating);
    const s = prev
      ? { ...prev, goodDays: [...(prev.goodDays || [])], history: [...(prev.history || [])] }
      : { reps: 0, interval: 0, ease: 2.5, goodDays: [], history: [] };

    if (rating === "again") {
      s.reps = 0;
      s.interval = 0;
      s.ease = Math.max(1.3, s.ease - 0.2);
      s.due = now + 10 * MIN;
    } else {
      let days;
      if (rating === "hard") {
        days = s.reps === 0 ? 1 : Math.max(1, Math.round(s.interval * 1.2));
        s.ease = Math.max(1.3, s.ease - 0.15);
      } else if (rating === "good") {
        days = s.reps === 0 ? 2 : s.reps === 1 ? 5 : Math.max(s.interval + 1, Math.round(s.interval * s.ease));
      } else {
        days = s.reps === 0 ? 4 : Math.max(s.interval + 1, Math.round(s.interval * s.ease * 1.3));
        s.ease = s.ease + 0.15;
      }
      s.reps += 1;
      s.interval = days;
      s.due = now + days * DAY;
      if (rating === "good" || rating === "easy") {
        const k = dayKey(now);
        if (!s.goodDays.includes(k)) s.goodDays.push(k);
        s.goodDays = s.goodDays.slice(-5);
      }
    }
    s.last = now;
    s.lastRating = rating;
    s.history.push({ r: rating, t: now });
    s.history = s.history.slice(-20);
    return s;
  }

  function status(s) {
    if (!s || !s.lastRating) return "new";
    if (s.lastRating === "again" || s.lastRating === "hard") return "learning";
    return (s.goodDays || []).length >= 2 ? "mastered" : "reviewing";
  }

  function isDue(s, now) {
    return !!s && s.due <= endOfToday(now);
  }

  function preview(prev, rating, now) {
    const next = schedule(prev, rating, now);
    if (rating === "again") return "10 min";
    return next.interval === 1 ? "1 day" : next.interval + " days";
  }

  const api = { schedule, status, isDue, preview, dayKey, RATINGS, DAY, MIN };
  root.SRS = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
