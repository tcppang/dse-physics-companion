// Sign-in and progress storage.
// With a Firebase config: Google sign-in (school domain only) + Firestore.
// Without one: preview mode, progress kept in this browser's localStorage.
(function () {
  const cfg = window.APP_CONFIG;
  const FB = "https://www.gstatic.com/firebasejs/10.12.2/";

  function emailAllowed(email) {
    email = (email || "").toLowerCase();
    return email.endsWith("@" + cfg.allowedDomain) || (cfg.extraAllowedEmails || []).map(e => e.toLowerCase()).includes(email);
  }

  // ---------- Preview mode ----------
  function localStore() {
    const KEY = "dsepc-progress-v1";
    const USER_KEY = "dsepc-preview-user";
    let listener = () => {};

    function readAll() {
      try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
    }
    function writeAll(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked: progress lasts this visit only */ }
    }
    let memory = readAll();

    function currentUser() {
      try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) { return memory.__user || null; }
    }

    return {
      mode: "preview",
      onUser(fn) { listener = fn; setTimeout(() => fn(currentUser()), 0); },
      async signIn() {
        const user = { uid: "preview", name: "Preview Student", email: "student@" + cfg.allowedDomain };
        memory.__user = user;
        try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) {}
        listener(user);
      },
      async signOut() {
        memory.__user = null;
        try { localStorage.removeItem(USER_KEY); } catch (e) {}
        listener(null);
      },
      async loadTopic(topicId) { return { ...(memory[topicId] || {}) }; },
      async saveCard(topicId, cardId, state) {
        memory[topicId] = { ...(memory[topicId] || {}), [cardId]: state };
        const { __user, ...rest } = memory;
        writeAll(rest);
      },
      async resetTopic(topicId) {
        delete memory[topicId];
        const { __user, ...rest } = memory;
        writeAll(rest);
      }
    };
  }

  // ---------- Firebase mode ----------
  function firebaseStore() {
    let fb = null;
    async function load() {
      if (fb) return fb;
      const [appMod, authMod, fsMod] = await Promise.all([
        import(FB + "firebase-app.js"),
        import(FB + "firebase-auth.js"),
        import(FB + "firebase-firestore.js")
      ]);
      const app = appMod.initializeApp(cfg.firebase);
      const auth = authMod.getAuth(app);
      let db;
      try {
        // Offline cache: iPads on patchy Wi-Fi keep working and sync later.
        db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache() });
      } catch (e) {
        db = fsMod.getFirestore(app);
      }
      fb = { auth, db, a: authMod, f: fsMod };
      return fb;
    }

    let user = null;
    return {
      mode: "firebase",
      onUser(fn) {
        load().then(({ auth, a, db, f }) => {
          a.onAuthStateChanged(auth, async (u) => {
            if (!u) { user = null; return fn(null); }
            if (!emailAllowed(u.email)) {
              await a.signOut(auth);
              user = null;
              return fn(null, "Please sign in with your school account (@" + cfg.allowedDomain + "). " + u.email + " is not allowed.");
            }
            user = { uid: u.uid, name: u.displayName || u.email, email: u.email };
            f.setDoc(f.doc(db, "users", u.uid), {
              name: user.name, email: user.email, lastActive: f.serverTimestamp()
            }, { merge: true }).catch(() => {});
            fn(user);
          });
        }).catch(() => fn(null, "Could not reach the sign-in service. Check your internet connection and reload."));
      },
      async signIn() {
        const { auth, a } = await load();
        const provider = new a.GoogleAuthProvider();
        provider.setCustomParameters({ hd: cfg.allowedDomain, prompt: "select_account" });
        try {
          await a.signInWithPopup(auth, provider);
        } catch (e) {
          if (e.code === "auth/popup-blocked") return a.signInWithRedirect(auth, provider);
          if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
          throw e;
        }
      },
      async signOut() {
        const { auth, a } = await load();
        await a.signOut(auth);
      },
      async loadTopic(topicId) {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "users", user.uid, "progress", topicId));
        return snap.exists() ? (snap.data().cards || {}) : {};
      },
      async saveCard(topicId, cardId, state) {
        const { db, f } = await load();
        await f.setDoc(f.doc(db, "users", user.uid, "progress", topicId), {
          cards: { [cardId]: state }, updated: f.serverTimestamp()
        }, { merge: true });
      },
      async resetTopic(topicId) {
        const { db, f } = await load();
        await f.deleteDoc(f.doc(db, "users", user.uid, "progress", topicId));
      }
    };
  }

  window.Store = cfg.firebase ? firebaseStore() : localStore();
})();
