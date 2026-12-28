import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import sharp from "sharp";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { cropRect } from "../src/crop.ts";
import handler from "./closet.ts";
const env = process.env;
const url = env.EXPO_PUBLIC_CLOSET_URL;

export async function testCloset(token, other) {
  const headers = {
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
  };
  const save = async (body) =>
    fetch(url + "/items", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  const list = async (t) =>
    (
      await (
        await fetch(url + "/items", {
          headers: { Authorization: "Bearer " + t },
        })
      ).json()
    ).items;
  const sheet = await sharp({
    create: { width: 200, height: 100, channels: 3, background: "#00ff00" },
  })
    .composite([
      {
        left: 99,
        top: 0,
        input: {
          create: { width: 2, height: 100, channels: 3, background: "#ffffff" },
        },
      },
      ...[20, 120].map((left) => ({
        left,
        top: 10,
        input: {
          create: { width: 60, height: 80, channels: 3, background: "#64432c" },
        },
      })),
    ])
    .png()
    .toBuffer();
  const items = ["front", "side"].map((view, i) => ({
    name: "Test coat",
    category: "Coat",
    color: "Brown",
    productId: "1",
    view,
    box: [100, 100 + 500 * i, 900, 400 + 500 * i],
  }));
  const original = globalThis.fetch;
  let generated;
  if (process.argv.includes("--live-ai")) {
    const photo = (
      await sharp("assets/onboarding/classic.jpg")
        .resize({ height: 900 })
        .jpeg()
        .toBuffer()
    ).toString("base64");
    const call = async (target) => {
      const r = await fetch(url + "/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({ photo, target }),
      });
      console.log("Live AI", r.status);
      const data = await r.json();
      if (!r.ok) console.log(data.message);
      assert.equal(r.status, 200);
      return data;
    };
    const targets = (await call()).items;
    console.log(
      "Inventory",
      targets.map((t) => t.name),
    );
    generated = await call(targets[0]);
    console.log("Product views", generated.items);
    await sharp(Buffer.from(generated.sheet, "base64"))
      .resize({ width: 480 })
      .png()
      .toFile(".expo/closet-live.png");
  } else {
    const names = [
      "CLOUDFLARE_API_TOKEN",
      "CLOUDFLARE_ACCOUNT_ID",
      "GEMINI_API_KEY",
    ];
    const prior = names.map((k) => env[k]);
    try {
      for (const name of names) env[name] = "fixture";
      globalThis.fetch = async (uri, options) => {
        if (uri.startsWith("https://api.cloudflare.com/"))
          return Response.json({ result: { image: sheet.toString("base64") } });
        if (uri.startsWith("https://generativelanguage.googleapis.com/"))
          return Response.json({
            candidates: [
              { content: { parts: [{ text: JSON.stringify({ items }) }] } },
            ],
          });
        return original(uri, options);
      };
      const response = await handler(
        new Request(url + "/generate", {
          method: "POST",
          headers,
          body: JSON.stringify({
            photo: sheet.toString("base64"),
            target: items[0],
          }),
        }),
      );
      console.log("Fixture generation and detection", response.status);
      assert.equal(response.status, 200);
      generated = await response.json();
    } finally {
      globalThis.fetch = original;
      names.forEach((key, i) => {
        if (prior[i]) env[key] = prior[i];
        else delete env[key];
      });
    }
  }
  const sheetBytes = Buffer.from(generated.sheet, "base64");
  if (!process.argv.includes("--live-ai")) {
    const pixels = await sharp(sheetBytes).ensureAlpha().raw().toBuffer();
    assert.equal(pixels[4 * (50 * 200 + 100) + 3], 0);
  }
  assert.equal((await sharp(sheetBytes).stats()).isOpaque, false);
  const uploads = [];
  for (const item of generated.items) {
    const { originX, originY, width, height } = cropRect(
      item.box,
      generated.items.map((x) => x.box),
      generated.width,
      generated.height,
    );
    const image = await sharp(sheetBytes)
      .extract({ left: originX, top: originY, width, height })
      .png()
      .toBuffer();
    assert.equal((await sharp(image).stats()).isOpaque, false);
    uploads.push({ ...item, image: image.toString("base64") });
  }
  const body = { id: randomUUID(), items: uploads };
  assert.equal(
    (await save({ ...body, items: uploads.slice(0, 1) })).status,
    422,
  );
  const saved = await save(body);
  console.log("Paired upload", saved.status);
  assert.equal(saved.status, 201);
  assert.equal((await save(body)).status, 200);
  assert.equal(
    (
      await save({
        id: randomUUID(),
        outfitId: body.id,
        items: [uploads[0]],
        manual: true,
      })
    ).status,
    201,
  );
  assert.equal((await list(other)).length, 0);
  const records = await list(token);
  assert.equal(records.length, 2);
  const pair = records.find((r) => r.views.length === 2);
  for (const view of pair.views) {
    const res = await fetch(view.url);
    console.log("Private image", view.view, res.status);
    assert.equal(res.status, 200);
    assert.equal(
      (await sharp(Buffer.from(await res.arrayBuffer())).stats()).isOpaque,
      false,
    );
  }
  console.log("Closet isolation, manual add, retry and transparency passed");
  const remove = async (ids, t = token) =>
    fetch(url + "/items/delete", {
      method: "POST",
      headers: { ...headers, Authorization: "Bearer " + t },
      body: JSON.stringify({ ids }),
    });
  assert.ok(records.every((r) => r.outfitId === body.id));
  assert.equal((await remove([])).status, 400);
  assert.equal((await remove(["invalid"])).status, 400);
  assert.equal((await remove([pair.id], other)).status, 200);
  assert.equal((await list(token)).length, 2);
  assert.equal((await remove([pair.id])).status, 200);
  assert.equal((await remove([pair.id])).status, 200);
  assert.equal((await list(token)).length, 1);
  for (const view of pair.views)
    assert.equal((await fetch(view.url)).ok, false);
  assert.equal(
    (
      await save({
        id: randomUUID(),
        outfitId: body.id,
        items: [uploads[0]],
        manual: true,
      })
    ).status,
    201,
  );
  const rest = await list(token);
  assert.equal(rest.length, 2);
  // A second device can import another piece while "Delete all" awaits review.
  const reviewed = rest.map((r) => r.id);
  const later = randomUUID();
  assert.equal(
    (await save({ id: later, items: [uploads[0]], manual: true })).status,
    201,
  );
  const deletion = await remove(reviewed);
  assert.equal(deletion.status, 200);
  assert.deepEqual((await deletion.json()).removed, reviewed);
  assert.equal((await remove(reviewed)).status, 200);
  const remaining = await list(token);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].outfitId, later);
  for (const row of rest)
    assert.equal((await fetch(row.views[0].url)).ok, false);
  assert.equal((await remove(remaining.map((r) => r.id))).status, 200);
  assert.equal((await list(token)).length, 0);
  console.log(
    "Deletion, private file cleanup, owner isolation, grouping and repeat deletion passed",
  );
}

