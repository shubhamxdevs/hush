import { useState, useRef, useId, type FormEvent } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Camera,
  PenLine,
  Plus,
  Settings,
  GraduationCap,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { create, date, nice, localOnly, type Entry, type User } from "./data";

type Save = (row: Entry, quiet?: boolean) => Promise<boolean>;
export const backgrounds = [
  "Clean",
  "Matte",
  "Sketch",
  "Glass",
  "Dot grid",
] as const;
export type Background = (typeof backgrounds)[number];
export function Backgrounds({
  value,
  choose,
}: {
  value: Background;
  choose: (v: Background) => void;
}) {
  const id = useId();
  return (
    <fieldset className="swatches">
      <legend>Background</legend>
      <div>
        {backgrounds.map((label, index) => (
          <label key={label}>
            <input
              type="radio"
              name={id}
              checked={value === label}
              onChange={() => choose(label)}
            />
            <span className={"sample variant" + index}>
              {label === "Sketch" && <Pencil />}
              {value === label && <Check aria-hidden />}
            </span>
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Pencil() {
  return (
    <svg
      className="pencil"
      aria-hidden="true"
      viewBox="0 0 1100 760"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <g strokeWidth="1.1">
        <path d="M-10 160 Q32 178 79 132 T192 90 M-10 163 Q37 174 82 132 T162 93 M-7 170 Q19 180 74 140 M-30 190 C52 198 94 101 180 100 M955 54 C1002 75 1047 68 1120 13 M1025 71 C1060 59 1096 32 1110 13 M1064 85 L1120 38 M974 705 Q1011 655 1041 649 T1112 585 M932 735 Q1002 665 1044 650 T1125 574 M993 727 L1111 620 M1033 690 L1120 624 M1083 663 L1110 640 M-15 607 C24 609 18 684 110 714 M-9 627 C45 661 19 704 142 725 M-15 643 Q59 716 108 717 M-15 699 L102 750" />
      </g>
      <g strokeWidth=".8">
        {Array.from({ length: 17 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (6 * i - 4) +
              " " +
              (693 + 3 * i) +
              " l12 -11 M" +
              (1060 + i * 4) +
              " " +
              (81 - 3 * i) +
              " l-5 14"
            }
          />
        ))}
      </g>
    </svg>
  );
}
export function AuthPage({
  signup,
  change,
  back,
  submit,
  busy,
  error,
  email,
}: {
  signup: boolean;
  change: () => void;
  back: () => void;
  submit: (e: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  error: string;
  email?: string;
}) {
  const [reveal, show] = useState(false);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = signup && !!confirm && pw !== confirm;
  return (
    <main className="authpage">
      <Backdrop />
      <div className="accessbar">
        <button className="brand" disabled={busy} onClick={back}>
          hush.
        </button>
        <button className="quiet" disabled={busy} onClick={back}>
          {email ? "Back to journal" : "Continue on this device"}
        </button>
      </div>
      <div className="accesscard">
        <section className="still">
          <h2>
            A little space
            <br />
            <em>of your own.</em>
          </h2>
          <img src="/lake.webp" alt="" />
        </section>
        <form className="credentials stack" onSubmit={submit}>
          <div>
            <h1>{signup ? "Create account" : "Welcome back"}</h1>
            <p>
              {signup
                ? "Start a journal you can take with you."
                : "Sign in to open your journal."}
            </p>
          </div>
          {localOnly && (
            <p className="previewmsg">
              Design preview. Account access requires the Hush server.
            </p>
          )}
          <fieldset disabled={busy || localOnly} className="stack">
            {signup && (
              <label>
                Display name
                <input
                  name="name"
                  autoComplete="name"
                  maxLength={26}
                  required
                  pattern=".*\S.*"
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                defaultValue={email}
                readOnly={!!email}
                required
              />
            </label>
            <div className="pw">
              <label>
                Password
                <input
                  name="password"
                  type={reveal ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  minLength={10}
                  placeholder={
                    signup ? "At least 10 characters" : "Your password"
                  }
                  required
                />
              </label>
              <button
                type="button"
                onClick={() => show(!reveal)}
                aria-label={reveal ? "Hide password" : "Show password"}
              >
                {reveal ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {signup && (
              <label>
                Confirm password
                <input
                  type={reveal ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  placeholder="Repeat your password"
                />
              </label>
            )}
            {mismatch && <p role="alert">The passwords don’t match.</p>}
            {error && <p role="alert">{error}</p>}
            <button className="solid" disabled={mismatch || busy || localOnly}>
              {busy ? "Connecting…" : signup ? "Create account" : "Sign in"}
            </button>
          </fieldset>
          {!email && (
            <div className="swap">
              {signup ? "Already have an account?" : "New to Hush?"}{" "}
              <button type="button" disabled={busy} onClick={change}>
                {signup ? "Sign in" : "Create account"}
              </button>
            </div>
          )}
          <small>
            <LockKeyhole aria-hidden />
            This browser keeps a local copy until you sign out. Your device
            journal stays separate.
          </small>
        </form>
      </div>
    </main>
  );
}
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <Pencil />
    </div>
  );
}

async function readAvatar(file: File) {
  if (file.size > 2 * 1024 * 1024)
    throw Error("Choose an image of 2 MB or less.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Use a JPG, PNG or WebP image.");
  const bitmap = await createImageBitmap(file);
  try {
    const size = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#eeeeee";
    ctx.fillRect(0, 0, 320, 320);
    ctx.drawImage(
      bitmap,
      (bitmap.width - size) / 2,
      (bitmap.height - size) / 2,
      size,
      size,
      0,
      0,
      320,
      320,
    );
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    bitmap.close();
  }
}
export function Avatar({ src, name }: { src?: string; name: string }) {
  return src ? (
    <img className="avatar" src={src} alt="" />
  ) : (
    <b className="avatar">
      {name.trim().slice(0, 1).toUpperCase() || <UserRound />}
    </b>
  );
}
export function Profile({
  user,
  profile,
  name,
  entries,
  save,
  settings,
  login,
  state,
}: {
  user: User;
  profile?: Entry;
  name: string;
  entries: Entry[];
  save: Save;
  settings: () => void;
  login: (signup: boolean) => void;
  state: string;
}) {
  const [data, update] = useState<Entry>(
    () =>
      profile || {
        ...create("profile"),
        id: "00000000-0000-4000-8000-000000000001",
        text: name,
      },
  );
  const [busy, setBusy] = useState(false),
    [msg, tell] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const online = !!user.email;
  async function photo(file?: File) {
    if (!file) return;
    setBusy(true);
    tell("");
    try {
      const avatar = await readAvatar(file);
      update((old) => ({ ...old, avatar }));
    } catch (e) {
      tell(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : "This photo could not be opened. Try another image.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await save({ ...data, text: data.text.trim() }, false);
    setBusy(false);
    tell(
      ok
        ? "Changes saved on this device."
        : "Unable to save. Check browser storage.",
    );
  }
  const stats = [
    ["Entries", entries.filter((e) => e.kind === "journal").length],
    ["Notes", entries.filter((e) => e.kind === "note").length],
    ["Moments", entries.filter((e) => e.photo || e.pic).length],
  ];
  return (
    <div className="profilepage">
      <header className="subhead">
        <div>
          <h1>Profile</h1>
        </div>
        <button className="quiet" onClick={settings}>
          <Settings />
          Settings
        </button>
      </header>
      <form onSubmit={submit}>
        <div className="profilehead sheet">
          <div className="person">
            <div className="portrait">
              <Avatar src={data.avatar} name={data.text} />
              <button
                type="button"
                disabled={busy}
                title="Change profile photo"
                onClick={() => picker.current?.click()}
              >
                <Camera />
              </button>
            </div>
            <div>
              <h2>{data.text.trim() || "Your name"}</h2>
              <p>{user.email || "Device journal"}</p>
              <input
                hidden
                type="file"
                ref={picker}
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  void photo(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <div className="photolinks">
                <button
                  type="button"
                  onClick={() => picker.current?.click()}
                  disabled={busy}
                >
                  {data.avatar ? "Change photo" : "Add photo"}
                </button>
                {data.avatar && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      tell("");
                      update({ ...data, avatar: "" });
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              <small>JPG, PNG or WebP · Up to 2 MB</small>
            </div>
          </div>
          <div className="profilecounts">
            {stats.map(([label, n]) => (
              <span key={label}>
                <strong>{n}</strong>
                {label}
              </span>
            ))}
          </div>
        </div>
        <section className="profileblock">
          <h2>Personal details</h2>
          <div className="stack">
            <label>
              Display name
              <input
                required
                maxLength={26}
                value={data.text}
                onChange={(e) => {
                  tell("");
                  update({ ...data, text: e.target.value });
                }}
              />
            </label>
            <label>
              About me <small>Optional</small>
              <textarea
                rows={3}
                maxLength={180}
                value={data.bio || ""}
                placeholder="A few words about yourself"
                onChange={(e) => {
                  tell("");
                  update({ ...data, bio: e.target.value });
                }}
              />
            </label>
            <div className="row">
              <span className="meta" role="status">
                {msg}
              </span>
              <button className="solid" disabled={busy || !data.text.trim()}>
                Save changes
              </button>
            </div>
          </div>
        </section>
      </form>
      <section className="profileblock">
        <h2>Account</h2>
        <div>
          {online ? (
            <p>{state}</p>
          ) : (
            <>
              <p>Your device journal stays in this browser.</p>
              <div className="accountbuttons">
                <button className="solid" onClick={() => login(false)}>
                  {localOnly ? "Preview sign in" : "Sign in"}
                </button>
                <button className="quiet" onClick={() => login(true)}>
                  {localOnly ? "Preview signup" : "Create account"}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
export function CategoryForm({
  names,
  onAdd,
}: {
  names: string[];
  onAdd: (name: string) => Promise<boolean>;
}) {
  const [active, set] = useState(false),
    [value, change] = useState(""),
    [busy, wait] = useState(false);
  const label = value.trim().replace(/\s+/g, " "),
    duplicate = ["All", ...names].some(
      (n) => n.toLowerCase() === label.toLowerCase(),
    );
  if (!active)
    return (
      <button className="quiet" onClick={() => set(true)}>
        <Plus />
        New category
      </button>
    );
  return (
    <form
      aria-label="New wishlist category"
      className="categoryform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!label || duplicate || busy) return;
        wait(true);
        if (await onAdd(label)) {
          change("");
          set(false);
        }
        wait(false);
      }}
    >
      <input
        autoFocus
        aria-label="Category name"
        placeholder="Category name"
        maxLength={40}
        required
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      <button className="solid" disabled={!label || duplicate || busy}>
        Add
      </button>
      <button
        type="button"
        onClick={() => {
          change("");
          set(false);
        }}
      >
        Cancel
      </button>
      {duplicate && <small>That category already exists.</small>}
    </form>
  );
}
export function Skills({ rows, save }: { rows: Entry[]; save: Save }) {
  const [editing, setEdit] = useState<Entry | null>(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [history, show] = useState(""),
    [archived, toggle] = useState(false);
  const skills = rows.filter((x) => x.kind === "skill" && !x.deleted);
  const visible = skills.filter((x) => !!x.done === archived);
  const logs = rows
    .filter((x) => x.kind === "practice" && !x.deleted)
    .sort((a, b) => b.day.localeCompare(a.day) || b.stamp - a.stamp);
  const dialog = useRef<HTMLDialogElement>(null);
  function edit(e: Entry) {
    fail("");
    setEdit(e);
    dialog.current?.showModal();
  }
  function close() {
    setEdit(null);
    dialog.current?.close();
  }
  const parent = skills.find((x) => x.id === editing?.skillId);
  const logging = editing?.kind === "practice";
  const existing = rows.some((x) => x.id === editing?.id);
  const num = (n: number) => Number(n.toFixed(2)).toLocaleString();
  async function submit(row: Entry) {
    if (busy) return;
    if (
      row.kind === "skill" &&
      skills.some(
        (e) =>
          e.id !== row.id &&
          e.text.toLowerCase() === row.text.trim().toLowerCase(),
      )
    ) {
      fail("You already track that skill.");
      return;
    }
    wait(true);
    const ok = await save(
      { ...row, text: row.text.trim(), unit: row.unit?.trim() },
      true,
    );
    wait(false);
    if (ok) {
      if (row.skillId) show(row.skillId);
      if (row.kind === "skill") toggle(!!row.done);
      close();
    } else fail("Unable to save this change.");
  }
  return (
    <section className="skills">
      <header className="subhead">
        <div>
          <h1>Skill Enhancement</h1>
          <p>Keep a record of what you practice.</p>
        </div>
        <button className="solid" onClick={() => edit(create("skill"))}>
          <Plus />
          Add skill
        </button>
      </header>
      {(archived || skills.some((s) => s.done)) && (
        <button className="quiet" onClick={() => toggle(!archived)}>
          {archived ? "Active skills" : "Archived skills"}
        </button>
      )}
      {!visible.length && (
        <div className="blank sheet">
          <GraduationCap />
          <h2>{archived ? "No archived skills" : "What are you learning?"}</h2>
          <p>
            {archived
              ? "Archived skills will appear here."
              : "Choose a skill and how you want to measure it. Log progress whenever you practice."}
          </p>
        </div>
      )}
      {visible.map((skill) => {
        const list = logs.filter((e) => e.skillId === skill.id);
        const total = list.reduce((n, l) => n + (l.count || 0), 0);
        return (
          <article className="sheet skillcard" key={skill.id}>
            <div className="row">
              <h2>{skill.text}</h2>
              <button title={"Edit " + skill.text} onClick={() => edit(skill)}>
                <PenLine />
              </button>
            </div>
            <p>
              <strong>{num(total)}</strong>
              {skill.goal ? " / " + num(skill.goal) : ""} {skill.unit} ·{" "}
              {list.length} {list.length === 1 ? "session" : "sessions"}
            </p>
            {!!skill.goal && (
              <progress
                aria-label={skill.text}
                max={skill.goal}
                value={total}
              />
            )}
            <div className="row">
              {!archived ? (
                <button
                  className="quiet"
                  onClick={() =>
                    edit({ ...create("practice"), skillId: skill.id })
                  }
                >
                  <Plus />
                  Log progress
                </button>
              ) : (
                <button onClick={() => submit({ ...skill, done: false })}>
                  Restore
                </button>
              )}
              {!!list.length && (
                <button
                  aria-expanded={history === skill.id}
                  onClick={() => show(history === skill.id ? "" : skill.id)}
                >
                  {history === skill.id ? "Hide history" : "History"}
                </button>
              )}
            </div>
            {history === skill.id &&
              list.map((log) => (
                <button className="log" key={log.id} onClick={() => edit(log)}>
                  <span>
                    <small>{nice(log.day)}</small>
                    {log.text}
                  </span>
                  <strong>
                    +{num(log.count!)} {skill.unit}
                  </strong>
                  <PenLine />
                </button>
              ))}
          </article>
        );
      })}
      <dialog ref={dialog} onCancel={close} aria-labelledby="skilltitle">
        {editing && (
          <form
            className="inside stack"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(editing);
            }}
          >
            <h2 id="skilltitle">
              {logging ? parent?.text : existing ? "Edit skill" : "New skill"}
            </h2>
            {logging ? (
              <>
                <label>
                  Practice date
                  <input
                    required
                    type="date"
                    max={date()}
                    value={editing.day}
                    onChange={(e) =>
                      setEdit({ ...editing, day: e.target.value })
                    }
                  />
                </label>
                <label>
                  Amount ({parent?.unit})
                  <input
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    max="1000000000"
                    value={editing.count ?? ""}
                    onChange={(e) =>
                      setEdit({
                        ...editing,
                        count: e.target.value ? +e.target.value : undefined,
                      })
                    }
                  />
                </label>
                <label>
                  Notes <small>Optional</small>
                  <textarea
                    className="noteBox"
                    rows={3}
                    maxLength={3000}
                    value={editing.text}
                    onChange={(e) =>
                      setEdit({ ...editing, text: e.target.value })
                    }
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  Skill name
                  <input
                    required
                    maxLength={70}
                    value={editing.text}
                    onChange={(e) =>
                      setEdit({ ...editing, text: e.target.value })
                    }
                  />
                </label>
                <label>
                  Unit of progress
                  <input
                    required
                    maxLength={30}
                    placeholder="e.g. hours or problems"
                    readOnly={logs.some((x) => x.skillId === editing.id)}
                    value={editing.unit || ""}
                    onChange={(e) =>
                      setEdit({ ...editing, unit: e.target.value })
                    }
                  />
                </label>
                <label>
                  Goal <small>Optional</small>
                  <input
                    type="number"
                    step=".01"
                    min=".01"
                    max="1000000000"
                    value={editing.goal ?? ""}
                    onChange={(e) =>
                      setEdit({
                        ...editing,
                        goal: e.target.value ? +e.target.value : undefined,
                      })
                    }
                  />
                </label>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="row">
              {existing && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!logging || confirm("Remove this practice session?"))
                      void submit(
                        logging
                          ? { ...editing, deleted: true }
                          : { ...editing, done: !editing.done },
                      );
                  }}
                >
                  {logging ? "Remove" : editing.done ? "Restore" : "Archive"}
                </button>
              )}
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button
                className="solid"
                disabled={
                  busy ||
                  (!logging && (!editing.text.trim() || !editing.unit?.trim()))
                }
              >
                Save
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
