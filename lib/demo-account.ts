/**
 * The "Try the demo account" shortcut exists for local development only (`npm run dev`). On Vercel, in preview deploys and in a
 * production build it is neither shown nor accepted (PRD 8.1).
 */
export function isDemoAccountAvailable() {
  return process.env.NODE_ENV === "development";
}
