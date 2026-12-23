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
    (await save({ id: randomUUID(), items: [uploads[0]], manual: true }))
      .status,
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
}

export async function cleanCloset(sql, owner) {
  const rows =
    await sql`select views from closet_items where owner_id=${owner}`;
  if (!rows.length) return;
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
