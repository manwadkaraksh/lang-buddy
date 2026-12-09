/**
 * Adds a real photo for a lesson (PRD 8.17): downloads it, resizes it to 1200px wide WebP under 200 KB in public/learn/photos/,
 * and adds or updates its credit in content/pictures.json. Only allowed licences are accepted.
 *
 * Wikimedia Commons (author, licence and source are read from the file page):
 *   npm run photo:add -- --id vhs-classroom --commons "File:Some photo.jpg" --alt "Adult learners in a classroom ..."
 * Unsplash or Pexels (give the credit yourself):
 *   npm run photo:add -- --id opening-hours --url <image url> --source <photo page> --author "Name" --licence Unsplash --site Unsplash --alt "..."
 * Optional: --crop left,top,width,height as fractions of the photo (0 to 1), for example "0,0,1,0.53" keeps the top 53%.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { Picture, PictureLicence, Pictures } from "../lib/content/picture-schema";

const MAX_BYTES = 200 * 1024;
const WIDTH = 1200;
const USER_AGENT = "lang-buddy-content/1.0 (lesson photos)";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
}

function need(name: string): string {
  const value = arg(name);
  if (!value) throw new Error(`--${name} is required`);
  return value;
}

const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** Reads the image URL, author and licence of a Wikimedia Commons file. */
async function fromCommons(title: string) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1600",
    iiextmetadatafilter: "LicenseShortName|Artist",
  }).toString();
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  const data = (await response.json()) as { query: { pages: Record<string, { imageinfo?: { thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> } };
  const info = Object.values(data.query.pages)[0]?.imageinfo?.[0];
  if (!info) throw new Error(`No Commons file called ${title}`);
  const licence = info.extmetadata.LicenseShortName?.value ?? "";
  const known = PictureLicence.options.find((option) => option === licence || (option === "CC0" && /^(CC0|Public domain)/i.test(licence)));
  if (!known) throw new Error(`Licence "${licence}" is not allowed (allowed: ${PictureLicence.options.join(", ")})`);
  return { imageUrl: info.thumburl, source: info.descriptionurl, author: plain(info.extmetadata.Artist?.value ?? "Unknown"), licence: known, site: "Wikimedia Commons" };
}

async function main() {
  const id = need("id");
  const alt = need("alt");
  const commons = arg("commons");
  const credit = commons
    ? await fromCommons(commons)
    : { imageUrl: need("url"), source: need("source"), author: need("author"), licence: PictureLicence.parse(need("licence")), site: need("site") };

  const response = await fetch(credit.imageUrl, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  let original = Buffer.from(await response.arrayBuffer());
  const crop = arg("crop");
  if (crop) {
    const [left, top, width, height] = crop.split(",").map(Number);
    if ([left, top, width, height].some((n) => !(n >= 0 && n <= 1)) || left + width > 1 || top + height > 1) throw new Error("--crop needs four fractions 0 to 1");
    const meta = await sharp(original).rotate().metadata();
    const w = meta.autoOrient?.width ?? meta.width ?? 0;
    const h = meta.autoOrient?.height ?? meta.height ?? 0;
    original = await sharp(original).rotate().extract({ left: Math.round(left * w), top: Math.round(top * h), width: Math.round(width * w), height: Math.round(height * h) }).toBuffer();
  }

  // Lower the quality step by step until the file is under 200 KB.
  let output = Buffer.alloc(0);
  for (let quality = 78; quality >= 40; quality -= 6) {
    output = await sharp(original).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (output.length <= MAX_BYTES) break;
  }
  if (output.length > MAX_BYTES) throw new Error(`Still ${Math.round(output.length / 1024)} KB at the lowest quality`);
  const { width = WIDTH, height = 0 } = await sharp(output).metadata();

  const dir = join(process.cwd(), "public", "learn", "photos");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${id}.webp`), output);

  const picture = Picture.parse({ id, file: `/learn/photos/${id}.webp`, alt, width, height, author: credit.author, source: credit.source, licence: credit.licence, site: credit.site });
  const file = join(process.cwd(), "content", "pictures.json");
  const pictures = Pictures.parse(JSON.parse(readFileSync(file, "utf-8"))).pictures.filter((existing) => existing.id !== id);
  writeFileSync(file, `${JSON.stringify({ pictures: [...pictures, picture] }, null, 2)}\n`);
  process.stdout.write(`Added ${id}: ${width}x${height}, ${Math.round(output.length / 1024)} KB, ${credit.licence} by ${credit.author}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
