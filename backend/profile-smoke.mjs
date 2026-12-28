// Exercises only the account created here. Run with --env-file=.env.local.
import assert from "node:assert/strict";
import postgres from "postgres";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
const e = process.env;
const remote = process.argv.includes("--remote");
const sql = postgres(e.DIRECT_URL, { max: 1 });
const email = "profile-" + randomUUID() + "@example.com";
const password = randomUUID();
let token,
  id,
  deleted = false;
async function login(path) {
  const response = await fetch(e.AUTH_URL + "/" + path + "/email", {
    method: "POST",
    headers: {
      "x-api-key": e.AUTH_PUBLISHABLE_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({ email, password, name: "Profile test" }),
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.user.email, email);
  id = data.user.id;
  token = data.token;
  assert.ok(token);
}
async function call(path, body, status = 200) {
  const profile = path === "/me";
  const url =
    (profile ? e.EXPO_PUBLIC_API_URL : e.EXPO_PUBLIC_CLOSET_URL) + path;
  const req = new Request(url, {
    method: body ? (profile ? "PUT" : "POST") : "GET",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const response = remote
    ? await fetch(req)
    : await (await import(profile ? "./index.ts" : "./closet.ts")).default(req);
  console.log(req.method, path, response.status);
  assert.equal(response.status, status);
  return response.json();
}
try {
  await login("sign-up");
  const choices = { styles: ["Classic"], palette: [], occasions: [] };
  const settings = {
    location: "City",
    autoSave: false,
    notifications: true,
    showPhoto: false,
  };
  await call(
    "/me",
    { ...choices, settings: { ...settings, autoSave: "false" } },
    400,
  );
  await call("/me", { ...choices, settings, name: "Edited name" });
  await call("/me", { ...choices, styles: ["Minimal"] });
  await login("sign-in");
  const result = await call("/me");
  assert.equal(result.name, "Edited name");
  assert.deepEqual(result.settings, settings);
  assert.deepEqual(result.preferences.styles, ["Minimal"]);
  await call("/account/delete", { confirmEmail: "wrong" }, 400);
  const image = (
    await sharp({
      create: { width: 60, height: 60, channels: 3, background: "red" },
    })
      .jpeg()
      .toBuffer()
  ).toString("base64");
  assert.equal((await call("/avatar")).avatar_url, null);
  await call("/avatar", {photo: "invalid!"}, 400);
  const first = (await call("/avatar", {photo: image})).avatar_url;
  assert.ok((await fetch(first)).ok);
  assert.equal((await call("/try-on")).photo, null);
  const second = (await call("/avatar", {photo: image})).avatar_url;
  assert.ok(!(await fetch(first)).ok);
  assert.ok((await fetch(second)).ok);
  await call("/avatar", {photo: null});
  assert.ok(!(await fetch(second)).ok);
  assert.equal((await call("/avatar")).avatar_url, null);
  const avatar = (await call("/avatar", {photo: image})).avatar_url;
  assert.ok((await fetch((await call("/avatar")).avatar_url)).ok);
  await call(
    "/items",
    {
      id: randomUUID(),
      manual: true,
      items: [
        {
          image,
          productId: "1",
          view: "front",
          category: "Top",
          name: "Test",
          color: "red",
          box: [0, 0, 1000, 1000],
        },
      ],
    },
    201,
  );
  const item = (await call("/items")).items[0];
  const url = item.views[0].url;
  assert.ok((await fetch(url)).ok);
  await call("/account/delete", { confirmEmail: email });
  deleted = true;
  assert.ok(!(await fetch(avatar)).ok);
  assert.equal((await fetch(url)).ok, false);
  assert.equal(
    (await sql`select user_id from wardrobe_profiles where user_id=${id}`)
      .length,
    0,
  );
  await call("/items", undefined, 401);
  console.log(
    "Profile, preferences, private object cleanup and revocation passed",
  );
} finally {
  if (id && !deleted) {
    const { cleanCloset } = await import("./closet-smoke.mjs");
    await cleanCloset(sql, id);
    await sql`delete from wardrobe_profiles where user_id=${id}`;
    const r = await fetch(
      e.AUTH_URL + "/admin/users/" + encodeURIComponent(id),
      { method: "DELETE", headers: { "x-api-key": e.AUTH_SECRET_KEY } },
    );
    console.log("Test account cleanup", r.status);
  }
  await sql.end();
}
