export type VideoSource =
  | { kind: "empty"; url: ""; label: "No video source" }
  | { kind: "youtube"; url: string; videoId: string; label: "YouTube" }
  | { kind: "direct"; url: string; label: "Direct video" }
  | { kind: "external"; url: string; label: string };

export const extractYouTubeVideoId = (input: string) => {
  const raw = input.trim();
  if (!raw) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (host.endsWith("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v) return v;

      const parts = url.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => ["embed", "shorts", "live"].includes(p));
      if (idx >= 0) return parts[idx + 1] ?? "";
    }
  } catch {
    return "";
  }

  return "";
};

export const getVideoSource = (input: string | null | undefined): VideoSource => {
  const raw = input?.trim() ?? "";
  if (!raw) return { kind: "empty", url: "", label: "No video source" };

  const youtubeId = extractYouTubeVideoId(raw);
  if (youtubeId) {
    return {
      kind: "youtube",
      url: `https://www.youtube.com/watch?v=${youtubeId}`,
      videoId: youtubeId,
      label: "YouTube",
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(raw)) {
    return { kind: "direct", url: raw, label: "Direct video" };
  }

  try {
    const url = new URL(raw);
    return { kind: "external", url: raw, label: url.hostname.replace(/^www\./, "") };
  } catch {
    return { kind: "external", url: raw, label: "External video" };
  }
};
