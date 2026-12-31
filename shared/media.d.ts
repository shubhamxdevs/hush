export type Media = {
  provider: "Spotify" | "YouTube";
  id: string;
  link: string;
  embed: string;
  image?: string;
};
export function mediaFromLink(kind: string, value: unknown): Media | null;
export function allowedCover(value: unknown): value is string;
