// ---------------------------------------------------------------
//  App settings. This is the only file you need to edit to go live.
// ---------------------------------------------------------------
window.APP_CONFIG = {
  appName: "DSE Physics Companion",

  // Only Google accounts ending in this domain can sign in.
  allowedDomain: "plklsp.edu.hk",

  // Extra accounts allowed to sign in (e.g. a teacher's personal Gmail for testing).
  // Must also be added to firestore.rules.
  extraAllowedEmails: [],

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
