import picturesJson from "@/content/pictures.json";
import { Pictures, type Picture } from "./picture-schema";

// Small and safe for the browser: credits and sizes only, the photos themselves are files in public/learn/photos/.
const byId = new Map(Pictures.parse(picturesJson).pictures.map((picture) => [picture.id, picture]));

/** The photo with this id, or null when content/pictures.json has none (the validator makes sure that never ships). */
export function getPicture(id: string): Picture | null {
  return byId.get(id) ?? null;
}
