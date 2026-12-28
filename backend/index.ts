/// <reference types="node" />
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const db = drizzle(
  postgres(process.env.DATABASE_URL!, {
    max: 3,
    prepare: false,
    idle_timeout: 20,
  }),
);
const profiles = pgTable("wardrobe_profiles", {
  userId: text("user_id").primaryKey(),
  email: text().notNull(),
  name: text().notNull(),
  preferences: jsonb(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
const grants = pgTable("login_grants", {
  hash: text("code_hash").primaryKey(),
  challenge: text().notNull(),
  sealed: text("sealed_token").notNull(),
  expires: timestamp("expires_at", { withTimezone: true }).defaultNow(),
});
const allowed = {
  styles: ["Classic", "Minimal", "Casual", "Tailored", "Sporty", "Bohemian"],
  palette: [
    "Ivory",
    "Charcoal",
    "Camel",
    "Olive",
    "Sage",
    "Espresso",
    "Burgundy",
    "Terracotta",
    "Taupe",
  ],
  occasions: ["Everyday", "Work", "Date night", "Travel", "Events", "Active"],
};
function valid(input: Record<string, unknown>) {
  return (
    input &&
    Object.keys(input).length === 3 &&
    Object.entries(allowed).every(([key, list]) => {
      const values = input[key];
      return (
        Array.isArray(values) &&
        values.length <= list.length &&
        new Set(values).size === values.length &&
        values.every((x) => list.includes(x))
      );
    })
  );
}
const headers = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "Content-Type, Authorization",
  "access-control-allow-methods": "GET, PUT, POST, OPTIONS",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers });
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const hex = /^[a-f0-9]{64}$/;

// Only an opaque, single-use code travels via the app scheme. The app also
// has to prove it initiated this login by presenting its original verifier.
async function issue(token: string, challenge: string) {
  const key = randomBytes(32);
  const code = key.toString("hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(token), cipher.final()]);
  const sealed = Buffer.concat([iv, cipher.getAuthTag(), data]).toString(
    "base64",
  );
  await db.delete(grants).where(lt(grants.expires, sql`now()`));
  await db.insert(grants).values({ hash: hash(code), challenge, sealed });
  return json({ code });
}
async function exchange(code: string, verifier: string) {
  if (!hex.test(code) || !hex.test(verifier)) return json(null, 400);
  const [grant] = await db
    .delete(grants)
    .where(
      and(
        eq(grants.hash, hash(code)),
        eq(grants.challenge, hash(verifier)),
        gt(grants.expires, sql`now()`),
      ),
    )
    .returning();
  if (!grant) return json(null, 401);
  const data = Buffer.from(grant.sealed, "base64");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(code, "hex"),
    data.subarray(0, 12),
  );
  decipher.setAuthTag(data.subarray(12, 28));
  return json({
    token: Buffer.concat([
      decipher.update(data.subarray(28)),
      decipher.final(),
    ]).toString(),
  });
}

function page(reset: boolean) {
  const nonce = randomBytes(18).toString("base64");
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>AUREL</title><style nonce="${nonce}">body{margin:12vh auto;width:88%;max-width:390px;background:#f8f5ee;color:#22241d;text-align:center;font:17px sans-serif}h2{font:26px Georgia;letter-spacing:.4em}input,button,a{display:block;box-sizing:border-box;font:inherit;padding:14px;width:100%;border:1px solid #82796a;border-radius:9px;margin:16px auto}button,a{color:white;background:#545632}</style>
 <h2>AUREL</h2><p id="msg">${reset ? "Choose a new password." : "Completing Google sign-in…"}</p>
 ${reset ? '<form><input type="password" placeholder="New password" autocomplete="new-password" required minlength="8"><button>Reset password</button></form>' : ""}
 <script nonce="${nonce}">
 const params=new URLSearchParams(location.search);
 const fragment=new URLSearchParams(location.hash.slice(1));
 history.replaceState(null,"",location.pathname);
 const msg=document.querySelector("#msg");
 ${
   reset
     ? `
 document.querySelector("form").onsubmit=async e=>{
 e.preventDefault();
 try{
 const r=await fetch("/reset",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:params.get("token"),newPassword:document.querySelector("input").value})});
 if(!r.ok)throw Error();
 e.target.remove();msg.textContent="Password updated. Return to AUREL to log in.";
 }catch{msg.textContent="Reset failed. Try again or request a fresh link."}
 };`
     : `
 (async()=>{
 try{
 const token=fragment.get("token");
 if(!token)throw Error();
 const r=await fetch("/grant",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({challenge:params.get("challenge")})});
 if(!r.ok)throw Error();
 const {code}=await r.json();
 // Older installed clients did not send a scheme. Never accept an arbitrary return URI.
 const scheme=params.get("app")==="aurel"?"aurel":"kashify";
 const a=document.createElement("a");a.href=scheme+"://login?code="+encodeURIComponent(code);
 a.textContent="Return to AUREL";document.body.append(a);msg.textContent="Sign-in complete.";location.replace(a.href);
 }catch{msg.textContent="Sign-in failed. Close this page and try again."}
 })();`
 }
 </script>`,
    {
      headers: {
        ...headers,
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'`,
      },
    },
  );
}

