// Generates public/images, public/icons and public/fonts (idempotent).
// Usage: node deploy/build-assets.mjs [cacheDir]
import sharp from "sharp";
import { mkdir, writeFile, readFile, access, cp } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pub = path.join(root, "public");
const cache = process.argv[2];
const exists = (p) => access(p).then(() => true, () => false);

if (cache && (await exists(path.join(cache, "icons/.assets-v3")))) {
  for (const d of ["images", "icons", "fonts"]) await cp(path.join(cache, d), path.join(pub, d), { recursive: true });
  console.log("assets restored from cache"); process.exit(0);
}

const CDN = "https://images.fillout.com/937733/7d94a832dc04b8e0/generated-images/";
const src = {
  "hero": "9JPK5nb7Zcv4Y1B1DBatvb/img_87he1KRzy_jic1Xm.jpg",
  "salons/mahoor": "4VWHyaHXcphRW8QKG2SiNE/img_BGoLMobv8JCkO2Ir.jpg",
  "salons/avin": "qVfdiPUDN7YgUce41h8tpe/img_EQCt2FqD_JE49Cc7.jpg",
  "salons/rose": "jaQ24YX92gwoVYwWvk2UYP/img_5WQFHTyL8TFuiegj.jpg",
  "salons/nilo": "hXo8p9UAmZ9mnXyPtUxz2c/img_pZOMY_psTSYwxOjf.jpg",
  "salons/derma": "2nJm2KZAde2m9d18MXRNtq/img_Wwe4ykoNVlrfVTAh.jpg",
  "salons/spa": "qL3z5Q8PC3XnWmR7Gtz7Zd/img_OG0W4aMsHLt3t2hm.jpg",
  "staff/staff-1": "f9dXL6CM3mAq2EQaUN9rk9/img__EWFdnm0OIs7TbVW.jpg",
  "staff/staff-2": "vuVoqyRZ4RUtua9rWXZpBP/img_7na4nJljXkJAmRpq.jpg",
  "staff/staff-3": "ejYRkPuNS9YCtyAEnrLbuC/img__vJIZUwXHId1dANS.jpg",
  "stories/promo": "qEad4zKKGpRitoKFXdqqUF/img__UfRzF6Phz-9KoPy.jpg",
};
const img = (p) => path.join(pub, "images", p + ".jpg");
for (const d of ["images/salons", "images/staff", "images/stories", "icons", "fonts"]) await mkdir(path.join(pub, d), { recursive: true });

const buf = {};
for (const [name, file] of Object.entries(src)) {
  const res = await fetch(CDN + file);
  if (!res.ok) throw new Error(`download failed ${name}: ${res.status}`);
  buf[name] = Buffer.from(await res.arrayBuffer());
  await sharp(buf[name]).jpeg({ quality: 82, mozjpeg: true }).toFile(img(name));
}
for (const b of ["mahoor", "avin", "rose", "nilo", "derma", "spa"]) {
  const s = buf["salons/" + b];
  const { width: w, height: h } = await sharp(s).metadata();
  await sharp(s).extract({ left: Math.round(w * 0.25), top: Math.round(h * 0.2), width: Math.round(w * 0.6), height: Math.round(h * 0.6) })
    .resize(1200, 900).jpeg({ quality: 82 }).toFile(img(`salons/${b}-detail`));
  await sharp(s).flop().modulate({ saturation: 1.05 }).tint({ r: 255, g: 236, b: 220 }).jpeg({ quality: 82 }).toFile(img(`salons/${b}-warm`));
  await sharp(s).modulate({ saturation: 0.75, brightness: 1.08 }).jpeg({ quality: 82 }).toFile(img(`salons/${b}-soft`));
  await sharp(s).resize(720, 1280, { fit: "cover" }).jpeg({ quality: 82 }).toFile(img(`stories/${b}-story`));
}
for (const [to, from] of [[4, 1], [5, 2], [6, 3]])
  await sharp(buf[`staff/staff-${from}`]).flop().modulate({ saturation: 0.85 }).jpeg({ quality: 82 }).toFile(img(`staff/staff-${to}`));

// App icons are rendered from the vector mark.
const markSquare = await readFile(path.join(root, "deploy", "logo-mark-square.svg"));
const markRound = await readFile(path.join(pub, "logo-mark.svg"));
const render = (svg, size) => sharp(svg, { density: Math.max(72, Math.ceil((72 * size) / 100) * 2) }).resize(size, size).png();
for (const s of [192, 256, 384, 512]) await render(markRound, s).toFile(path.join(pub, "icons", `icon-${s}.png`));
for (const s of [192, 512]) await render(markSquare, s).toFile(path.join(pub, "icons", `maskable-${s}.png`));
await render(markSquare, 180).flatten({ background: "#D63384" }).toFile(path.join(pub, "icons", "apple-touch-icon.png"));
await render(markRound, 32).toFile(path.join(pub, "icons", "favicon-32.png"));
// iOS splash screens (portrait) for common iPhones
const splashes = [[1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532], [1125, 2436], [828, 1792], [750, 1334]];
for (const [w, h] of splashes) {
  const m = Math.round(w * 0.3);
  const icon = await render(markRound, m).toBuffer();
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFF7FA"/><stop offset="100%" stop-color="#FDE4EC"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="${Math.round(h / 2 + m * 0.85)}" font-family="Vazirmatn, Tahoma, sans-serif" font-size="${Math.round(w * 0.065)}" font-weight="700" fill="#7E2E5C" text-anchor="middle">زیبا تایم</text></svg>`);
  await sharp(bg).composite([{ input: icon, top: Math.round(h / 2 - m * 0.7), left: Math.round((w - m) / 2) }]).png().toFile(path.join(pub, "icons", `splash-${w}x${h}.png`));
}
await sharp(buf.hero).resize(1280, 720, { fit: "cover" }).png().toFile(path.join(pub, "icons/screenshot-wide.png"));
await sharp(buf.hero).resize(750, 1334, { fit: "cover" }).png().toFile(path.join(pub, "icons/screenshot-tall.png"));

for (const w of ["Light", "Regular", "Medium", "Bold"]) {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-${w}.woff2`);
  if (!res.ok) throw new Error(`font ${w}: ${res.status}`);
  await writeFile(path.join(pub, "fonts", `Vazirmatn-${w}.woff2`), Buffer.from(await res.arrayBuffer()));
}
await writeFile(path.join(pub, "icons", ".assets-v3"), "ok");
if (cache) for (const d of ["images", "icons", "fonts"]) await cp(path.join(pub, d), path.join(cache, d), { recursive: true });
console.log("assets generated");
