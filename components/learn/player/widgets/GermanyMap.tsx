/**
 * A stylised map of Germany, Switzerland and Austria in a 100 by 110 box (not to scale, and not a real outline: it only
 * has to show roughly where north, south and the neighbours are). The pins sit on top as buttons, placed in percent of
 * the same box, and the country names are printed in HTML so they stay readable at any size.
 */
export const MAP_ASPECT = 100 / 110;

const GERMANY = "M38 6 L52 3 L66 7 L80 15 L84 30 L82 46 L76 58 L80 70 L72 78 L58 80 L48 84 L36 80 L26 72 L28 60 L22 50 L26 38 L30 24 Z";
const AUSTRIA = "M58 80 L72 78 L80 70 L92 72 L96 80 L86 90 L66 92 L56 88 Z";
const SWITZERLAND = "M26 72 L36 80 L48 84 L46 94 L34 98 L22 92 L20 80 Z";

export function GermanyMap() {
  return (
    <svg aria-hidden viewBox="0 0 100 110" className="absolute inset-0 size-full">
      <g strokeLinejoin="round" strokeWidth="0.9" vectorEffect="non-scaling-stroke">
        <path d={SWITZERLAND} className="fill-map-land-2 stroke-map-line" />
        <path d={AUSTRIA} className="fill-map-land-2 stroke-map-line" />
        <path d={GERMANY} className="fill-map-land stroke-map-line" />
      </g>
    </svg>
  );
}

const COUNTRY_LABEL = "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[0.6875rem] font-bold uppercase tracking-widest text-ink-2";

/** The three country names, printed over the shapes. */
export function CountryLabels() {
  return (
    <>
      <span aria-hidden className={COUNTRY_LABEL} style={{ left: "52%", top: "48%" }}>
        Deutschland
      </span>
      <span aria-hidden className={COUNTRY_LABEL} style={{ left: "31%", top: "73%" }}>
        Schweiz
      </span>
      <span aria-hidden className={COUNTRY_LABEL} style={{ left: "77%", top: "80%" }}>
        Österreich
      </span>
    </>
  );
}
