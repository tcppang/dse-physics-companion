const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, setDoc, getDoc, updateDoc, deleteDoc, increment } = require("firebase/firestore");
const fs = require("fs");
(async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-dse", firestore: { rules: fs.readFileSync(process.argv[2], "utf8"), host: "127.0.0.1", port: 8085 } });
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "users/s1"), { email: "s1@plklsp.edu.hk", class: "51-PHY" });
    await setDoc(doc(db, "users/s2"), { email: "s2@plklsp.edu.hk", class: "52-PHY" });
  });
  const as = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const s1 = as("s1", "s1@plklsp.edu.hk"), teacher = as("t1", "tcp@plklsp.edu.hk"), outsider = as("x1", "someone@gmail.com");
  const W = "w2026-11-02", id = `challenge/${W}_51-PHY`;
  const results = [];
  const check = async (name, p, ok) => { try { await (ok ? assertSucceeds(p) : assertFails(p)); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message]); } };

  await check("student adds XP to own group (create)", setDoc(doc(s1, id), { week: W, group: "51-PHY", xp: 20, reviews: 1 }, { merge: true }), true);
  await check("student adds XP to own group (increment)", setDoc(doc(s1, id), { week: W, group: "51-PHY", xp: increment(20), reviews: increment(1) }, { merge: true }), true);
  await check("boss bonus +100 XP, 0 reviews", setDoc(doc(s1, id), { week: W, group: "51-PHY", xp: increment(100), reviews: increment(0) }, { merge: true }), true);
  await check("student CANNOT add to another group", setDoc(doc(s1, `challenge/${W}_52-PHY`), { week: W, group: "52-PHY", xp: 20, reviews: 1 }), false);
  await check("student CANNOT add 500 XP at once", setDoc(doc(s1, id), { week: W, group: "51-PHY", xp: increment(500), reviews: increment(1) }, { merge: true }), false);
  await check("student CANNOT lower the total", updateDoc(doc(s1, id), { xp: 5 }), false);
  await check("student CANNOT add extra fields", setDoc(doc(s1, id), { week: W, group: "51-PHY", xp: increment(10), reviews: increment(1), hacked: true }, { merge: true }), false);
  await check("student CANNOT use a mismatched document id", setDoc(doc(s1, `challenge/${W}_51-PHY-x`), { week: W, group: "51-PHY", xp: 20, reviews: 1 }), false);
  await check("student CANNOT delete the total", deleteDoc(doc(s1, id)), false);
  await check("student can read class challenge", getDoc(doc(s1, `challenge/${W}_52-PHY`)), true);
  await check("non-school account CANNOT read class challenge", getDoc(doc(outsider, id)), false);
  await check("teacher can delete a total", deleteDoc(doc(teacher, id)), true);
  await check("student CANNOT read another student", getDoc(doc(s1, "users/s2")), false);
  await check("teacher can read a student", getDoc(doc(teacher, "users/s2")), true);
  await check("student CANNOT change the week's settings", setDoc(doc(s1, "settings/week"), { week: W, focus: {}, goal: {} }), false);
  await check("teacher can change the week's settings", setDoc(doc(teacher, "settings/week"), { week: W, focus: { "51-PHY": "wave" }, goal: { "51-PHY": 2500 } }), true);
  await check("student can read the week's settings", getDoc(doc(s1, "settings/week")), true);
  await check("student adds XP to own record", setDoc(doc(s1, "users/s1"), { xpTotal: increment(20), xpDays: { "2026-11-04": increment(20) } }, { merge: true }), true);
  results.forEach((r) => console.log(r.join("  ")));
  console.log(results.filter((r) => r[0] === "PASS").length, "/", results.length, "passed");
  await env.cleanup();
  process.exit(results.some((r) => r[0] === "FAIL") ? 1 : 0);
})();
