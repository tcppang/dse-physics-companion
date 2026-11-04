// Run with: node test-store-api.js
// Both storage back-ends (preview and Firebase) must offer exactly the same functions,
// so nothing that works in the demo can be missing on the live site.
const fs = require("fs");
const assert = require("assert");
const src = fs.readFileSync(__dirname + "/public/js/store.js", "utf8");
function storeFor(firebase) {
  const window = { APP_CONFIG: { allowedDomain: "plklsp.edu.hk", teacherEmails: [], extraAllowedEmails: [], firebase } };
  new Function("window", "localStorage", src)(window, { getItem: () => null, setItem() {}, removeItem() {} });
  return window.Store;
}
const preview = storeFor(null), live = storeFor({ projectId: "x" });
const fns = (o) => Object.keys(o).filter((k) => typeof o[k] === "function").sort();
const missingLive = fns(preview).filter((k) => !fns(live).includes(k));
const missingPreview = fns(live).filter((k) => !fns(preview).includes(k));
assert.deepEqual(missingLive, [], "missing on the live (Firebase) store: " + missingLive.join(", "));
assert.deepEqual(missingPreview, [], "missing on the preview store: " + missingPreview.join(", "));
// the live store's functions must really talk to Firebase, not to the browser's storage
for (const k of fns(live)) assert.ok(!/localStorage|read\(|write\(/.test(live[k].toString()) || k === "onUser", "live " + k + " uses local storage");
console.log("store API tests passed:", fns(live).length, "functions in both");
