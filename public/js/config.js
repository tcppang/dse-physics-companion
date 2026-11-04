// ---------------------------------------------------------------
//  App settings. This is the only file you need to edit to go live.
// ---------------------------------------------------------------
window.APP_CONFIG = {
  appName: "DSE Physics Companion",

  // Only Google accounts ending in this domain can sign in.
  allowedDomain: "plklsp.edu.hk",

  // Teacher accounts: these open the class dashboard instead of the student view.
  // They can be school or personal Google accounts.
  // Must match the list in firestore.rules, which is what actually grants access to student data.
  teacherEmails: ["tcppang819@gmail.com", "tcp@plklsp.edu.hk"],

  // Extra (non-teacher) accounts allowed to sign in, e.g. a test account.
  // Must also be added to firestore.rules.
  extraAllowedEmails: [],

  // Physics groups. Students on the uploaded student list get their group automatically;
  // anyone else chooses from this list (only while no student list has been uploaded).
  classes: ["41-PHY", "42-PHY", "51-PHY", "52-PHY", "61-PHY", "62-PHY"],

  // Paste the config from Firebase console → Project settings → Your apps → Web app.
  // Leave as null to run in preview mode (progress saved on this device only).
  firebase: {
    apiKey: "AIzaSyBoLl-7HALSrMEmhujIge_ZtwMtxauVmow",
    authDomain: "dse-flashcard.firebaseapp.com",
    projectId: "dse-flashcard",
    storageBucket: "dse-flashcard.firebasestorage.app",
    messagingSenderId: "1018842002555",
    appId: "1:1018842002555:web:814076e2649ca51ce61ede"
  },
  /* Example:
  firebase: {
    apiKey: "AIza...",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef"
  },
  */

  // Review settings
  newCardsPerSession: 10,

  // Streak: cards a student must review in a day for it to count
  dailyGoal: 5,

  // Class challenge: default weekly XP goal per group (teachers can change it each week on the dashboard)
  classGoal: 4000,

  // Boss battles unlock when this share of a unit's cards is mastered
  bossUnlock: 0.6
};
