import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import push from "web-push";
const db = new PrismaClient(),
  env = process.env;
push.setVapidDetails(
  env.VAPID_CONTACT,
  env.VAPID_PUBLIC_KEY,
  env.VAPID_PRIVATE_KEY,
);
try {
  for (const r of await db.reminder.findMany()) {
    const now = new Date(),
      day = now.toLocaleDateString("sv-SE", { timeZone: r.zone }),
      time = now.toLocaleTimeString("en-GB", {
        timeZone: r.zone,
        hour: "2-digit",
        minute: "2-digit",
      });
    if (time < r.time || r.last === day) continue;
    const entry = await db.item.findFirst({
      where: {
        owner: r.owner,
        AND: [
          { payload: { path: ["kind"], equals: "journal" } },
          { payload: { path: ["day"], equals: day } },
          { payload: { path: ["deleted"], equals: false } },
        ],
      },
    });
    const claim = await db.reminder.updateMany({
      where: { id: r.id, last: r.last },
      data: { last: day },
    });
    if (!claim.count || entry) continue;
    try {
      await push.sendNotification(r.subscription, null, {
        TTL: 3600,
        timeout: 15000,
      });
    } catch (e) {
      if ([404, 410].includes(e.statusCode))
        await db.reminder.deleteMany({ where: { id: r.id } });
      else {
        await db.reminder.updateMany({
          where: { id: r.id, last: day },
          data: { last: r.last },
        });
        process.exitCode = 1;
      }
    }
  }
  await db.session.deleteMany({ where: { expires: { lt: new Date() } } });
} finally {
  await db.$disconnect();
}
