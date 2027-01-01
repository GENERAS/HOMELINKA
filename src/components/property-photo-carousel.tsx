"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { optimizedCloudinaryUrl } from "@/lib/property-details";

type Photo = {
  id: string;
  secureUrl: string;
};

export function PropertyPhotoCarousel({
  href,
  title,
  area,
  media,
  priority = false,
  sizes,
}: {
  href: string;
  title: string;
  area: string;
  media: Photo[];
  priority?: boolean;
  sizes: string;
}) {
  const [index, setIndex] = useState(0);
  const cover = media[index] ?? media[0];
  const multiple = media.length > 1;

  if (!cover) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl bg-surface-muted text-sm text-muted">
        No photo yet
      </div>
    );
  }

  return (
    <div className="group relative aspect-square overflow-hidden rounded-xl bg-surface-muted">
      <Link
        href={href}
        aria-label={title}
        className="absolute inset-0 block focus-visible:outline-3 focus-visible:outline-brand-500 focus-visible:outline-offset-[-3px]"
      >
        <Image
          src={optimizedCloudinaryUrl(cover.secureUrl, { width: 800 })}
          alt={area ? `${title} in ${area}` : title}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover"
        />
      </Link>

      {multiple && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() =>
              setIndex((current) =>
                current === 0 ? media.length - 1 : current - 1,
              )
            }
            className="absolute left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink opacity-0 shadow-md transition-opacity hover:bg-white focus-visible:outline-3 focus-visible:outline-brand-500 group-focus-within:opacity-100 group-hover:opacity-100 sm:flex"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="m13 4-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() =>
              setIndex((current) =>
                current === media.length - 1 ? 0 : current + 1,
              )
            }
            className="absolute right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink opacity-0 shadow-md transition-opacity hover:bg-white focus-visible:outline-3 focus-visible:outline-brand-500 group-focus-within:opacity-100 group-hover:opacity-100 sm:flex"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="m7 4 6 6-6 6" />
            </svg>
          </button>
          <div className="absolute inset-x-0 bottom-1 z-20 flex justify-center transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
            {media.map((photo, photoIndex) => (
              <button
                key={photo.id}
                type="button"
                aria-label={`Show photo ${photoIndex + 1} of ${media.length}`}
                aria-current={photoIndex === index ? "true" : undefined}
                onClick={() => setIndex(photoIndex)}
                className="flex h-11 w-6 items-end justify-center pb-2 focus-visible:outline-3 focus-visible:outline-brand-500"
              >
                <span
                  className={
                    "block h-2 w-2 rounded-full shadow-sm " +
                    (photoIndex === index ? "bg-white" : "bg-white/60")
                  }
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
