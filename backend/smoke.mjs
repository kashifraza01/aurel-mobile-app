// Run with node --env-file=.env.local backend/smoke.mjs against a test project.
import { randomBytes, createHash } from "node:crypto";
import postgres from "postgres";
import assert from "node:assert/strict";
const {
  AUTH_URL,
  AUTH_PUBLISHABLE_KEY,
  AUTH_SECRET_KEY,
  EXPO_PUBLIC_API_URL,
  DIRECT_URL,
} = process.env;
const headers = {
  "Content-Type": "application/json",
  "x-api-key": AUTH_PUBLISHABLE_KEY,
};
const accounts = [];
const random = () => randomBytes(32).toString("hex");
const request = async (path, token, body, method = body ? "POST" : "GET") => {
  const r = await fetch(EXPO_PUBLIC_API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  console.log(method, path, r.status);
  return r;
};
async function auth(path, body, token) {
  const r = await fetch(AUTH_URL + path, {
    method: "POST",
    headers: token ? { ...headers, Authorization: "Bearer " + token } : headers,
    body: JSON.stringify(body),
  });
  console.log(path, r.status);
  assert.ok(r.ok);
  return r.json();
}
async function signup() {
  const data = {
    email: "aurel-" + random().slice(0, 16) + "@example.com",
    password: random(),
  };
  const { user, token } = await auth("/sign-up/email", {
    name: "Aurel Test",
    ...data,
  });
  assert.ok(user.id);
  accounts.push(user.id);
  assert.ok(token);
  if (process.argv.includes("--try-on")) {
    const sql = postgres(DIRECT_URL, { max: 1 });
    try {
      await sql`insert into wardrobe_profiles(user_id,email,name) values(${user.id},${data.email},'Aurel Test')`;
    } finally {
      await sql.end();
    }
    return token;
  }
  await auth("/sign-out", {}, token);
  assert.equal((await request("/me", token)).status, 401);
  return (await auth("/sign-in/email", data)).token;
}
try {
  const token = await signup();
  const other = await signup();
  if (process.argv.includes("--try-on")) {
    await (await import("./closet-smoke.mjs")).testTryOn(token, other);
  } else {
    const prefs = {
      styles: ["Classic"],
      occasions: ["Date night"],
      palette: [],
    };
    assert.equal(
      (await request("/me", token, { ...prefs, userId: accounts[1] }, "PUT"))
        .status,
      400,
    );
    assert.equal(
      (await request("/me", token, { ...prefs, styles: ["invalid"] }, "PUT"))
        .status,
      400,
    );
    assert.equal((await request("/me", token, prefs, "PUT")).status, 200);
    assert.deepEqual(
      (await (await request("/me", token)).json()).preferences,
      prefs,
    );
    assert.equal(
      (await (await request("/me", other)).json()).preferences,
      null,
    );
    const verifier = random();
    const challenge = createHash("sha256").update(verifier).digest("hex");
    const { code } = await (
      await request("/grant", token, { challenge })
    ).json();
    assert.ok(code);
    assert.equal(
      (await request("/exchange", "", { code, verifier: random() })).status,
      401,
    );
    const result = await (
      await request("/exchange", "", { code, verifier })
    ).json();
    assert.ok(result?.token === token);
    assert.equal(
      (await request("/exchange", "", { code, verifier })).status,
      401,
    );
    console.log("Profile isolation and code exchange passed");
    if (process.argv.includes("--closet"))
      await (await import("./closet-smoke.mjs")).testCloset(token, other);
  }
} catch (e) {
  console.error(
    e.name,
    e.code,
    e.stack?.split("\n").find((x) => x.includes("smoke.mjs")),
  );
  process.exitCode = 1;
} finally {
  const sql = postgres(DIRECT_URL, { max: 1 });
  for (const id of accounts) {
    if (process.argv.includes("--closet") || process.argv.includes("--try-on"))
      await (await import("./closet-smoke.mjs")).cleanCloset(sql, id);
    await sql`delete from wardrobe_profiles where user_id=${id}`;
    const r = await fetch(AUTH_URL + "/admin/users/" + encodeURIComponent(id), {
      method: "DELETE",
      headers: { "x-api-key": AUTH_SECRET_KEY },
    });
    console.log("Test user cleanup", r.status);
    if (!r.ok) process.exitCode = 1;
  }
  await sql.end();
}
