import { useEffect, useRef, useState } from "react";
import type { Media } from "../shared/media";

interface YouTubeAPI {
  Player: new (
    frame: HTMLIFrameElement,
    options: {
      events: {
        onReady: (event: { target: { playVideo(): void } }) => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
        onAutoplayBlocked: () => void;
      };
    },
  ) => { destroy(): void };
}
interface Progress {
  playingURI?: string;
  isPaused: boolean;
  isBuffering: boolean;
  duration: number;
  position: number;
}
interface SpotifyController {
  addListener(name: "ready", fn: () => void): void;
  addListener(
    name: "playback_update",
    fn: (e: { data: Progress }) => void,
  ): void;
  play(): void;
  destroy(): void;
}
interface SpotifyAPI {
  createController(
    node: HTMLElement,
    options: { uri: string; width: string; height: number },
    ready: (controller: SpotifyController) => void,
  ): void;
}
declare global {
  interface Window {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
    onSpotifyIframeApiReady?: (api: SpotifyAPI) => void;
  }
}

// Load each provider once, on demand. A failed script can be retried.
function loadAPI<T>(url: string, register: (ready: (api: T) => void) => void) {
  let pending: Promise<T> | undefined;
  return () =>
    (pending ??= new Promise<T>((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error("Player unavailable"));
      };
      const timer = window.setTimeout(fail, 15000);
      register((api) => {
        clearTimeout(timer);
        script.onerror = null;
        resolve(api);
      });
      script.onerror = fail;
      script.src = url;
      script.async = true;
      document.body.append(script);
    }).catch((err) => {
      pending = undefined;
      throw err;
    }));
}
const youtube = loadAPI<YouTubeAPI>(
  "https://www.youtube.com/iframe_api",
  (ready) => {
    window.onYouTubeIframeAPIReady = () => {
      if (window.YT?.Player) ready(window.YT);
    };
  },
);
const spotify = loadAPI<SpotifyAPI>(
  "https://open.spotify.com/embed/iframe-api/v1",
  (ready) => {
    window.onSpotifyIframeApiReady = ready;
  },
);

export function QueuePlayer({
  media,
  onEnd,
  onUnavailable,
}: {
  media: Media;
  onEnd: () => void;
  onUnavailable: () => void;
}) {
  const { id, provider, embed } = media;
  const host = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState("Loading player…");
  const callbacks = useRef({ onEnd, onUnavailable });
  useEffect(() => {
    callbacks.current = { onEnd, onUnavailable };
  }, [onEnd, onUnavailable]);
  useEffect(() => {
    const root = host.current!;
    let closed = false,
      finished = false;
    let controller: { destroy(): void } | undefined;
    const prompt = "Tap play in the player to continue.";
    let timer = window.setTimeout(
      () =>
        setHint("Still loading. You can open the original link or skip ahead."),
      16000,
    );
    function message(value: string) {
      if (closed) return;
      clearTimeout(timer);
      setHint(value);
    }
    function play(start: () => void) {
      if (closed) return;
      message("");
      timer = window.setTimeout(() => message(prompt), 4500);
      try {
        start();
      } catch {
        message(prompt);
      }
    }
    function end(error = false) {
      if (closed || finished) return;
      finished = true;
      message(
        error
          ? "Unavailable in this player. Try the original link."
          : "End of queue.",
      );
      if (error) callbacks.current.onUnavailable();
      else callbacks.current.onEnd();
    }
    function frame(src: string) {
      const element = document.createElement("iframe");
      element.title = provider + " player";
      element.allow =
        "autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write";
      element.allowFullscreen = true;
      element.referrerPolicy = "strict-origin-when-cross-origin";
      element.src = src;
      root.replaceChildren(element);
      return element;
    }
    async function mount() {
      if (provider === "YouTube") {
        const api = window.YT?.Player ? window.YT : await youtube();
        if (closed) return;
        const url = new URL(embed);
        url.searchParams.set("enablejsapi", "1");
        url.searchParams.set("origin", location.origin);
        controller = new api.Player(frame(url.href), {
          events: {
            onReady: ({ target }) => play(() => target.playVideo()),
            onAutoplayBlocked: () => message(prompt),
            onStateChange: ({ data }) => {
              if (data === 1) {
                finished = false;
                message("");
              }
              if (data === 0) end();
            },
            onError: () => end(true),
          },
        });
        return;
      }
      const api = await spotify();
      if (closed) return;
      const slot = document.createElement("div");
      root.replaceChildren(slot);
      const uri = "spotify:track:" + id;
      api.createController(
        slot,
        { uri, width: "100%", height: 152 },
        (player) => {
          if (closed) {
            player.destroy();
            return;
          }
          controller = player;
          let started = false,
            lastPosition = 0;
          player.addListener("ready", () => play(() => player.play()));
          player.addListener("playback_update", ({ data }) => {
            if (
              closed ||
              data.isBuffering ||
              (data.playingURI && data.playingURI !== uri)
            )
              return;
            const { duration, position, isPaused } = data;
            if (!isPaused && !started) {
              started = true;
              message("");
            }
            // Spotify reports progress in milliseconds. Some embeds reset to
            // zero when a track finishes. An ordinary pause must not skip it.
            if (
              started &&
              duration > 0 &&
              (position >= duration ||
                (isPaused &&
                  position === 0 &&
                  lastPosition > 0 &&
                  duration - lastPosition < 1200))
            )
              end();
            lastPosition = position;
          });
        },
      );
    }
    mount().catch(() => {
      if (closed) return;
      frame(embed);
      message("Automatic playback unavailable. Use the player and Next.");
    });
    return () => {
      closed = true;
      clearTimeout(timer);
      try {
        controller?.destroy();
      } finally {
        root.replaceChildren();
      }
    };
  }, [id, provider, embed]);
  return (
    <div>
      <div
        ref={host}
        className={provider === "Spotify" ? "queue-spotify" : "queue-youtube"}
      />
      {hint && (
        <p className="queue-hint" role="status">
          {hint}
        </p>
      )}
    </div>
  );
}
