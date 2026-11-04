# Database rules test

Checks `firestore.rules` against the Firestore emulator: who can read and write student data, the
student list, the week's settings and the class-challenge totals. It needs Java and the Firebase CLI.

```bash
cd tests
npm install @firebase/rules-unit-testing@3 firebase@10
printf '{ "firestore": { "rules": "../firestore.rules" }, "emulators": { "firestore": { "port": 8085 }, "ui": { "enabled": false } } }' > firebase.json
firebase emulators:exec --project demo-dse --only firestore "node rules.test.js ../firestore.rules"
```
