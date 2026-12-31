import { useRef, useState, useEffect, type KeyboardEvent } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { create, date, nice, type Entry } from "./data";

const weekdays = ["M", "T", "W", "T", "F", "S", "S"];
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2024, i, 1).toLocaleString("en", { month: "long" }),
);
function shift(day: string, offset: number) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return date(d);
}
function monthDays(year: number, month: number) {
  return Array.from(
    { length: new Date(year, month + 1, 0).getDate() },
    (_, i) => date(new Date(year, month, i + 1)),
  );
}
function BlankDays({ first }: { first: string }) {
  const blanks = (new Date(first + "T12:00:00").getDay() + 6) % 7;
  return (
    <>
      {weekdays.map((w, i) => (
        <span aria-hidden key={i}>
          {w}
        </span>
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <i key={i} />
      ))}
    </>
  );
}
function arrows(e: KeyboardEvent<HTMLButtonElement>, day: string) {
  const step: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowDown: 7,
    ArrowUp: -7,
  };
  if (!step[e.key]) return;
  e.preventDefault();
  const next = shift(day, step[e.key]);
  e.currentTarget
    .closest("[data-calendar]")
    ?.querySelector<HTMLButtonElement>('[data-day="' + next + '"]')
    ?.focus();
}
export function HomeYear({
  rows,
  today,
  choose,
}: {
  rows: Entry[];
  today: string;
  choose: (day: string) => void;
}) {
  const year = Number(today.slice(0, 4));
  const counts = new Map<string, number>();
  for (const row of rows)
    if (
      !row.deleted &&
      row.day.startsWith(year + "-") &&
      ["journal", "note", "photo", "wish", "practice", "checkin"].includes(
        row.kind,
      )
    )
      counts.set(row.day, 1 + (counts.get(row.day) || 0));
  const [focusDay, focus] = useState(today);
  useEffect(() => {
    focus(today);
  }, [today]);
  return (
    <section
      className="almanac sheet"
      data-calendar
      aria-label="This year's activity"
    >
      <header>
        <div className="year-title">
          <h1>{year}</h1>
          <span>
            {counts.size} {counts.size === 1 ? "day" : "days"} recorded
          </span>
        </div>
        <div className="scale">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} data-level={n} />
          ))}
          <span>More</span>
        </div>
      </header>
      <div className="months-grid">
        {months.map((name, index) => {
          const days = monthDays(year, index);
          const current = days.includes(today);
          return (
            <section
              className={"month-box" + (current ? " current-month" : "")}
              key={name}
              aria-label={name}
            >
              <header>
                <h2>{name}</h2>
                {current && (
                  <button className="month-now" onClick={() => choose(today)}>
                    Today
                  </button>
                )}
              </header>
              <div className="month-grid">
                <BlankDays first={days[0]} />
                {days.map((d, i) => {
                  const n = counts.get(d) || 0,
                    label = nice(d) + " · " + n + " saved";
                  return (
                    <button
                      key={d}
                      data-day={d}
                      tabIndex={focusDay === d ? 0 : -1}
                      onFocus={() => focus(d)}
                      onKeyDown={(e) => arrows(e, d)}
                      data-level={Math.min(n, 4)}
                      aria-label={label}
                      title={label}
                      aria-current={d === today ? "date" : undefined}
                      onClick={() => choose(d)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

export function totals(days: Set<string>, today: string) {
  const sorted = [...days].filter((d) => d <= today).sort();
  let best = 0,
    current = 0,
    last = "";
  for (const d of sorted) {
    current = last && shift(last, 1) === d ? current + 1 : 1;
    best = Math.max(best, current);
    last = d;
  }
  if (last < shift(today, -1)) current = 0;
  return { best, current };
}
type Save = (e: Entry, quiet?: boolean) => Promise<boolean>;
export function Streaks({
  rows,
  today,
  save,
}: {
  rows: Entry[];
  today: string;
  save: Save;
}) {
  const [edit, change] = useState<Entry | null>(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [show, setShow] = useState(""),
    [cursor, move] = useState(today);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = rows
    .filter((r) => r.kind === "streak" && !r.deleted)
    .sort((a, b) => a.stamp - b.stamp);
  const present = active.some((s) => s.id === edit?.id);
  const month = new Date(cursor + "T12:00:00");
  const calendar = monthDays(month.getFullYear(), month.getMonth());
  const checks = rows.filter((r) => r.kind === "checkin");
  function open(s: Entry) {
    change(s);
    fail("");
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
    change(null);
  }
  async function commit(row: Entry) {
    if (busy) return;
    if (
      !row.deleted &&
      active.some(
        (s) =>
          s.id !== row.id &&
          s.text.toLowerCase() === row.text.trim().toLowerCase(),
      )
    ) {
      fail("You already have a streak with this name.");
      return;
    }
    wait(true);
    const ok = await save({ ...row, text: row.text.trim() }, true);
    wait(false);
    if (ok) close();
    else fail("Unable to save the streak.");
  }
  async function toggle(parent: Entry, day: string) {
    if (day > today || busy) return;
    const id = parent.id.slice(0, 28) + day.replaceAll("-", "");
    const prev = checks.find((c) => c.id === id);
    wait(true);
    await save(
      {
        ...create("checkin", day),
        ...prev,
        id,
        streakId: parent.id,
        deleted: !!prev && !prev.deleted,
      },
      true,
    );
    wait(false);
  }
  return (
    <section className="streaks">
      <header className="subhead">
        <div>
          <h1>Streaks</h1>
          <p>One check-in for each day you show up.</p>
        </div>
        <button className="solid" onClick={() => open(create("streak"))}>
          <Plus />
          New streak
        </button>
      </header>
      {!active.length && (
        <div className="blank sheet">
          <Flame />
          <h2>Start with one thing.</h2>
          <p>Name a habit, then check in on the days you do it.</p>
        </div>
      )}
      {active.map((s) => {
        const days = new Set(
          checks
            .filter((c) => c.streakId === s.id && !c.deleted)
            .map((c) => c.day),
        );
        const { current, best } = totals(days, today),
          checked = days.has(today);
        return (
          <article className="sheet habit" key={s.id}>
            <div className="row">
              <h2>{s.text}</h2>
              <button aria-label={"Edit " + s.text} onClick={() => open(s)}>
                <PenLine />
              </button>
            </div>
            <div className="row habit-stats">
              <div>
                <strong>{current}</strong>
                {current === 1 ? "day" : "days"} in a row
                <span>Best · {best}</span>
              </div>
              <button
                aria-pressed={checked}
                disabled={busy}
                className={checked ? "quiet" : "solid"}
                onClick={() => toggle(s, today)}
              >
                {checked ? <Check /> : <Plus />}
                {checked ? "Done today" : "Check in"}
              </button>
            </div>
            <div className="row habit-week">
              <div>
                {Array.from({ length: 7 }, (_, i) => {
                  const day = shift(today, i - 6);
                  return (
                    <button
                      key={day}
                      aria-label={nice(day)}
                      title={nice(day)}
                      aria-pressed={days.has(day)}
                      disabled={busy}
                      onClick={() => toggle(s, day)}
                    >
                      <span>{nice(day, { weekday: "short" })}</span>
                      <b>{days.has(day) ? <Check /> : Number(day.slice(-2))}</b>
                    </button>
                  );
                })}
              </div>
              <button
                aria-expanded={show === s.id}
                onClick={() => {
                  setShow(show === s.id ? "" : s.id);
                  move(today);
                }}
              >
                {show === s.id ? "Hide history" : "History"}
              </button>
            </div>
            {show === s.id && (
              <section className="check-calendar" data-calendar>
                <header className="row">
                  <button
                    title="Previous month"
                    onClick={() =>
                      move(
                        date(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() - 1,
                            1,
                          ),
                        ),
                      )
                    }
                  >
                    <ChevronLeft />
                  </button>
                  <strong>
                    {nice(cursor, { month: "long", year: "numeric" })}
                  </strong>
                  <button
                    title="Next month"
                    disabled={calendar.at(-1)! >= today}
                    onClick={() =>
                      move(
                        date(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() + 1,
                            1,
                          ),
                        ),
                      )
                    }
                  >
                    <ChevronRight />
                  </button>
                </header>
                <div className="month-grid">
                  <BlankDays first={calendar[0]} />
                  {calendar.map((day, i) => (
                    <button
                      key={day}
                      aria-label={nice(day)}
                      data-day={day}
                      onKeyDown={(e) => arrows(e, day)}
                      aria-pressed={days.has(day)}
                      disabled={busy || day > today}
                      onClick={() => toggle(s, day)}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <p>Tap any past day to add or undo a check-in.</p>
              </section>
            )}
          </article>
        );
      })}
      <dialog ref={dialog} aria-labelledby="habit-title" onCancel={close}>
        {edit && (
          <form
            className="inside stack"
            onSubmit={(e) => {
              e.preventDefault();
              void commit(edit);
            }}
          >
            <h2 id="habit-title">{present ? "Edit streak" : "New streak"}</h2>
            <label>
              Streak name
              <input
                autoFocus
                maxLength={60}
                required
                value={edit.text}
                onChange={(e) => change({ ...edit, text: e.target.value })}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              {present && (
                <button
                  disabled={busy}
                  title="Delete streak"
                  type="button"
                  onClick={() => {
                    if (confirm("Remove this streak and its history?"))
                      void commit({ ...edit, deleted: true });
                  }}
                >
                  <Trash2 />
                </button>
              )}
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button disabled={!edit.text.trim() || busy} className="solid">
                Save
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