export default async function handler(req: Request): Promise<Response> {
  const path = new URL(req.url).pathname;
  const method = req.method;
  if (method === "OPTIONS") return new Response(null, { headers, status: 204 });
  if (method === "GET" && (path === "/reset" || path === "/google"))
    return page(path === "/reset");
  const authHeaders = {
    "x-api-key": process.env.AUTH_PUBLISHABLE_KEY!,
    "content-type": "application/json",
  };
  try {
    let body;
    if (method === "POST" || method === "PUT") {
      if (!req.headers.get("content-type")?.startsWith("application/json"))
        return json(null, 415);
      const raw = await req.text();
      if (raw.length > 4096) return json(null, 413);
      try {
        body = JSON.parse(raw);
      } catch {
        return json(null, 400);
      }
      if (!body || typeof body !== "object" || Array.isArray(body)) return json(null, 400);
    }
    if (method === "POST" && path === "/exchange")
      return await exchange(body.code, body.verifier);
    if (method === "POST" && path === "/reset") {
      if (typeof body.token !== "string" || !body.token ||
        typeof body.newPassword !== "string" || body.newPassword.length < 8)
        return json(null, 400);
      const r = await fetch(process.env.AUTH_URL + "/reset-password", {
        signal: AbortSignal.timeout(10000),
        method,
        headers: authHeaders,
        body: JSON.stringify({
          token: body.token,
          newPassword: body.newPassword,
        }),
      });
      return json({ ok: r.ok }, r.ok ? 200 : 400);
    }
    const authorization = req.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return json(null, 401);
    const response = await fetch(process.env.AUTH_URL + "/get-session", {
      headers: { ...authHeaders, authorization },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return json(null, response.status === 401 ? 401 : 503);
    const user = (await response.json())?.user;
    if (!user?.id || !user.email) return json(null, 401);
    if (
      method === "POST" &&
      path === "/grant" &&
      typeof body.challenge === "string" &&
      hex.test(body.challenge)
    )
      return await issue(authorization.slice(7), body.challenge);
    if (path !== "/me" || !["GET", "PUT"].includes(method))
      return json(null, 404);
    const { settings, name, ...choices } = body ?? {};
    if (
      method === "PUT" &&
      (!valid(choices) ||
        (name !== undefined &&
          (typeof name !== "string" || !name.trim() || name.length > 100)) ||
        (settings !== undefined &&
          (!settings ||
            Object.keys(settings).length !== 4 ||
            typeof settings.notifications !== "boolean" ||
            typeof settings.autoSave !== "boolean" ||
            typeof settings.showPhoto !== "boolean" ||
            typeof settings.location !== "string" ||
            settings.location.length > 100)))
    )
      return json(null, 400);
    const fields = {
      email: user.email,
      name: name?.trim() || user.name || user.email,
      ...(method === "PUT" ? { preferences: { ...choices, settings } } : {}),
    };
    const [profile] = await db
      .insert(profiles)
      .values({ userId: user.id, ...fields })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          email: fields.email,
          ...(name ? { name: fields.name } : {}),
          ...(method === "PUT"
            ? {
                preferences: sql`coalesce(${profiles.preferences}, '{}'::jsonb) || excluded.preferences`,
              }
            : {}),
          updatedAt: sql`now()`,
        },
      })
      .returning({
        name: profiles.name,
        email: profiles.email,
        preferences: profiles.preferences,
      });
    if (!profile.preferences) return json(profile);
    const { settings: savedSettings, ...preferences } =
      profile.preferences as Record<string, unknown>;
    return json({ ...profile, preferences, settings: savedSettings });
  } catch {
    return json(null, 503);
  }
}
