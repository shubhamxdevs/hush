// Only run against a disposable local database and API.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const start = async (path, body, acct = {}, status = 200) => {
  const res = await fetch("http://127.0.0.1:4178/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Origin: "http://localhost:5173",
      "x-hush": "1",
      "x-owner": acct.id || "",
      Cookie: acct.cookie || "",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(res.status, status, JSON.stringify(data));
  if (res.headers.get("set-cookie"))
    data.cookie = res.headers.get("set-cookie").split(";")[0];
  return data;
};
const user = {
  name: "Test",
  email: randomUUID() + "@example.com",
  password: randomUUID(),
};
const a = await start("signup", user),
  b = await start("signup", { ...user, email: randomUUID() + "@example.com" });
const login = await start("login", user);
assert.equal(a.id, login.id);
const item = {
  id: randomUUID(),
  edit: randomUUID(),
  kind: "wish",
  by: "Test",
  category: "Movies",
  day: "2027-01-01",
  stamp: Date.now(),
  text: "Sample movie",
  rev: 0,
};
assert.equal((await start("item", item, a)).rev, 1);
assert.equal((await start("item", item, a)).rev, 1);
assert.equal((await start("items", null, login))[0].by, "Test");
assert.equal((await start("items", null, b)).length, 0);
await start("items", null, { ...b, id: a.id }, 401);
assert.equal(
  (await start("item", { ...item, edit: randomUUID() }, a)).conflict.rev,
  1,
);
assert.equal(
  (await start("item", { ...item, edit: randomUUID(), rev: 1, done: true }, a))
    .rev,
  2,
);
await start("item", { ...item, edit: randomUUID(), rev: 2, deleted: true }, a);
assert.equal((await start("items", null, a))[0].deleted, true);
function make(kind, fields) {
  return {
    id: randomUUID(),
    edit: randomUUID(),
    day: item.day,
    stamp: Date.now(),
    rev: 0,
    kind,
    ...fields,
  };
}
const category = make("category", { text: "Wrist watches" });
const skill = make("skill", { text: "Drawing", goal: 20, unit: "hours" });
const practice = make("practice", {
  text: "Lines",
  count: 1.5,
  skillId: skill.id,
});
const profile = make("profile", {
  id: "00000000-0000-4000-8000-000000000001",
  text: "One",
  bio: "First",
  avatar: "data:image/jpeg;base64,/9j/2Q==",
});
for (const row of [
  category,
  skill,
  practice,
  profile,
  make("wish", { category: category.text, text: "Sample watch" }),
]) {
  assert.equal((await start("item", row, a)).rev, 1);
}
const rows = await start("items", null, login);
for (const record of [category, skill, practice, profile]) {
  const found = rows.find((x) => x.id === record.id);
  for (const field in record)
    if (field !== "rev") assert.equal(found[field], record[field]);
}
assert.equal((await start("items", null, b)).length, 0);
await start("item", { ...profile, text: "Two", avatar: "" }, b);
assert.equal((await start("items", null, b))[0].text, "Two");
assert.equal(
  (await start("items", null, a)).find((r) => r.kind === "profile").text,
  "One",
);
await start("item", make("category", { text: " " }), a, 400);
await start(
  "item",
  make("skill", { text: "Typing", unit: "", goal: -1 }),
  a,
  400,
);
await start("item", make("practice", { count: -1, skillId: skill.id }), a, 400);
await start(
  "item",
  make("profile", { text: "Test", avatar: "invalid" }),
  a,
  400,
);
await start("item", { ...profile, edit: randomUUID(), rev: 1, avatar: "" }, a);
assert.equal(
  (await start("items", null, a)).find((r) => r.kind === "profile").avatar,
  "",
);
await start("logout", {}, a);
await start("items", null, a, 401);
console.log(
  "PASS: auth, profile, categories, skills, sessions, wishlist, cross-account isolation, idempotency, conflict, update, delete and logout",
);
