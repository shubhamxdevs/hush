import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
  Layers,
  UserRound,
  Bookmark,
  Sun,
  Moon,
  PenLine,
  BookOpen,
  Feather,
  Images,
  Flag,
  ChartNoAxesColumn,
  Archive,
  Search,
  Settings,
  Plus,
  X,
  ImagePlus,
  Smile,
  Check,
  ChevronLeft,
  ChevronRight,
  Pin,
  Trash2,
  Download,
  Menu,
  Minus,
  Cloud,
  NotebookPen,
  Ellipsis,
  CloudOff,
  Bell,
  Shuffle,
  LoaderCircle,
} from "lucide-react";
import {
  api,
  create,
  date,
  nice,
  put,
  read,
  clear,
  synchronize,
  guest,
  localOnly,
  photoFile,
  download,
  type Entry,
  type User,
} from "./data";
import "@fontsource-variable/dm-sans";
import "@fontsource/newsreader/400.css";
import "@fontsource/newsreader/400-italic.css";
import "./style.css";
import "./appearance.css";
import {
  AuthPage,
  Skills,
  Profile,
  Backgrounds,
  Avatar,
  Backdrop,
  CategoryForm,
  backgrounds,
  type Background,
} from "./panels";

const pages = [
  "Today",
  "Journal",
  "Space",
  "Moments",
  "Targets",
  "Insights",
  "Archive",
  "Wishlist",
  "Skill Enhancement",
  "Profile",
];
const icons = [
  Sun,
  BookOpen,
  Feather,
  Images,
  Flag,
  ChartNoAxesColumn,
  Archive,
  Bookmark,
  GraduationCap,
  UserRound,
];
const desc = [
  "",
  "Your days, in your own words.",
  "Write anything. A title is optional.",
  "Photos and the stories behind them.",
  "Things you want to work toward.",
  "A closer look at your days.",
  "Browse your days by year.",
  "Things to try, see, read or own.",
];
const action = (e: Entry) =>
  ({
    __proto__: null,
    Movies: "Watched",
    Books: "Read",
    Watches: "Bought",
    Gear: "Bought",
    Places: "Visited",
    Other: "Tried",
  })[e.category || "Other"] || "Completed";
const moods = ["Joyful", "Good", "Calm", "Okay", "Low", "Rough"];
const daysOf = (year: number) =>
  Array.from(
    {
      length:
        (new Date(Date.UTC(year + 1, 0, 1)).valueOf() - Date.UTC(year, 0, 1)) /
        86400000,
    },
    (_, i) => new Date(Date.UTC(year, 0, i + 1)).toISOString().slice(0, 10),
  );
const safePhoto = (p?: string) =>
  typeof p === "string" && p.startsWith("data:image/jpeg;base64,");
