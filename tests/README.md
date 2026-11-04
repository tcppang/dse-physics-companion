# Database rules test

Checks `firestore.rules` against the Firestore emulator: who can read and write student data, the
student list, the week's settings and the class-challenge totals. It needs Java and the Firebase CLI.

```bash
cd tests
npm install @firebase/rules-unit-testing@3 firebase@10
printf '{ "firestore": { "rules": "../firestore.rules" }, "emulators": { "firestore": { "port": 8085 }, "ui": { "enabled": false } } }' > firebase.json
firebase emulators:exec --project demo-dse --only firestore "node rules.test.js ../firestore.rules"
```

# End-to-end test (the real site code in Firebase mode)

Runs the actual app in a browser against local Auth + Firestore emulators with the real `firestore.rules`:
teacher sign-in (both teacher accounts), student-list upload, week settings, a student on the list
(welcome badge, answering, streak, XP, class challenge, amendment, boss result), a student not on the list,
and the teacher checking the amendment. Run it before every deploy.

```bash
cd tests
npm install @firebase/rules-unit-testing@3 firebase@10 xlsx@0.18.5 playwright
printf '{ "firestore": { "rules": "../firestore.rules" }, "emulators": { "auth": { "port": 9099 }, "firestore": { "port": 8085 }, "ui": { "enabled": false } } }' > firebase.json
(cd ../public && python3 -m http.server 8768 &)
firebase emulators:exec --project demo-dse --only auth,firestore "node e2e.test.js . node_modules/firebase node_modules/xlsx/dist/xlsx.full.min.js"
```
(`e2e.test.js` reads the student list from `roster.csv` in the folder given first; copy `e2e-roster.csv` there as `roster.csv`.)

Also run `node test-store-api.js` (in the project folder): it checks that the demo and live storage offer the same functions.
