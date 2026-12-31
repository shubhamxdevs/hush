import { useState, useRef, useEffect } from "react";
import {
  Disc3,
  Mic,
  Plus,
  Trash2,
  X,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { api, create, type Entry } from "./data";
import { allowedCover, mediaFromLink } from "../shared/media";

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
export function Shelf({
  kind,
  rows,
  save,
  uid,
}: {
  kind: "song" | "pod";
  rows: Entry[];
  save: (e: Entry, quiet?: boolean) => Promise<boolean>;
  uid: string;
}) {
  const song = kind === "song",
    noun = song ? "song" : "podcast",
    title = song ? "Songs" : "Pods";
  const items = rows
    .filter((r) => r.kind === kind && !r.deleted)
    .sort((a, b) => b.stamp - a.stamp);
  const [active, view] = useState(""),
    [url, setUrl] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const item = items.find((r) => r.id === active),
    media = item && mediaFromLink(kind, item.link);
  const parsed = mediaFromLink(kind, url);
  useEffect(() => {
    if (active) {
      dialog.current?.showModal();
      input.current?.focus();
    } else dialog.current?.close();
  }, [active]);
  function close() {
    view("");
    fail("");
    setUrl("");
  }
  async function add(refresh?: Entry) {
    if (busy) return;
    const source = mediaFromLink(kind, refresh?.link || url);
    if (!source) {
      fail(
        song
          ? "Paste a YouTube video or Spotify track link."
          : "Paste a YouTube video link.",
      );
      return;
    }
    if (!refresh && items.some((i) => i.link === source.link)) {
      fail("This link is already saved.");
      return;
    }
    wait(true);
    fail("");
    let data: { title?: string; cover?: string } = {};
    try {
      data = await api("media-info", { kind, link: source.link }, uid);
    } catch {
      /* A link can be saved even if its cover is unavailable. */
    }
    try {
      if (refresh && !data.cover && !data.title) {
        fail("Cover unavailable. You can still try the player.");
        return;
      }
      const row = {
        ...(refresh || create(kind)),
        link: source.link,
        cover: source.image || data.cover || refresh?.cover || "",
        text:
          data.title || refresh?.text || source.provider + " · " + source.id,
      };
      const ok = await save(row, true);
      if (!ok) fail("Could not save this link.");
      else if (!refresh) close();
    } finally {
      wait(false);
    }
  }
  return (
    <section className="shelf">
      <header className="subhead">
        <div>
          <h1>{title}</h1>
          <p>
            {song
              ? "Your songs from YouTube and Spotify."
              : "Your saved YouTube podcasts."}
          </p>
        </div>
        <button className="solid" onClick={() => view("new")}>
          <Plus />
          Add {noun}
        </button>
      </header>
      {!items.length ? (
        <div className="sheet blank">
          {song ? <Disc3 /> : <Mic />}
          <h2>{song ? "Your first record" : "Your first episode"}</h2>
          <p>
            {song
              ? "Save a link, then open its cover to listen."
              : "Save a YouTube link to watch an episode here."}
          </p>
        </div>
      ) : (
        <div className="shelf-grid">
          {items.map((e) => (
            <button
              className="art"
              key={e.id + "-" + e.cover}
              aria-label={"Open " + e.text}
              title={e.text}
              onClick={() => view(e.id)}
            >
              <Art item={e} />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className={item ? "player" : ""}
        aria-label={item?.text || "Add " + noun}
        onCancel={(event) => {
          if (busy) event.preventDefault();
          else close();
        }}
        onClick={(e) => {
          if (e.target === dialog.current && !busy) close();
        }}
      >
        {active === "new" ? (
          <form
            className="inside stack"
            onSubmit={(e) => {
              e.preventDefault();
              void add();
            }}
          >
            <h2>Add {noun}</h2>
            <label>
              {song ? "YouTube or Spotify link" : "YouTube link"}
              <input
                ref={input}
                type="url"
                placeholder="https://…"
                required
                maxLength={2048}
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  fail("");
                }}
              />
            </label>
            {url.trim() && !parsed && (
              <p role="alert">
                {song
                  ? "Use a YouTube video or a Spotify track."
                  : "Use a YouTube video link."}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button type="button" disabled={busy} onClick={close}>
                Cancel
              </button>
              <button className="solid" disabled={!parsed || busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        ) : active && item && media ? (
          <div className="inside stack">
            <div className="row">
              <h2>{item.text}</h2>
              <button title="Close player" onClick={close}>
                <X />
              </button>
            </div>
            <iframe
              key={media.link}
              className={
                media.provider === "Spotify" ? "spotify-frame" : "yt-frame"
              }
              src={media.embed}
              title={item.text}
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write"
            />
            <div className="row player-links">
              <a rel="noopener noreferrer" target="_blank" href={media.link}>
                Open in {media.provider}
                <ExternalLink />
              </a>
              {!item.cover && (
                <button
                  disabled={busy}
                  onClick={() => add(item)}
                  title="Retry cover"
                >
                  <RefreshCw />
                </button>
              )}
              <button
                disabled={busy}
                title={"Remove " + noun}
                onClick={async () => {
                  if (
                    confirm("Remove this link from " + title + "?") &&
                    (await save({ ...item, deleted: true }, true))
                  )
                    close();
                }}
              >
                <Trash2 />
                Remove
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
          </div>
        ) : active ? (
          <div className="inside">
            <button onClick={close}>Close</button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
