import "./media-queue.css";
import { QueuePlayer } from "./QueuePlayer";
import { useState, useRef, useEffect } from "react";
import {
  Disc3,
  Mic,
  Plus,
  Trash2,
  X,
  ExternalLink,
  RefreshCw,
  Play,
  Pencil,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { api, create, nice, type Entry } from "./data";
import { allowedCover, mediaFromLink, type Media } from "../shared/media";

function Art({ item }: { item: Entry }) {
  const [bad, fail] = useState(false);
  const media = mediaFromLink(item.kind, item.link);
  const src = media?.image || item.cover;
  if (allowedCover(src) && !bad)
    return (
      <img
        loading="lazy"
        alt=""
        src={src}
        onError={() => fail(true)}
        referrerPolicy="no-referrer"
      />
    );
  return item.kind === "song" ? <Disc3 aria-hidden /> : <Mic aria-hidden />;
}
type RecordItem = { row: Entry; media: Media };
type Save = (e: Entry, quiet?: boolean) => Promise<boolean>;
function details({ row, media }: RecordItem) {
  // Keep the original title intact in storage. Long provider titles often
  // have an artist or an episode topic after a vertical bar.
  const [first, ...rest] = row.text.split(/\s+\|\s+/);
  if (!row.by && first && rest.length)
    return { name: first, description: rest.join(" · ") };
  return {
    name: row.text,
    description: row.by || media.provider + " · Saved " + nice(row.day),
  };
}
export function Shelf({
  kind,
  rows,
  save,
  uid,
}: {
  kind: "song" | "pod";
  rows: Entry[];
  save: Save;
  uid: string;
}) {
  const song = kind === "song",
    noun = song ? "song" : "podcast",
    title = song ? "Songs" : "Pods";
  const items = rows
    .filter((r) => r.kind === kind && !r.deleted)
    .sort((a, b) => b.stamp - a.stamp)
    .flatMap((row) => {
      const media = mediaFromLink(kind, row.link);
      return media ? [{ row, media }] : [];
    });
  const [active, select] = useState("");
  const [editor, edit] = useState("");
  const [notice, notify] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const index = items.findIndex((i) => i.row.id === active);
  const current = items[index],
    next = items[index + 1];
  const editing = items.find((i) => i.row.id === editor);
  const visible = !!current || editor === "new" || !!editing;
  useEffect(() => {
    if (visible) dialog.current?.showModal();
    else dialog.current?.close();
  }, [visible]);
  function close() {
    select("");
    edit("");
    notify("");
  }
  function play(item: RecordItem, skipped = false) {
    notify(skipped ? "Skipped an unavailable video." : "");
    select(item.row.id);
  }
  const info = current && details(current);
  return (
    <section className="shelf">
      <header className="subhead">
        <div>
          <h1>{title}</h1>
          <p>
            {items.length
              ? items.length +
                " " +
                (song ? "song" : "episode") +
                (items.length === 1 ? "" : "s") +
                " · Newest first"
              : song
                ? "Your songs from YouTube and Spotify."
                : "Your saved YouTube podcasts."}
          </p>
        </div>
        <div className="queue-actions">
          {!!items.length && (
            <button className="solid" onClick={() => play(items[0])}>
              <Play fill="currentColor" />
              Play all
            </button>
          )}
          <button
            className={items.length ? "queue-add" : "solid"}
            onClick={() => edit("new")}
          >
            <Plus />
            Add {noun}
          </button>
        </div>
      </header>
      {!items.length ? (
        <div className="sheet blank">
          {song ? <Disc3 /> : <Mic />}
          <h2>{song ? "Your first record" : "Your first episode"}</h2>
          <p>
            {song
              ? "Add a YouTube or Spotify link to start listening."
              : "Save a YouTube link to watch an episode here."}
          </p>
        </div>
      ) : (
        <div className="shelf-grid">
          {items.map((item) => {
            const { name, description } = details(item);
            return (
              <article className="queue-card" key={item.row.id}>
                <button
                  className="queue-open"
                  aria-label={"Play " + name}
                  title={item.row.text}
                  onClick={() => play(item)}
                >
                  <span className="art">
                    <Art key={item.row.cover} item={item.row} />
                    <span className="queue-play">
                      <Play fill="currentColor" />
                    </span>
                  </span>
                  <strong>{name}</strong>
                  <span className="queue-desc">{description}</span>
                </button>
                <button
                  className="queue-edit"
                  aria-label={"Edit " + name}
                  title="Edit details"
                  onClick={() => edit(item.row.id)}
                >
                  <Pencil />
                </button>
              </article>
            );
          })}
        </div>
      )}
      <dialog
        ref={dialog}
        className={current ? "player queue-modal" : "queue-form"}
        aria-label={
          current ? title + " queue" : (editing ? "Edit " : "Add ") + noun
        }
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        {current ? (
          <div className="inside stack">
            <div className="row">
              <small aria-live="polite">
                {title} · {index + 1} of {items.length}
              </small>
              <button aria-label="Close player" onClick={close}>
                <X />
              </button>
            </div>
            <div aria-live="polite">
              <h2>{info.name}</h2>
              <p>{info.description}</p>
              {notice && <small>{notice}</small>}
            </div>
            <QueuePlayer
              key={current.row.id}
              media={current.media}
              onEnd={() => {
                if (next) play(next);
              }}
              onUnavailable={() => {
                if (next) play(next, true);
              }}
            />
            <div className="row queue-controls">
              <button
                aria-label="Previous"
                disabled={!index}
                onClick={() => play(items[index - 1])}
              >
                <SkipBack /> Previous
              </button>
              <button
                aria-label="Next"
                disabled={!next}
                onClick={() => play(next)}
              >
                Next <SkipForward />
              </button>
            </div>
            {next && (
              <small className="queue-next">
                Up next · {details(next).name}
              </small>
            )}
            <div className="row player-links">
              <a
                rel="noopener noreferrer"
                target="_blank"
                href={current.media.link}
              >
                Open in {current.media.provider}
                <ExternalLink />
              </a>
              <button
                onClick={() => {
                  edit(active);
                  select("");
                  notify("");
                }}
              >
                <Pencil />
                Edit
              </button>
            </div>
          </div>
        ) : editor && (editor === "new" || editing) ? (
          <Editor
            key={editor}
            {...{ kind, uid, save, noun, items, editing, close }}
          />
        ) : null}
      </dialog>
    </section>
  );
}

function Editor({
  kind,
  uid,
  save,
  noun,
  items,
  editing,
  close,
}: {
  kind: "song" | "pod";
  uid: string;
  save: Save;
  noun: string;
  items: RecordItem[];
  editing?: RecordItem;
  close: () => void;
}) {
  const row = editing?.row,
    song = kind === "song";
  const [url, setUrl] = useState(row?.link || "");
  const [name, setName] = useState(row?.text || "");
  const [description, setDescription] = useState(row?.by || "");
  const [cover, setCover] = useState(row?.cover || "");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [loading, load] = useState(false);
  const [retry, refresh] = useState(0);
  const source = mediaFromLink(kind, url);
  const link = source?.link;
  const duplicate =
    !!link && items.some((i) => i.row.id !== row?.id && i.media.link === link);
  const missingTitle =
    row?.text === editing?.media.provider + " · " + editing?.media.id;
  useEffect(() => {
    if (!link || duplicate || (row && !retry && !missingTitle)) return;
    let cancelled = false;
    load(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await api("media-info", { kind, link }, uid);
        if (cancelled) return;
        if (data.title)
          setName((value) =>
            !value.trim() || (missingTitle && value === row?.text)
              ? data.title
              : value,
          );
        if (data.cover) setCover(data.cover);
      } catch {
        /* A custom title works even when metadata is offline. */
      } finally {
        if (!cancelled) load(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [kind, link, uid, duplicate, row?.id, retry, missingTitle]);
  async function submit(remove = false) {
    if (!source || busy || (!remove && (!name.trim() || duplicate))) return;
    if (remove && !confirm("Remove this " + noun + "?")) return;
    wait(true);
    fail("");
    try {
      const ok = await save(
        {
          ...(row || create(kind)),
          link: source.link,
          text: name.trim(),
          by: description.trim(),
          cover: source.image || cover,
          deleted: remove,
        },
        true,
      );
      if (ok) close();
      else fail("Could not save changes.");
    } finally {
      wait(false);
    }
  }
  return (
    <form
      className="inside stack"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2>
        {editing ? "Edit " : "Add "}
        {noun}
      </h2>
      {!row && (
        <label>
          {song ? "YouTube or Spotify link" : "YouTube link"}
          <input
            type="url"
            placeholder="https://…"
            required
            maxLength={2048}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setName("");
              setCover("");
              load(false);
              fail("");
            }}
          />
        </label>
      )}
      {url.trim() && !source && (
        <p role="alert">
          {song
            ? "Use a YouTube video or Spotify track."
            : "Use a YouTube video."}
        </p>
      )}
      {duplicate && <p role="alert">This link is already saved.</p>}
      <label>
        {song ? "Song name" : "Episode name"}
        <input
          required
          maxLength={240}
          value={name}
          placeholder={loading ? "Finding the title…" : "Enter a title"}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Short description
        <input
          maxLength={160}
          value={description}
          placeholder={
            song
              ? "Artist, mood or a short note (optional)"
              : "Host, topic or a short note (optional)"
          }
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      {source &&
        !duplicate &&
        !loading &&
        (!name.trim() || !cover || missingTitle) && (
          <button type="button" onClick={() => refresh((n) => n + 1)}>
            <RefreshCw />
            Retry details
          </button>
        )}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        {row && (
          <button
            type="button"
            aria-label={"Remove " + noun}
            title={"Remove " + noun}
            disabled={busy}
            onClick={() => void submit(true)}
          >
            <Trash2 />
          </button>
        )}
        <button type="button" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button
          className="solid"
          disabled={!source || duplicate || busy || !name.trim()}
        >
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
