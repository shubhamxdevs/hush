// Resolve a user-supplied link to a known provider and a single canonical item.
// All outbound URLs are constructed from the validated ID.
export function mediaFromLink(kind, value) {
  if (
    typeof value !== "string" ||
    value.length > 2048 ||
    !["song", "pod"].includes(kind)
  )
    return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.port ||
    url.username ||
    url.password
  )
    return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.replace(/\/$/, "");
  if (kind === "song" && host === "open.spotify.com") {
    const match = path.match(
      /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})$/i,
    );
    if (!match) return null;
    const id = match[1];
    return {
      provider: "Spotify",
      id,
      link: "https://open.spotify.com/track/" + id,
      embed: "https://open.spotify.com/embed/track/" + id,
    };
  }
  let id;
  if (host === "youtu.be") id = path.slice(1);
  else if (
    [
      "youtube.com",
      "music.youtube.com",
      "m.youtube.com",
      "youtube-nocookie.com",
    ].includes(host)
  ) {
    id =
      path === "/watch"
        ? url.searchParams.get("v")
        : path.match(/^\/(?:embed|live|shorts|v)\/([\w-]+)$/)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return {
    provider: "YouTube",
    id,
    link: "https://www.youtube.com/watch?v=" + id,
    embed: "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1",
    image: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
  };
}
export function allowedCover(value) {
  if (typeof value !== "string" || value.length > 1200) return false;
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        "i.scdn.co",
        "image-cdn-ak.spotifycdn.com",
        "image-cdn-fa.spotifycdn.com",
        "image-cdn.spotifycdn.com",
        "mosaic.scdn.co",
        "i.ytimg.com",
      ].includes(u.hostname)
    );
  } catch {
    return false;
  }
}
