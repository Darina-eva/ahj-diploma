const PAGE =
  '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" />';

const ICONS = {
  image:
    '<rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  video:
    '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4" />',
  audio:
    '<path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />',
  document: `${PAGE}<path d="M16 13H8M16 17H8M10 9H8" />`,
  table: `${PAGE}<path d="M8 12h8M8 16h8M12 12v6" />`,
  archive:
    '<rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" />',
  code: `${PAGE}<path d="m10 13-2 2 2 2M14 17l2-2-2-2" />`,
  file: PAGE,
};

const EXTENSIONS = {
  image: [
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "svg",
    "bmp",
    "ico",
    "avif",
    "heic",
  ],
  video: ["mp4", "webm", "mov", "avi", "mkv", "ogv", "m4v"],
  audio: ["mp3", "wav", "ogg", "oga", "flac", "aac", "m4a", "opus"],
  document: ["txt", "md", "pdf", "doc", "docx", "rtf", "odt"],
  table: ["csv", "xls", "xlsx", "ods"],
  archive: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"],
  code: [
    "js",
    "ts",
    "json",
    "html",
    "css",
    "py",
    "java",
    "c",
    "cpp",
    "xml",
    "yml",
    "yaml",
    "sh",
  ],
};

export function fileKind(file) {
  const extension = file.name.includes(".")
    ? file.name.split(".").pop().toLowerCase()
    : "";
  const byExtension = Object.keys(EXTENSIONS).find((kind) =>
    EXTENSIONS[kind].includes(extension),
  );
  if (byExtension) return byExtension;
  const mime = file.mime || "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("text/")) return "document";
  return "file";
}

export function fileIcon(file) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[fileKind(file)]}</svg>`;
}