function Year({
  year,
  setYear,
  entries,
  choose,
  today,
}: {
  year: number;
  setYear: (n: number) => void;
  entries: Entry[];
  choose: (s: string) => void;
  today: string;
}) {
  const days = daysOf(year),
    offset = (new Date(year, 0, 1).getDay() + 6) % 7,
    cols = Math.ceil((days.length + offset) / 7);
  const map = new Map<string, number>();
  entries
    .filter((e) => e.kind !== "target")
    .forEach((e) => map.set(e.day, (map.get(e.day) || 0) + 1));
  const logged = days.filter((d) => map.has(d)).length;
  const [hover, setHover] = useState("");
  const [compact, setCompact] = useState(innerWidth < 700);
  useEffect(() => {
    const f = () => setCompact(innerWidth < 700);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const width = compact ? 31 : cols,
    pos = (d: string, i: number) =>
      compact
        ? { gridColumn: +d.slice(8), gridRow: +d.slice(5, 7) }
        : {
            gridRow: ((i + offset) % 7) + 1,
            gridColumn: Math.floor((i + offset) / 7) + 1,
          };
  const labels = Array.from({ length: 12 }, (_, i) =>
    new Date(year, i, 1).toLocaleString("en", { month: "short" }),
  );
  return (
    <section className="year">
      <div className="row">
        <h2>Year in dots</h2>
        <div className="row smallgap">
          <button title="Previous year" onClick={() => setYear(year - 1)}>
            <ChevronLeft />
          </button>
          <strong>{year}</strong>
          <button title="Next year" onClick={() => setYear(year + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        className="matrix"
        style={{ "--cols": width } as React.CSSProperties}
      >
        <div className="months">
          {labels.map((m, i) => (
            <span
              key={m}
              style={
                compact
                  ? {}
                  : {
                      gridColumn:
                        Math.floor(
                          (days.indexOf(date(new Date(year, i, 1))) + offset) /
                            7,
                        ) + 1,
                    }
              }
            >
              {m}
            </span>
          ))}
        </div>
        <div className="dots" onMouseLeave={() => setHover("")}>
          {days.map((d, i) => (
            <button
              key={d}
              aria-label={nice(d) + " · " + (map.get(d) || 0) + " entries"}
              title={nice(d)}
              onMouseEnter={() => setHover(d)}
              onFocus={() => setHover(d)}
              onBlur={() => setHover("")}
              onClick={() => choose(d)}
              className={
                (d === today ? "now " : "") +
                (map.has(d) ? "filled" : d > today ? "future" : "")
              }
              style={
                {
                  ...pos(d, i),
                  "--level": Math.min(0.42 + 0.2 * (map.get(d) || 0), 1),
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>
      <div className="row meta">
        <span>
          {hover
            ? nice(hover) + " · " + (map.get(hover) || 0) + " saved"
            : logged + " " + (logged === 1 ? "day" : "days") + " recorded"}
        </span>
        <span className="legend">
          <i />
          Today
          <i />
          Recorded
        </span>
      </div>
    </section>
  );
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="row head">
          <h2>{title}</h2>
          <button title="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function App() {
  const [user] = useState<User>(() =>
    localOnly
      ? guest
      : JSON.parse(localStorage.getItem("hush-user") || "null") || guest,
  );
  const uid = user.id,
    cloud = uid !== "device";
  const [page, go] = useState(0),
    [today, setToday] = useState(date()),
    [year, setYear] = useState(+today.slice(0, 4));
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === "Midnight",
  );
  const [background, setBackground] = useState<Background>(
    () =>
      backgrounds.find(
        (x) => x === document.documentElement.dataset.background,
      ) || "Clean",
  );
  const theme = dark ? "Midnight" : "Paper";
  const [all, setAll] = useState<Entry[]>([]),
    [modal, open] = useState(""),
    [drawer, toggle] = useState(false),
    [q, search] = useState(""),
    [day, pick] = useState("");
  const [edit, setEdit] = useState<Entry>(create("journal")),
    [moodsOpen, showMoods] = useState(false),
    [note, notify] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [status, update] = useState(""),
    [syncing, spin] = useState(false),
    [ready, loaded] = useState(false);
  const [signup, register] = useState(false),
    [now, tick] = useState(new Date()),
    [install, setInstall] = useState<any>(null);
  const [clock, changeClock] = useState(
    localStorage.getItem("hush-clock-" + uid) || "22:00",
  );
  const lock = useRef(false),
    again = useRef(false),
    input = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null),
    timer = useRef<number>(0);

  const profile = all.find((e) => e.kind === "profile" && !e.deleted);
  const name =
    profile?.text || localStorage.getItem("hush-name-" + uid) || user.name;
  const categories = Array.from(
    new Set(
      all.flatMap((e) =>
        e.deleted
          ? []
          : e.kind === "category"
            ? [e.text]
            : e.kind === "wish"
              ? [e.category || "Other"]
              : [],
      ),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const events = all
    .filter((e) =>
      ["journal", "target", "note", "photo", "wish"].includes(e.kind),
    )
    .filter((e) => !e.deleted)
    .sort((a, b) => b.day.localeCompare(a.day) || b.stamp - a.stamp);
  const pending = all.filter((e) => e.dirty).length;
  const draftKey = "hush-draft-" + uid;
  const [draft, write] = useState(() => localStorage.getItem(draftKey) || "");
  const [mood, setMood] = useState("");
  const [picture, attach] = useState("");
  const [processing, processingSet] = useState(false);
  const [category, chooseCategory] = useState("All"),
    [completed, showDone] = useState(false);
  const [limit, expand] = useState(15);
  function alertMsg(s: string) {
    notify(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 3500);
  }
  function close() {
    open("");
    fail("");
    showMoods(false);
  }
  function visit(n: number) {
    go(n);
    toggle(false);
    close();
    pick("");
    expand(15);
    window.scrollTo(0, 0);
  }
  function login(next: boolean) {
    fail("");
    register(next);
    toggle(false);
    open("auth");
  }
  async function addCategory(label: string, fromEditor: boolean) {
    const ok = await save({ ...create("category"), text: label }, true);
    if (ok) {
      if (fromEditor) setEdit((prev) => ({ ...prev, category: label }));
      else {
        chooseCategory(label);
        showDone(false);
      }
    }
    return ok;
  }
  function settings() {
    toggle(false);
    open("Settings");
  }
  function compose(kind: Entry["kind"], when = date(), entry?: Entry) {
    setEdit(entry || create(kind, when));
    fail("");
    showMoods(false);
    open("editor");
  }
  async function refresh() {
    setAll(await read(uid));
  }
  async function sync() {
    if (!cloud) return;
    if (lock.current) {
      again.current = true;
      return;
    }
    if (!navigator.onLine) {
      update("Offline. Changes stay on this device.");
      return;
    }
    lock.current = true;
    spin(true);
    try {
      const warning = await synchronize(uid);
      update(warning);
      await refresh();
    } catch (e) {
      update((e as Error).message);
    } finally {
      lock.current = false;
      spin(false);
      if (again.current) {
        again.current = false;
        void sync();
      }
    }
  }
  useEffect(() => {
    refresh()
      .then(() => {
        loaded(true);
        void sync();
      })
      .catch(() => update("Local storage unavailable. Enable site storage."));
    const t = setInterval(() => {
      tick(new Date());
      setToday(date());
      if (!document.hidden) void sync();
    }, 60000);
    const f = (e: Event) => {
      e.preventDefault();
      setInstall(e);
    };
    window.addEventListener("beforeinstallprompt", f);
    window.addEventListener("online", sync);
    const keys = (e: KeyboardEvent) => {
      if (
        !document.querySelector("dialog[open],.authpage") &&
        (e.ctrlKey || e.metaKey) &&
        e.key === "k"
      ) {
        e.preventDefault();
        search("");
        open("Search");
      }
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeinstallprompt", f);
      window.removeEventListener("online", sync);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.background = background;
    localStorage.setItem("hush-background", background);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(document.documentElement)
          .getPropertyValue("--bg")
          .trim(),
      );
    localStorage.setItem("hush-theme", theme);
  }, [theme, background]);
  function changeDraft(s: string) {
    write(s);
    try {
      localStorage.setItem(draftKey, s);
    } catch {
      alertMsg("Draft storage full. Free up device space.");
    }
  }
  async function save(entry: Entry, quiet = false) {
    try {
      const current = all.find((row) => row.id === entry.id);
      const rev =
        current?.edit === entry.edit ? (current?.rev ?? entry.rev) : entry.rev;
      const e = { ...entry, rev, edit: crypto.randomUUID(), dirty: cloud };
      if (e.deleted) {
        e.text = "";
        delete e.photo;
        delete e.mood;
      }
      await put(uid, e);
      await refresh();
      if (!quiet) {
        if (entry.kind === "wish") {
          chooseCategory("All");
          showDone(!!entry.done);
        }
        close();
        alertMsg(e.deleted ? "Removed" : cloud ? "Saved on device" : "Saved");
      }
      void sync();
      return true;
    } catch {
      const msg = "Could not save. Check available device storage.";
      fail(msg);
      alertMsg(msg);
      return false;
    }
  }
  async function add() {
    if (busy || processing || (!draft.trim() && !picture && !mood)) return;
    wait(true);
    if (
      await save({
        ...create("journal"),
        text: draft.trim(),
        photo: picture || undefined,
        mood,
      })
    ) {
      changeDraft("");
      setMood("");
      attach("");
      showMoods(false);
    }
    wait(false);
  }
  async function image(f: File | undefined, editor: boolean) {
    if (!f) return;
    processingSet(true);
    try {
      const photo = await photoFile(f);
      if (editor) setEdit((old) => ({ ...old, photo, pic: undefined }));
      else attach(photo);
    } catch {
      const m = "Choose a readable photo under 25 MB.";
      if (editor) fail(m);
      else alertMsg(m);
    } finally {
      processingSet(false);
    }
  }
  function handleDay(s: string) {
    visit(1);
    pick(s);
  }
  const hour = now.getHours(),
    greeting =
      hour < 5
        ? "Hello"
        : hour < 12
          ? "Good morning"
          : hour < 17
            ? "Good afternoon"
            : "Good evening";
  const title = pages[page] || "Today";
  const tracking = events.filter((e) => e.kind === "target");
  const filtered = events.filter((e) =>
    page === 0
      ? e.day === today && e.kind === "journal"
      : page === 1
        ? day
          ? e.day === day
          : e.kind === "journal"
        : page === 2
          ? e.kind === "note"
          : page === 3
            ? e.pic || e.photo
            : page === 4
              ? e.kind === "target"
              : page === 7
                ? e.kind === "wish" &&
                  !!e.done === completed &&
                  (category === "All" || category === (e.category || "Other"))
                : e.day.startsWith(String(year)),
  );
  if (page === 2) filtered.sort((a, b) => Number(!!b.pin) - Number(!!a.pin));
  const shortcut = () => {
    if (page === 7) {
      showDone(false);
      compose("wish", today, {
        ...create("wish"),
        category: category === "All" ? "" : category,
      });
      return;
    }
    if (page === 0) {
      input.current?.focus();
      input.current?.scrollIntoView({ block: "center" });
    } else
      compose(
        page === 2
          ? "note"
          : page === 3
            ? "photo"
            : page === 4
              ? "target"
              : "journal",
        day || today,
      );
  };
  const openEntry = (e: Entry) => compose(e.kind, e.day, e);
  const empty = [
    "Your first entry will appear here.",
    "No entries here yet.",
    "A blank page for anything on your mind.",
    "Your photo collection starts here.",
    "Choose something you’d like to measure.",
    "",
    "No entries for this year.",
    "Nothing saved here yet.",
  ];
  function row(e: Entry) {
    const photo = safePhoto(e.photo);
    return (
      <article
        className={"entry " + (page === 3 && !modal ? "tile" : "")}
        key={e.id}
      >
        <button className="entryMain" onClick={() => openEntry(e)}>
          {photo ? (
            <img loading="lazy" alt={e.text || "Photograph"} src={e.photo} />
          ) : e.pic ? (
            <Images />
          ) : null}
          <span className="entrycopy">
            <span className="meta">
              {e.pin ? "Pinned · " : ""}
              {nice(e.day)}
              {e.mood ? " · " + e.mood : ""}
              {e.dirty ? " · On device" : ""}
            </span>
            {e.kind === "wish" && (
              <span className="meta">
                {" "}
                · {e.category || "Other"}
                {e.done ? " · " + action(e) : ""}
              </span>
            )}
            <span className="entrytext">{e.text || e.mood || "Photo"}</span>
            {e.kind === "wish" && (
              <span className="meta">
                {[e.by ? "From " + e.by : "", e.price]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
            {e.goal ? (
              <>
                <progress max={e.goal} value={e.count || 0} />
                <span className="meta">
                  {e.count || 0} of {e.goal}
                </span>
              </>
            ) : null}
          </span>
        </button>
        {page === 4 && !modal ? (
          <div className="row smallgap">
            {[-1, 1].map((n) => (
              <button
                key={n}
                title={n > 0 ? "Increase" : "Decrease"}
                disabled={n > 0 ? (e.count || 0) >= (e.goal || 1) : !e.count}
                onClick={() =>
                  void save({ ...e, count: (e.count || 0) + n }, true)
                }
              >
                {n > 0 ? <Plus /> : <Minus />}
              </button>
            ))}
          </div>
        ) : null}
      </article>
    );
  }
  function list(rows: Entry[]) {
    return (
      <>
        <div className={page === 3 ? "tiles" : "list"}>
          {rows.slice(0, limit).map(row)}
        </div>
        {rows.length > limit && (
          <button className="more" onClick={() => expand(limit + 20)}>
            Show more
          </button>
        )}
      </>
    );
  }
  function moodpicker(editor: boolean) {
    return (
      <div className="moodlist">
        {moods.map((m) => (
          <button
            key={m}
            className={(editor ? edit.mood : mood) === m ? "active" : ""}
            onClick={() => {
              if (editor) setEdit({ ...edit, mood: edit.mood === m ? "" : m });
              else setMood(mood === m ? "" : m);
              showMoods(false);
            }}
          >
            {m}
          </button>
        ))}
      </div>
    );
  }
  async function auth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (localOnly) return;
    wait(true);
    fail("");
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      if (cloud && String(data.email).toLowerCase().trim() !== user.email)
        throw Error("Use the same account to resume sync.");
      const account = await api(signup ? "signup" : "login", data);
      localStorage.setItem("hush-user", JSON.stringify(account));
      history.replaceState(null, "", "/");
      location.reload();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function logout() {
    if (pending || syncing || draft) {
      fail("Save your draft and sync pending changes before signing out.");
      return;
    }
    try {
      await api("logout", {}, uid);
      await clear(uid);
      localStorage.removeItem("hush-user");
      location.reload();
    } catch {
      fail("Reconnect to finish signing out.");
    }
  }
  async function reminders(remove = false) {
    wait(true);
    try {
      if (!("PushManager" in window) || !navigator.serviceWorker.controller)
        throw Error(
          "Install the production app and reopen it to enable reminders.",
        );
      if (!remove && (await Notification.requestPermission()) !== "granted")
        throw Error("Enable notifications in browser settings.");
      const worker = await navigator.serviceWorker.ready;
      const existing = await worker.pushManager.getSubscription();
      const pub = remove ? "" : (await api("push-key", undefined, uid)).key;
      const sub =
        existing ||
        (remove
          ? null
          : await worker.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: pub,
            }));
      if (sub)
        await api(
          "reminder",
          {
            subscription: sub,
            time: remove ? "" : clock,
            zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
          uid,
        );
      if (remove) {
        await sub?.unsubscribe();
        localStorage.removeItem("hush-clock-" + uid);
      } else localStorage.setItem("hush-clock-" + uid, clock);
      close();
      alertMsg(remove ? "Reminder off" : "Reminder set for " + clock);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const yr = events.filter((e) => e.day.startsWith(String(year))),
    journal = yr.filter((e) => e.kind === "journal");
  const quotes = events.filter((e) => e.kind !== "target" && e.day < today);
  const existing = events.some((e) => e.id === edit.id);
  const kindName = {
    note: "note",
    journal: "entry",
    target: "target",
    photo: "photo",
    wish: "wish",
    category: "category",
    practice: "session",
    skill: "skill",
    profile: "profile",
  }[edit.kind];
  if (modal === "auth")
    return (
      <AuthPage
        key={String(signup)}
        signup={signup}
        change={() => login(!signup)}
        back={close}
        submit={auth}
        busy={busy}
        error={error}
        email={user.email}
      />
    );
  return (
    <div className="layout">
      <Backdrop />
      {drawer && (
        <button
          className="veil"
          aria-label="Dismiss menu"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={drawer ? "visible" : ""}>
        <button className="brand" onClick={() => visit(0)}>
          hush.
        </button>
        <nav>
          {[0, 1, 2, 3, 7, 4, 8, 5, 6].map((i) => {
            const p = pages[i],
              Icon = icons[i];
            return (
              <button
                key={p}
                aria-current={page === i ? "page" : undefined}
                className={page === i ? "active" : ""}
                onClick={() => visit(i)}
              >
                <Icon />
                {p}
              </button>
            );
          })}
        </nav>
        <div className="bottom">
          <button onClick={settings}>
            <Settings />
            Settings
          </button>
          <button
            title="Profile"
            aria-label="Profile"
            className={"profile " + (page === 9 ? "active" : "")}
            onClick={() => visit(9)}
          >
            <Avatar name={name} src={profile?.avatar} />
            <span>
              {name}
              <small>
                {cloud
                  ? syncing
                    ? "Syncing…"
                    : status
                      ? "Check sync"
                      : pending
                        ? "On device"
                        : "Synced"
                  : "Local journal"}
              </small>
            </span>
            <Ellipsis />
          </button>
        </div>
      </aside>
      <main>
        <div className="top">
          <button className="hamb" title="Menu" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <span className="mobilebrand">hush.</span>
          <span className="crumb">{title}</span>
          <div className="tools">
            <button
              title="Search (Ctrl K)"
              onClick={() => {
                search("");
                open("Search");
              }}
            >
              <Search />
            </button>
            <button
              title="Background"
              aria-label="Background"
              onClick={() => open("Background")}
            >
              <Layers />
            </button>
            <button
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button title="Settings and reminders" onClick={settings}>
              <Settings />
            </button>
          </div>
        </div>
        <div className="paper">
          {page === 8 ? (
            <Skills rows={all} save={save} />
          ) : page === 9 ? (
            ready && (
              <Profile
                key={profile?.edit || uid}
                user={user}
                profile={profile}
                name={name}
                entries={events}
                save={save}
                settings={settings}
                login={login}
                state={
                  status ||
                  (syncing
                    ? "Syncing…"
                    : pending
                      ? "Saved locally. Waiting for sync."
                      : "Synced with your account.")
                }
              />
            )
          ) : page === 0 ? (
            <>
              <header className="hero">
                <div>
                  <p className="date">
                    {nice(today, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <h1>
                    {greeting},<br />
                    <em>{name}.</em>
                  </h1>
                </div>
                <img src="/lake.webp" alt="" />
              </header>
              <section className="writer">
                <textarea
                  aria-label="Today's journal entry"
                  ref={input}
                  placeholder="What do you want to remember about today?"
                  rows={2}
                  value={draft}
                  maxLength={30000}
                  onChange={(e) => changeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter")
                      void add();
                  }}
                />
                {picture && (
                  <button
                    className="thumb"
                    onClick={() => attach("")}
                    title="Remove photo"
                  >
                    <img src={picture} alt="Attachment" />
                    <X />
                  </button>
                )}
                {moodsOpen && !modal && moodpicker(false)}
                <div className="row">
                  <div className="tools">
                    <button
                      title="Add photo"
                      onClick={() => file.current?.click()}
                    >
                      <ImagePlus />
                    </button>
                    <input
                      hidden
                      ref={file}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        void image(e.target.files?.[0], false);
                        e.target.value = "";
                      }}
                    />
                    <button
                      title="How did you feel?"
                      onClick={() => showMoods(!moodsOpen)}
                    >
                      <Smile />
                      {mood || <span className="moodlabel">Mood</span>}
                    </button>
                  </div>
                  <button
                    className="solid"
                    disabled={
                      busy ||
                      processing ||
                      (!draft.trim() && !picture && !mood) ||
                      !ready
                    }
                    onClick={add}
                  >
                    {busy || processing ? <LoaderCircle /> : <PenLine />} Save
                    entry
                  </button>
                </div>
              </section>
            </>
          ) : (
            <header className="subhead">
              <div>
                <h1>{title}</h1>
                <p>{desc[page]}</p>
              </div>
              {(page <= 4 || page === 7) && (
                <button className="solid" onClick={shortcut}>
                  <Plus />{" "}
                  {
                    [
                      "",
                      "New entry",
                      "New note",
                      "Add photo",
                      "New target",
                      "",
                      "",
                      "Add item",
                    ][page]
                  }
                </button>
              )}
            </header>
          )}
          {status && (
            <button className="status" onClick={settings}>
              <CloudOff />
              {status}
            </button>
          )}
          {(page === 0 || page === 6 || page === 5) && (
            <Year
              {...{ year, setYear, entries: events, choose: handleDay, today }}
            />
          )}
          {page < 8 &&
            (page === 5 ? (
              <>
                <div className="counts">
                  {[
                    ["Entries", journal.length],
                    [
                      "Words",
                      journal.reduce(
                        (n, e) =>
                          n +
                          (e.text.trim()
                            ? e.text.trim().split(/\s+/).length
                            : 0),
                        0,
                      ),
                    ],
                    ["Photos", yr.filter((e) => e.pic || e.photo).length],
                    ["Notes", yr.filter((e) => e.kind === "note").length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <h2>{v}</h2>
                      {k}
                    </div>
                  ))}
                </div>
                <h2>How you felt</h2>
                {moods.map((m) => {
                  const n = journal.filter((e) => e.mood === m).length;
                  return (
                    <div className="meter" key={m}>
                      {m}
                      <progress max={Math.max(1, journal.length)} value={n} />
                      {n}
                    </div>
                  );
                })}
                <h2>Targets reached</h2>
                <p>
                  {
                    tracking.filter((e) => (e.count || 0) >= (e.goal || 1))
                      .length
                  }{" "}
                  of {tracking.length} across all years
                </p>
              </>
            ) : (
              <>
                {page === 0 && (
                  <div className="row sectionhead">
                    <h2>Today’s entries</h2>
                    <button onClick={() => visit(1)}>View journal</button>
                  </div>
                )}
                {page === 1 && (
                  <div className="row filters">
                    <input
                      aria-label="Filter date"
                      type="date"
                      value={day}
                      onChange={(e) => pick(e.target.value)}
                    />
                    {day ? (
                      <button onClick={() => pick("")}>All entries</button>
                    ) : quotes.length > 0 ? (
                      <button
                        onClick={() =>
                          openEntry(
                            quotes[Math.floor(Math.random() * quotes.length)],
                          )
                        }
                      >
                        <Shuffle />
                        Flashback
                      </button>
                    ) : null}
                  </div>
                )}
                {page === 7 && (
                  <div className="stack filters">
                    <div className="moodlist">
                      {["All", ...categories].map((c) => (
                        <button
                          key={c}
                          aria-pressed={category === c}
                          className={category === c ? "active" : ""}
                          onClick={() => chooseCategory(c)}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    <CategoryForm
                      names={categories}
                      onAdd={(n) => addCategory(n, false)}
                    />
                    <button onClick={() => showDone(!completed)}>
                      {completed ? "Show wishlist" : "Show completed"}
                    </button>
                  </div>
                )}
                {page === 6 && <h2>Saved in {year}</h2>}
                {filtered.length
                  ? list(filtered)
                  : ready && (
                      <div className="empty">
                        <NotebookPen />
                        {empty[page]}
                        {page !== 0 && page !== 6 && (
                          <button onClick={shortcut}>Add one</button>
                        )}
                      </div>
                    )}
              </>
            ))}
        </div>
      </main>
      {modal === "Background" && (
        <Dialog title="Appearance" close={close}>
          <Backgrounds value={background} choose={setBackground} />
        </Dialog>
      )}
      {modal === "editor" && (
        <Dialog title={(existing ? "Edit " : "New ") + kindName} close={close}>
          <div className="row editbar">
            <input
              aria-label="Date"
              type="date"
              value={edit.day}
              onChange={(e) => setEdit({ ...edit, day: e.target.value })}
            />
            {edit.kind === "note" && (
              <button onClick={() => setEdit({ ...edit, pin: !edit.pin })}>
                <Pin />
                {edit.pin ? "Unpin" : "Pin"}
              </button>
            )}
          </div>
          {safePhoto(edit.photo) && (
            <div className="bigphoto">
              <img src={edit.photo} alt="Attached" />
              <button
                onClick={() =>
                  download("hush-" + edit.day + ".jpg", edit.photo!)
                }
              >
                <Download />
                Save photo
              </button>
            </div>
          )}
          {edit.kind === "wish" && (
            <div className="categorybox">
              <h3>Category</h3>
              <CategoryForm
                names={categories}
                onAdd={(n) => addCategory(n, true)}
              />
              <div className="moodlist">
                {categories.map((c) => (
                  <button
                    key={c}
                    aria-pressed={edit.category === c}
                    className={edit.category === c ? "active" : ""}
                    onClick={() => setEdit({ ...edit, category: c })}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
          <textarea
            className="editor"
            aria-label="Text"
            rows={edit.kind === "note" ? 10 : edit.kind === "journal" ? 5 : 2}
            value={edit.text}
            maxLength={30000}
            onChange={(e) => setEdit({ ...edit, text: e.target.value })}
            placeholder={
              {
                profile: "",
                skill: "",
                category: "",
                practice: "",
                photo: "Add a caption…",
                journal: "What happened?",
                note: "Start writing…",
                target: "What would you like to reach?",
                wish: "A watch, a film, a place…",
              }[edit.kind]
            }
          />
          {edit.kind === "target" ? (
            <div className="twocol">
              <label>
                Progress
                <input
                  type="number"
                  value={edit.count ?? 0}
                  min={0}
                  onChange={(e) => setEdit({ ...edit, count: +e.target.value })}
                />
              </label>
              <label>
                Goal
                <input
                  type="number"
                  min={1}
                  value={edit.goal || ""}
                  onChange={(e) => setEdit({ ...edit, goal: +e.target.value })}
                />
              </label>
            </div>
          ) : (
            <>
              {edit.kind === "wish" && (
                <div className="stack">
                  <input
                    aria-label="Recommended by"
                    placeholder="Recommended by (optional)"
                    value={edit.by || ""}
                    maxLength={120}
                    onChange={(e) => setEdit({ ...edit, by: e.target.value })}
                  />
                  <input
                    type="url"
                    aria-label="Link"
                    placeholder="https://… (optional)"
                    maxLength={1000}
                    value={edit.link || ""}
                    onChange={(e) => setEdit({ ...edit, link: e.target.value })}
                  />
                  {edit.link && /^https?:\/\//i.test(edit.link) && (
                    <a href={edit.link} target="_blank" rel="noreferrer">
                      Open link
                    </a>
                  )}
                  <input
                    aria-label="Price"
                    placeholder="Price or detail (optional)"
                    value={edit.price || ""}
                    maxLength={160}
                    onChange={(e) =>
                      setEdit({ ...edit, price: e.target.value })
                    }
                  />
                  <label className="done">
                    <input
                      type="checkbox"
                      checked={!!edit.done}
                      onChange={(e) =>
                        setEdit({ ...edit, done: e.target.checked })
                      }
                    />
                    {action(edit)}
                  </label>
                </div>
              )}
              {edit.kind === "journal" && moodpicker(true)}
              <label className="addpic">
                <ImagePlus />
                {edit.photo || edit.pic ? "Replace photo" : "Choose photo"}
                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={(e) => void image(e.target.files?.[0], true)}
                />
              </label>
            </>
          )}
          <div className="row actions">
            {existing ? (
              <button
                title="Delete"
                onClick={() => {
                  if (confirm("Permanently remove this item?"))
                    void save({ ...edit, deleted: true });
                }}
              >
                <Trash2 />
                Delete
              </button>
            ) : (
              <button onClick={close}>Cancel</button>
            )}
            <button
              className="solid"
              disabled={
                busy ||
                processing ||
                !edit.day ||
                (edit.kind === "wish" && !edit.category) ||
                (!edit.text.trim() && !edit.mood && !edit.photo && !edit.pic) ||
                (edit.kind === "target" &&
                  (!edit.goal || edit.goal <= 0 || (edit.count || 0) < 0)) ||
                (edit.kind === "photo" && !edit.photo && !edit.pic)
              }
              onClick={async () => {
                wait(true);
                await save(edit);
                wait(false);
              }}
            >
              <Check />
              Save
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
      {modal === "Search" && (
        <Dialog title="Search" close={close}>
          <input
            autoFocus
            type="search"
            placeholder="Search your entries, notes and wishlist"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {events
            .filter((e) =>
              [e.text, e.day, e.by, e.category, e.mood, e.price]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
            )
            .map(row)}
          {!events.some((e) =>
            [e.text, e.day, e.by, e.category, e.mood, e.price]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()),
          ) && <p>No matches yet.</p>}
        </Dialog>
      )}
      {modal === "Settings" && (
        <Dialog title="Settings" close={close}>
          <div className="stack">
            <button className="row accountline" onClick={() => visit(9)}>
              <Avatar name={name} src={profile?.avatar} />
              <span>
                {name}
                <small>View profile</small>
              </span>
              <ChevronRight />
            </button>
            <Backgrounds value={background} choose={setBackground} />
            <button
              aria-pressed={dark}
              className="quiet"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
              {dark ? "Switch to light mode" : "Switch to dark mode"}
            </button>
            {install && (
              <button onClick={() => install.prompt()}>Install Hush</button>
            )}
            <hr />
            <h3>{cloud ? user.email : "Device journal"}</h3>
            <p>
              {cloud
                ? status ||
                  (syncing
                    ? "Checking changes…"
                    : pending
                      ? pending + " changes waiting to sync."
                      : "Synced with your account.")
                : "Your local journal lives in this browser. Clearing site data removes it."}
            </p>
            {cloud ? (
              <>
                <div className="row">
                  <button onClick={() => void sync()}>
                    <Cloud />
                    Sync now
                  </button>
                  <button onClick={logout}>Sign out</button>
                </div>
                <button
                  onClick={() => {
                    login(false);
                  }}
                >
                  Refresh login
                </button>
                <h3>
                  <Bell /> Daily reminder
                </h3>
                <div className="row">
                  <input
                    type="time"
                    value={clock}
                    onChange={(e) => changeClock(e.target.value)}
                  />
                  <button disabled={busy || !clock} onClick={() => reminders()}>
                    Set time
                  </button>
                  <button disabled={busy} onClick={() => reminders(true)}>
                    Off
                  </button>
                </div>
              </>
            ) : (
              <div className="accountbuttons">
                <button className="solid" onClick={() => login(false)}>
                  {localOnly ? "Preview sign in" : "Sign in"}
                </button>
                <button className="quiet" onClick={() => login(true)}>
                  {localOnly ? "Preview signup" : "Create account"}
                </button>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </Dialog>
      )}
      {note && !modal && (
        <div role="status" className="toast">
          {note}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
