import { z } from "zod";

// The shape of content/pictures.json: every real photo a lesson shows, with its credit and licence. Photos are shared by all levels.
const Id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/);

/** The only licences a photo may have (PRD 8.17). Anything else is rejected by `npm run content:validate`. */
export const PictureLicence = z.enum(["CC0", "CC BY 4.0", "CC BY-SA 4.0", "Unsplash", "Pexels"]);

export const LICENCE_URLS: Record<z.infer<typeof PictureLicence>, string> = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  Unsplash: "https://unsplash.com/license",
  Pexels: "https://www.pexels.com/license/",
};

export const Picture = z.object({
  id: Id,
  file: z.string().regex(/^\/learn\/photos\/[a-z0-9-]+\.webp$/), // served from public/
  alt: z.string().min(10), // what the photo shows, for screen readers
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  author: z.string().min(1),
  source: z.string().url(), // the page the photo was taken from
  licence: PictureLicence,
  /** "Unsplash", "Pexels" or "Wikimedia Commons", for the credit line. */
  site: z.string().min(1),
});

export const Pictures = z.object({ pictures: z.array(Picture) });

export type Picture = z.infer<typeof Picture>;
export type PictureLicence = z.infer<typeof PictureLicence>;
