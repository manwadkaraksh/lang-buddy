import Image from "next/image";
import type { ReactNode } from "react";
import { LICENCE_URLS, type Picture } from "@/lib/content/picture-schema";
import { cn } from "@/lib/utils";

/**
 * A real photo in a lesson, with its credit line under it (author, site, licence, linked to the source). `children` sit on top
 * of the photo in a box with the photo's own shape, so hotspots placed in percent line up at any size.
 */
export function PhotoFigure({ picture, className, children }: { picture: Picture; className?: string; children?: ReactNode }) {
  return (
    <figure className={cn("space-y-2", className)}>
      <div className="relative overflow-hidden rounded-lg border border-line bg-secondary" style={{ aspectRatio: `${picture.width} / ${picture.height}` }}>
        <Image src={picture.file} alt={picture.alt} fill sizes="(min-width: 1024px) 48rem, 100vw" className="object-cover" />
        {children}
      </div>
      <figcaption className="text-xs text-ink-2">
        Photo: {picture.author} ·{" "}
        <a href={picture.source} target="_blank" rel="noopener noreferrer" className="rounded-sm underline underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          {picture.site}
        </a>{" "}
        ·{" "}
        <a href={LICENCE_URLS[picture.licence]} target="_blank" rel="noopener noreferrer" className="rounded-sm underline underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          {picture.licence}
        </a>
      </figcaption>
    </figure>
  );
}
