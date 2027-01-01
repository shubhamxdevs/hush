import { mediaFromLink, allowedCover } from "../shared/media.js";
import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import cookies from "cookie-parser";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import push from "web-push";

const env = process.env,
  prod = env.NODE_ENV === "production";
if (prod && (!env.APP_ORIGIN || !env.DATABASE_URL))
  throw Error("Set APP_ORIGIN and DATABASE_URL");
const app = express(),
  db = new PrismaClient(),
  origin = env.APP_ORIGIN || "http://localhost:5173";
const Bucket = env.R2_BUCKET;
const r2 =
  Bucket &&
  env.R2_ACCOUNT_ID &&
  env.R2_ACCESS_KEY_ID &&
  env.R2_SECRET_ACCESS_KEY
    ? new S3Client({
        region: "auto",
        endpoint: "https://" + env.R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
        credentials: {
          accessKeyId: env.R2_ACCESS_KEY_ID,
          secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        },
        requestChecksumCalculation: "WHEN_REQUIRED",
      })
    : null;
const vapid =
  env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_CONTACT;
if (vapid)
  push.setVapidDetails(
    env.VAPID_CONTACT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY,
  );
const digest = (value) => createHash("sha256").update(value).digest("hex");
const bad = (res, error, status = 400) => res.status(status).json({ error });
app.disable("x-powered-by");
if (env.TRUST_PROXY_HOPS) app.set("trust proxy", Number(env.TRUST_PROXY_HOPS));
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    if (
      req.get("x-hush") !== "1" ||
      (req.method !== "GET" && req.get("origin") !== origin)
    )
      return bad(res, "Check the configured app origin.", 403);
    next();
  },
  cookies(),
  express.json({ limit: "8mb" }),
);
const authLimit = rateLimit({
  limit: 15,
  windowMs: 15 * 60000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Try again in 15 minutes." },
});
app.post(["/api/signup", "/api/login"], authLimit, async (req, res) => {
  const signup = req.path.endsWith("signup");
  const email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    name = String(req.body.name || "")
      .trim()
      .slice(0, 26),
    password = req.body.password;
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    Buffer.byteLength(password) > 72 ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    (signup && !name)
  )
    return bad(
      res,
      "Use a valid email and a password of 10 characters to 72 bytes.",
    );
  if (signup && env.SIGNUP_EMAIL && email !== env.SIGNUP_EMAIL.toLowerCase())
    return bad(res, "Signups are restricted.", 403);
  let u = await db.user.findUnique({ where: { email } });
  if (signup) {
    if (u)
      return bad(res, "Unable to create that account. Try logging in.", 409);
    u = await db.user.create({
      data: { name, email, password: await bcrypt.hash(password, 12) },
    });
  } else if (!u || !(await bcrypt.compare(password, u.password)))
    return bad(res, "Check your email and password.", 401);
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 30 * 86400000);
  await db.session.create({
    data: { owner: u.id, digest: digest(token), expires },
  });
  res.cookie("hush", token, {
    ...(req.body.remember === "yes" ? { expires } : {}),
    httpOnly: true,
    secure: prod,
    sameSite: "lax",
    path: "/",
  });
  res.json({ name: u.name, id: u.id, email });
});
app.use("/api", async (req, res, next) => {
  const session = await db.session.findUnique({
    where: { digest: digest(req.cookies.hush || "") },
  });
  if (
    !session ||
    session.expires <= new Date() ||
    session.owner !== req.get("X-Owner")
  )
    return bad(res, "Sign in again to continue.", 401);
  req.owner = session.owner;
  req.sessionId = session.digest;
  next();
});
app.get("/api/session", async (req, res) => {
  const user = await db.user.findUnique({
    where: { id: req.owner },
    select: { id: true, name: true, email: true },
  });
  if (!user) return bad(res, "Sign in again to continue.", 401);
  res.json(user);
});
app.post(
  "/api/media-info",
  rateLimit({
    windowMs: 60000,
    limit: 40,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  async (req, res) => {
    const media = mediaFromLink(req.body?.kind, req.body?.link);
    if (!media) return bad(res, "Use a supported song or podcast link.");
    const endpoint =
      media.provider === "Spotify"
        ? "https://open.spotify.com/oembed"
        : "https://www.youtube.com/oembed";
    let title = "",
      cover = media.image || "";
    try {
      const upstream = await fetch(
        endpoint + "?format=json&url=" + encodeURIComponent(media.link),
        { signal: AbortSignal.timeout(4500), redirect: "error" },
      );
      if (upstream.ok) {
        const info = await upstream.json();
        if (typeof info.title === "string")
          title = info.title.trim().slice(0, 240);
        if (!cover && allowedCover(info.thumbnail_url))
          cover = info.thumbnail_url;
      }
    } catch {
      /* Metadata is optional. Keep the original playable link. */
    }
    return res.json({ title, cover });
  },
);
app.post("/api/logout", async (req, res) => {
  await db.session.deleteMany({ where: { digest: req.sessionId } });
  res.clearCookie("hush", { path: "/" }).json({ ok: true });
});
const publicItem = (r) => ({ ...r.payload, id: r.id, rev: r.rev });
app.get("/api/items", async (req, res) =>
  res.json(
    (await db.item.findMany({ where: { owner: req.owner } })).map(publicItem),
  ),
);
app.get("/api/photo/:id", async (req, res) => {
  const owner = req.owner,
    id = req.params.id;
  const row = await db.item.findUnique({ where: { owner_id: { owner, id } } });
  const Key = row?.payload.pic;
  if (!Key || !Key.startsWith(owner + "/"))
    return bad(res, "Photo unavailable", 404);
  if (!r2) return bad(res, "Photo storage is not configured.", 503);
  const { Body } = await r2.send(new GetObjectCommand({ Bucket, Key }));
  res.json({
    photo:
      "data:image/jpeg;base64," +
      Buffer.from(await Body.transformToByteArray()).toString("base64"),
  });
});
const cleanup = async (Key) => {
  if (Key && r2)
    await r2
      .send(new DeleteObjectCommand({ Bucket, Key }))
      .catch(() => console.warn("Photo cleanup needs retry"));
};
app.post("/api/item", async (req, res) => {
  const b = req.body,
    owner = req.owner,
    { id, rev, day, kind, stamp, edit } = b;
  if (
    !/^[a-f0-9-]{36}$/.test(id) ||
    !/^[a-f0-9-]{36}$/.test(edit) ||
    !Number.isSafeInteger(rev) ||
    rev < 0 ||
    typeof day !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    isNaN(Date.parse(day)) ||
    !Number.isSafeInteger(stamp) ||
    ![
      "journal",
      "note",
      "photo",
      "target",
      "wish",
      "category",
      "skill",
      "practice",
      "profile",
      "streak",
      "checkin",
      "song",
      "pod",
    ].includes(kind)
  )
    return bad(res, "Invalid entry");
  const where = { owner_id: { owner, id } };
  const old = await db.item.findUnique({ where });
  if (old?.payload.edit === edit) return res.json(publicItem(old));
  if ((old?.rev || 0) !== rev)
    return old
      ? res.json({ conflict: publicItem(old) })
      : bad(res, "Unknown revision");
  const payload = { day, kind, stamp, edit, text: "", deleted: !!b.deleted };
  const prev = old?.payload.pic;
  if (old && old.payload.kind !== kind) return bad(res, "Invalid entry type");
  if (!b.deleted) {
    const str = (x, n) => typeof x === "string" && x.trim() && x.length <= n;
    const positive = (x) => Number.isFinite(x) && x > 0 && x <= 1e9;
    if (kind === "song" || kind === "pod") {
      const media = mediaFromLink(kind, b.link);
      if (!media || !str(b.text, 240) || (b.cover && !allowedCover(b.cover)))
        return bad(res, "Invalid media");
      payload.link = media.link;
      payload.cover = media.image || b.cover || "";
    }
    if (kind === "streak" && !str(b.text, 60))
      return bad(res, "Enter a streak name.");
    if (kind === "checkin") {
      if (
        !str(b.streakId, 36) ||
        !/^[a-f0-9-]{36}$/.test(b.streakId) ||
        day !== new Date(day).toISOString().slice(0, 10) ||
        id !== b.streakId.slice(0, 28) + day.replaceAll("-", "")
      )
        return bad(res, "Invalid check-in.");
      payload.streakId = b.streakId;
    }
    if (kind === "category" && !str(b.text, 40))
      return bad(res, "Invalid category");
    if (kind === "skill") {
      if (
        !str(b.text, 70) ||
        !str(b.unit, 30) ||
        (b.goal != null && !positive(b.goal))
      )
        return bad(res, "Invalid skill");
      payload.unit = b.unit;
      if (b.goal) payload.goal = b.goal;
    }
    if (kind === "practice") {
      if (
        !positive(b.count) ||
        !/^[0-9a-f-]{36}$/.test(b.skillId) ||
        !str(b.skillId, 36)
      )
        return bad(res, "Invalid practice log");
      payload.skillId = b.skillId;
      payload.count = b.count;
    }
    if (kind === "profile") {
      if (
        !str(b.text, 26) ||
        typeof (b.bio ?? "") !== "string" ||
        (b.bio || "").length > 180
      )
        return bad(res, "Invalid profile");
      if (
        b.avatar &&
        (!str(b.avatar, 300000) ||
          !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(b.avatar))
      )
        return bad(res, "Invalid avatar");
      payload.avatar = b.avatar || "";
      payload.bio = b.bio || "";
    }

    for (const field of ["text", "category", "price", "by", "link", "mood"]) {
      if (b[field] === undefined) continue;
      if (
        typeof b[field] !== "string" ||
        b[field].length > (field === "text" ? 30000 : 1000)
      )
        return bad(res, "Invalid entry field");
      if (field !== "link" || !["song", "pod"].includes(kind))
        payload[field] = b[field];
    }
    if (kind === "target") {
      if (
        !Number.isFinite(b.goal) ||
        b.goal <= 0 ||
        !Number.isFinite(b.count ?? 0) ||
        b.count < 0
      )
        return bad(res, "Invalid progress");
      payload.goal = b.goal;
      payload.count = b.count || 0;
    }
    payload.pin = !!b.pin;
    payload.done = !!b.done;
    if (b.photo) {
      if (!r2) return bad(res, "Photo storage is not configured.", 503);
      if (
        typeof b.photo !== "string" ||
        !b.photo.startsWith("data:image/jpeg;base64,")
      )
        return bad(res, "Invalid image");
      const Body = Buffer.from(b.photo.split(",")[1], "base64");
      if (Body.length > 5500000 || Body[0] !== 255 || Body[1] !== 216)
        return bad(res, "Invalid or oversized image");
      payload.pic = owner + "/" + randomUUID() + ".jpg";
      await r2.send(
        new PutObjectCommand({
          Bucket,
          Key: payload.pic,
          Body,
          ContentType: "image/jpeg",
        }),
      );
    } else if (prev) payload.pic = prev;
  }
  const result = old
    ? await db.item.updateMany({
        where: { id, owner, rev },
        data: { rev: rev + 1, payload },
      })
    : await db.item.createMany({
        data: [{ owner, id, rev: 1, payload }],
        skipDuplicates: true,
      });
  if (!result.count) {
    if (payload.pic !== prev) await cleanup(payload.pic);
    const latest = await db.item.findUniqueOrThrow({ where });
    return res.json(
      latest.payload.edit === edit
        ? publicItem(latest)
        : { conflict: publicItem(latest) },
    );
  }
  if (prev !== payload.pic) await cleanup(prev);
  res.json({ rev: rev + 1, pic: payload.pic });
});
app.get("/api/push-key", (req, res) =>
  vapid
    ? res.json({ key: env.VAPID_PUBLIC_KEY })
    : bad(res, "Configure push keys on the server first.", 503),
);
app.post("/api/reminder", async (req, res) => {
  const { subscription, time, zone } = req.body,
    owner = req.owner,
    endpoint = subscription?.endpoint;
  if (
    typeof endpoint !== "string" ||
    !/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)\//.test(
      endpoint,
    )
  )
    return bad(res, "Unsupported push service.");
  if (!time) {
    await db.reminder.deleteMany({ where: { owner, endpoint } });
    return res.json({ ok: true });
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    return bad(res, "Check time zone");
  }
  if (
    !vapid ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !subscription.keys?.p256dh ||
    !subscription.keys.auth
  )
    return bad(res, "Check reminder settings");
  const data = { owner, subscription, endpoint, time, zone };
  await db.reminder.upsert({ where: { endpoint }, create: data, update: data });
  res.json({ ok: true });
});
app.use("/api", (_, res) => bad(res, "Not found", 404));
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  console.error("Error code:", err.errorCode || err.code);
  console.error("Error name:", err.name);
  console.error("Error message:", err.message);
  bad(
    res,
    err.status === 413
      ? "Photo too large."
      : "Unable to sync right now. Retry in Settings.",
    err.status || 503,
  );
});
app.listen(env.PORT || 4178, () => console.log("Hush ready"));
