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
  teacherEmails: ["teacher@plklsp.edu.hk"],

  // Extra (non-teacher) accounts allowed to sign in, e.g. a test account.
  // Must also be added to firestore.rules.
  extraAllowedEmails: [],

  // Physics groups. Students on the uploaded student list get their group automatically;
  // anyone else chooses from this list (only while no student list has been uploaded).
  classes: ["41-PHY", "42-PHY", "51-PHY", "52-PHY", "61-PHY", "62-PHY"],

  // Paste the config from Firebase console → Project settings → Your apps → Web app.
  // Leave as null to run in preview mode (progress saved on this device only).
  firebase: null,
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
  newCardsPerSession: 10
};
