import { openDB } from "idb";
export type User = { name: string; id: string; email: string };
export type Entry = {
  id: string;
  kind:
    | "journal"
    | "note"
    | "photo"
    | "target"
    | "wish"
    | "category"
    | "profile"
    | "skill"
    | "practice"
    | "song"
    | "pod"
    | "streak"
    | "checkin";
  cover?: string;
  streakId?: string;
  avatar?: string;
  bio?: string;
  unit?: string;
  skillId?: string;
  category?: string;
  by?: string;
  link?: string;
  price?: string;
  done?: boolean;
  day: string;
  text: string;
  stamp: number;
  rev: number;
  dirty: boolean;
  mood?: string;
  photo?: string;
  pic?: string;
  goal?: number;
  count?: number;
  pin?: boolean;
  deleted?: boolean;
  edit?: string;
};
const storage = openDB("hush-v1", 1, {
  upgrade(db) {
    db.createObjectStore("records");
  },
});
export const key = (user: string, id: string) => user + ":" + id;
const scope = (uid: string) => IDBKeyRange.bound(uid + ":", uid + ":\uffff");
export async function read(uid: string): Promise<Entry[]> {
  return (await storage).getAll("records", scope(uid));
}
export async function put(uid: string, row: Entry) {
  await (await storage).put("records", row, key(uid, row.id));
}
export async function clear(uid: string) {
  await (await storage).delete("records", scope(uid));
}
export function date(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function nice(
  day: string,
  opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) {
  return new Date(day + "T12:00").toLocaleDateString("en-GB", opts);
}
export function create(kind: Entry["kind"], day = date()): Entry {
  return {
    id: crypto.randomUUID(),
    day,
    text: "",
    stamp: Date.now(),
    kind,
    rev: 0,
    dirty: false,
  };
}
export async function api(path: string, body?: unknown, owner = "") {
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Hush": "1",
      "X-Owner": owner,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(90000),
    cache: "no-store",
  });
  if (res.status === 401 && owner && path !== "session")
    window.dispatchEvent(new Event("hush-expired"));
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw Object.assign(Error(data?.error || "Connection unavailable. Try again soon."), {
      status: res.status,
    });
  return data;
}
export async function synchronize(uid: string) {
  const remote: Entry[] = await api("items", undefined, uid);
  const db = await storage;
  for (const r of remote) {
    const k = key(uid, r.id),
      tx = db.transaction("records", "readwrite");
    const old: Entry | undefined = await tx.store.get(k);
    if (!old || (!old.dirty && old.rev < r.rev))
      await tx.store.put(
        {
          ...r,
          dirty: false,
          photo: old?.pic === r.pic && !r.deleted ? old?.photo : undefined,
        },
        k,
      );
    await tx.done;
  }
  const all = await read(uid);
  let warning = "";
  for (const row of all) {
    try {
      if (row.dirty) {
        const result = await api(
          "item",
          { ...row, photo: row.pic ? undefined : row.photo },
          uid,
        );
        const tx = db.transaction("records", "readwrite"),
          k = key(uid, row.id);
        const current: Entry | undefined = await tx.store.get(k);
        if (current && current.edit === row.edit) {
          if (result.conflict) {
            if (row.kind === "checkin") {
              await tx.store.put({ ...result.conflict, dirty: false }, k);
              await tx.done;
              continue;
            }
            if (row.kind === "profile") {
              await tx.store.put({ ...result.conflict, dirty: false }, k);
              await tx.done;
              warning =
                "Your profile changed on another device. Review it and reapply your changes.";
              continue;
            }
            if (!row.deleted) {
              const copy = {
                ...row,
                id: crypto.randomUUID(),
                rev: 0,
                edit: crypto.randomUUID(),
                pic: undefined,
                dirty: true,
              };
              if (row.pic && !row.photo) {
                warning = "Open the photo before syncing the conflicting edit.";
                continue;
              }
              await tx.store.put(copy, key(uid, copy.id));
            }
            warning = "Another device edited this entry. Check both versions.";
            await tx.store.put({ ...result.conflict, dirty: false }, k);
          } else
            await tx.store.put(
              { ...row, dirty: false, rev: result.rev, pic: result.pic },
              k,
            );
        } else if (current && !result.conflict && current.rev < result.rev)
          await tx.store.put({ ...current, rev: result.rev }, k);
        await tx.done;
      } else if (row.pic && !row.photo && !row.deleted) {
        const { photo } = await api("photo/" + row.id, undefined, uid);
        const tx = db.transaction("records", "readwrite"),
          k = key(uid, row.id);
        const now = await tx.store.get(k);
        if (now?.pic === row.pic && !now.deleted)
          await tx.store.put({ ...now, photo }, k);
        await tx.done;
      }
    } catch (e) {
      warning = (e as Error).message;
      if (warning !== "Photo storage is not configured.") break;
    }
  }
  return warning;
}
export async function photoFile(file: File) {
  if (!file.type.startsWith("image/") || file.size > 25000000)
    throw Error("Choose an image under 25 MB.");
  const img = await createImageBitmap(file),
    scale = Math.min(1, 2000 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/jpeg", 0.9);
}
export function download(name: string, data: string) {
  const a = document.createElement("a");
  a.href = data;
  a.download = name;
  a.click();
}
