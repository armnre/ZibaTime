// Generates public/images, public/icons and public/fonts (idempotent).
// Usage: node deploy/build-assets.mjs [cacheDir]
import sharp from "sharp";
import { mkdir, writeFile, readFile, access, cp } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pub = path.join(root, "public");
const cache = process.argv[2];
const exists = (p) => access(p).then(() => true, () => false);

if (cache && (await exists(path.join(cache, "images/hero.jpg")))) {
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

const logo = await sharp(await readFile(path.join(root, "Logo.png"))).trim().png().toBuffer();
const icon = async (size, pad, name) => {
  const inner = Math.round(size * (1 - 2 * pad));
  const l = await sharp(logo).resize(inner, inner, { fit: "inside" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: "#ffffff" } })
    .composite([{ input: l, gravity: "center" }]).png().toFile(path.join(pub, "icons", name));
};
for (const s of [192, 256, 384, 512]) await icon(s, 0.1, `icon-${s}.png`);
for (const s of [192, 512]) await icon(s, 0.22, `maskable-${s}.png`);
await icon(180, 0.1, "apple-touch-icon.png");
await sharp(buf.hero).resize(1280, 720, { fit: "cover" }).png().toFile(path.join(pub, "icons/screenshot-wide.png"));
await sharp(buf.hero).resize(750, 1334, { fit: "cover" }).png().toFile(path.join(pub, "icons/screenshot-tall.png"));

for (const w of ["Light", "Regular", "Medium", "Bold"]) {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-${w}.woff2`);
  if (!res.ok) throw new Error(`font ${w}: ${res.status}`);
  await writeFile(path.join(pub, "fonts", `Vazirmatn-${w}.woff2`), Buffer.from(await res.arrayBuffer()));
}
if (cache) for (const d of ["images", "icons", "fonts"]) await cp(path.join(pub, d), path.join(cache, d), { recursive: true });
console.log("assets generated");
