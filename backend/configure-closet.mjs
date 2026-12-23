// Run locally using node --env-file=.env.local backend/configure-closet.mjs.
import { createCipheriv, hkdfSync, randomBytes } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
const env = process.env;
const {
  S3_BUCKET: Bucket,
  AUTH_SECRET_KEY: secret,
  CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN,
  GEMINI_API_KEY,
} = env;
if (
  !secret ||
  !Bucket ||
  !CLOUDFLARE_ACCOUNT_ID ||
  !CLOUDFLARE_API_TOKEN ||
  !GEMINI_API_KEY
)
  throw Error("Missing server environment");
const Key = "private/closet-providers.v1";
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
const iv = randomBytes(12);
const key = hkdfSync("sha256", secret, Bucket, Key, 32);
const cipher = createCipheriv("aes-256-gcm", Buffer.from(key), iv);
const encrypted = Buffer.concat([
  cipher.update(
    JSON.stringify({
      CLOUDFLARE_ACCOUNT_ID,
      CLOUDFLARE_API_TOKEN,
      GEMINI_API_KEY,
    }),
  ),
  cipher.final(),
]);
await storage.send(
  new PutObjectCommand({
    Bucket,
    Key,
    Body: Buffer.concat([iv, cipher.getAuthTag(), encrypted]),
    ContentType: "application/octet-stream",
  }),
);
console.log("Encrypted closet configuration saved.");
