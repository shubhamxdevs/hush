const VER = "hush-2027-5";
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const c = await caches.open(VER);
      const res = await fetch("/", { cache: "reload" });
      if (!res.ok) throw Error("Offline shell unavailable");
      const page = await res.clone().text();
      const assets = [
        ...page.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g),
      ].map((m) => m[1]);
      await c.addAll([
        ...assets,
        "/lake.webp",
        "/192.png",
        "/manifest.webmanifest",
      ]);
      await c.put("/", res);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("hush-") && k !== VER) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    u.pathname.startsWith("/api/") ||
    e.request.method !== "GET"
  )
    return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then(async (r) => {
          if (!r.ok) throw Error();
          const c = await caches.open(VER);
          await c.put("/", r.clone());
          return r;
        })
        .catch(() => caches.match("/")),
    );
    return;
  }
  if (u.pathname.startsWith("/assets/") || u.pathname === "/lake.webp")
    e.respondWith(
      caches.match(e.request).then(async (hit) => {
        if (hit) return hit;
        const r = await fetch(e.request);
        if (r.ok) (await caches.open(VER)).put(e.request, r.clone());
        return r;
      }),
    );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("hush.", {
      body: "What do you want to remember about today?",
      icon: "/192.png",
      tag: "daily",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/"));
});
