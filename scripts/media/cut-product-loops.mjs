// Cut a short silent loop from one of the delivered 60 s films (never touches the film itself).
// Usage: node scripts/media/cut-product-loops.mjs <id> <startSeconds> <durationSeconds>
// ffmpeg: resolved from the `ffmpeg-static` dependency, falling back to `ffmpeg` on PATH.
// Writes <id>-loop.webm|.mp4 and <id>-loop-poster.webp|-poster-640.webp into public/media/product-loops/,
// then prints a registry entry for content/product-loops.ts (set `subtitled` by looking at the frames).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
let ffmpeg = "ffmpeg";
try {
  ffmpeg = require("ffmpeg-static") || "ffmpeg";
} catch {}

// Film file stems differ from registry ids for the CRM film (crm-60s.mp4).
const FILM = {
  geo: "geo",
  "content-studio": "content-studio",
  "content-calendar": "content-calendar",
  "crm-ops": "crm",
};

const [id, startArg, durArg] = process.argv.slice(2);
const start = Number(startArg);
const duration = Number(durArg);
if (!FILM[id] || !Number.isFinite(start) || !Number.isFinite(duration) || duration < 6 || duration > 10) {
  console.error("Usage: node scripts/media/cut-product-loops.mjs <geo|content-studio|content-calendar|crm-ops> <startSeconds> <durationSeconds 6..10>");
  process.exit(1);
}

const root = process.cwd();
const filmSrc = `/media/product-videos/${FILM[id]}-60s.mp4`;
const input = join(root, "public", filmSrc);
const outDir = join(root, "public", "media", "product-loops");
mkdirSync(outDir, { recursive: true });
const out = (name) => join(outDir, `${id}-${name}`);

const run = (args) => {
  const r = spawnSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`ffmpeg failed: ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
};
const seek = ["-ss", String(start), "-t", String(duration), "-i", input];

run([...seek, "-an", "-vf", "scale=960:-2", "-c:v", "libaom-av1", "-crf", process.env.LOOP_WEBM_CRF || "40", "-b:v", "0", "-cpu-used", "4", "-row-mt", "1", "-g", "120", "-pix_fmt", "yuv420p", out("loop.webm")]);
run([...seek, "-an", "-vf", "scale=960:-2", "-c:v", "libx264", "-crf", process.env.LOOP_MP4_CRF || "28", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out("loop.mp4")]);
run([...seek, "-an", "-frames:v", "1", "-vf", "scale=1280:-2", "-c:v", "libwebp", "-quality", "80", out("loop-poster.webp")]);
run([...seek, "-an", "-frames:v", "1", "-vf", "scale=640:-2", "-c:v", "libwebp", "-quality", "80", out("loop-poster-640.webp")]);

const info = (name) => {
  const buf = readFileSync(out(name));
  return { bytes: statSync(out(name)).size, sha256: createHash("sha256").update(buf).digest("hex") };
};
const webm = info("loop.webm");
const mp4 = info("loop.mp4");
const probe = spawnSync(ffmpeg, ["-hide_banner", "-i", out("loop.mp4")], { encoding: "utf8" }).stderr;
const m = probe.match(/Video:.*?, (\d{2,5})x(\d{2,5})/);
const width = m ? Number(m[1]) : 960;
const height = m ? Number(m[2]) : 540;

console.log(`
  ${JSON.stringify(id)}: {
    id: ${JSON.stringify(id)},
    film: PRODUCT_VIDEOS[${JSON.stringify(id)}].src,
    start: ${start},
    duration: ${duration},
    webm: "/media/product-loops/${id}-loop.webm",
    mp4: "/media/product-loops/${id}-loop.mp4",
    poster: "/media/product-loops/${id}-loop-poster.webp",
    posterSmall: "/media/product-loops/${id}-loop-poster-640.webp",
    width: ${width},
    height: ${height},
    bytes: { webm: ${webm.bytes}, mp4: ${mp4.bytes} },
    sha256: {
      webm: "${webm.sha256}",
      mp4: "${mp4.sha256}",
    },
    subtitled: false, // SET BY LOOKING AT THE FRAMES
  },`);