export async function testTryOn(token, other) {
  const call = async (path, body, t = token, status = 200) => {
    const response = await fetch(url + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + t,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    console.log(path, response.status, data.state ?? data.message ?? "");
    assert.equal(response.status, status);
    return data;
  };
  const styling = process.argv.includes("--style-me");
  const fixture = async (left, top, width, height) =>
    (
      await sharp(
        styling ? process.env.STYLE_ME_BOARD : process.env.TRYON_BOARD,
      )
        .extract({ left, top, width, height })
        .resize({ height: 800 })
        .jpeg()
        .toBuffer()
    ).toString("base64");
  if (styling) {
    const mood = { occasion: "Brunch", vibe: "Chic" };
    await call("/style-me", mood, token, 422);
    const products = [
      ["Jacket", "Brown", 1380, 644, 84, 72],
      ["Dress", "Cream", 1482, 643, 79, 74],
      ["Bag", "Olive", 1583, 643, 77, 73],
      ["Sneakers", "White", 1673, 648, 90, 63],
      ["Shirt", "Ivory", 690, 216, 112, 115],
      ["Trousers", "Beige", 799, 264, 72, 168],
    ];
    for (const [category, color, ...rect] of products) {
      await call(
        "/items",
        {
          id: randomUUID(),
          manual: true,
          items: [
            {
              name: color + " " + category,
              category,
              color,
              productId: "1",
              view: "front",
              box: [0, 0, 1000, 1000],
              image: await fixture(...rect),
            },
          ],
        },
        token,
        201,
      );
    }
    const { items } = await call("/items");
    assert.equal(items.length, products.length);
    await call("/style-me", mood, other, 422);
    for (const item of items) {
      const image = await fetch(item.views[0].url);
      assert.ok(image.ok && (await image.arrayBuffer()).byteLength > 0);
    }
    for (const count of [1, 2]) {
      const advice = count === 2;
      const { looks, tips } = await call("/style-me", { ...mood, advice });
      console.log("Gemini suggestions", looks.length);
      assert.ok(looks.length >= count && looks.length <= 4);
      assert.equal(
        new Set(looks.map((g) => JSON.stringify([...g].sort()))).size,
        looks.length,
      );
      for (const [index, group] of looks.entries()) {
        assert.ok(
          group.length >= 2 &&
            group.every((id) => items.some((p) => p.id === id)),
        );
        if (advice) assert.ok(tips[index]?.trim());
      }
      if (count === 1)
        await call("/try-on/photo", {
          photo: await fixture(927, 207, 191, 429),
        });
      const groups = looks.slice(0, count);
      const ids = [...new Set(groups.flat())];
      const id = randomUUID();
      const request = { id, ids, count, curated: { ...mood, looks: groups } };
      let session = await call("/try-on/start", request);
      assert.equal((await call("/try-on/start", request)).id, id);
      for (
        let i = 0;
        i < 50 && ["queued", "running"].includes(session.state);
        i++
      ) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        session = (await call("/try-on")).sessions.find((job) => job.id === id);
      }
      assert.equal(session.state, "ready");
      assert.equal(session.title, "Brunch · Chic");
      assert.deepEqual(
        session.looks.map((look) => look.itemIds),
        groups,
      );
      for (const look of session.looks) {
        const result = await fetch(look.url);
        assert.ok(result.ok);
        const meta = await sharp(
          Buffer.from(await result.arrayBuffer()),
        ).metadata();
        assert.equal(meta.format, "jpeg");
      }
      await call("/try-on/favorite", { id, index: 0, favorite: false });
      assert.equal(
        (await call("/try-on")).sessions.find((job) => job.id === id).looks[0]
          .favorite,
        false,
      );
      console.log("Verified exact generated groups", count);
    }
    assert.deepEqual((await call("/try-on", undefined, other)).sessions, []);
    return;
  }
  const photo = await fixture(495, 181, 220, 326);
  const image = await fixture(43, 569, 56, 73);
  await call(
    "/items",
    {
      id: randomUUID(),
      manual: true,
      items: [
        {
          name: "Brown jacket",
          category: "Jacket",
          color: "Brown",
          productId: "1",
          view: "front",
          box: [0, 0, 1000, 1000],
          image,
        },
      ],
    },
    token,
    201,
  );
  const ids = (await call("/items")).items.map((item) => item.id);
  await call("/try-on/photo", { photo });
  const id = randomUUID();
  const count = Number(process.env.TRYON_COUNT ?? 2);
  await call("/try-on/start", { id, count, ids: [] }, token, 400);
  let session = await call("/try-on/start", { id, count, ids });
  assert.equal((await call("/try-on/start", { id, count, ids })).id, id);
  assert.deepEqual(await call("/try-on", undefined, other), {
    photo: null,
    sessions: [],
  });
  for (
    let i = 0;
    i < 45 && ["queued", "running"].includes(session.state);
    i++
  ) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    session = (await call("/try-on")).sessions[0];
    console.log(session.state, session.looks.length);
  }
  assert.equal(session.state, "ready");
  assert.equal(session.looks.length, count);
  const images = await Promise.all(
    session.looks.map(async (look) => {
      assert.ok(look.favorite);
      assert.ok(look.itemIds.length > 0);
      assert.equal(new Set(look.itemIds).size, look.itemIds.length);
      assert.ok(look.itemIds.every((id) => ids.includes(id)));
      const r = await fetch(look.url);
      assert.ok(r.ok);
      return Buffer.from(await r.arrayBuffer());
    }),
  );
  assert.ok(!images[0].equals(images[1]));
  await call("/try-on/favorite", { id, index: 0, favorite: false }, other, 404);
  await call("/try-on/favorite", { id, index: 0, favorite: false });
  assert.equal((await call("/try-on")).sessions[0].looks[0].favorite, false);
}
export async function cleanCloset(sql, owner) {
  const rows =
    await sql`select views from closet_items where owner_id=${owner}`;
  const avatars = await sql`select avatar_key from wardrobe_profiles where user_id=${owner} and avatar_key is not null`;
  const storage = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
  const Bucket = env.S3_BUCKET;
  for (const { avatar_key: Key } of avatars) {
    assert.ok(Key.startsWith("avatars/"));
    await storage.send(new DeleteObjectCommand({Bucket, Key}));
  }
  if (process.argv.includes("--try-on")) {
    const keys =
      await sql`select photo as key from tryon_photos where owner_id=${owner} union select unnest(results) from tryon_sessions where owner_id=${owner}`;
    for (const { key: Key } of keys) {
      assert.ok(Key.startsWith("tryon/"));
      await storage.send(new DeleteObjectCommand({ Bucket, Key }));
    }
  }
  for (const row of rows)
    for (const { url } of row.views) {
      assert.ok(url.startsWith("s3://" + Bucket + "/closet/"));
      await storage.send(
        new DeleteObjectCommand({
          Bucket,
          Key: url.slice(("s3://" + Bucket + "/").length),
        }),
      );
    }
  console.log("Test images removed");
}
