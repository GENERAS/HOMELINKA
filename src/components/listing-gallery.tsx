"use client";

import Image from "next/image";
import { useState } from "react";

import { optimizedCloudinaryUrl } from "@/lib/property-details";

export type GalleryImage = {
  id: string;
  secureUrl: string;
};

export function ListingGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];

  if (!current) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-surface-muted text-sm text-muted ">
        No photo yet
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-muted ">
        <Image
          key={current.id}
          src={optimizedCloudinaryUrl(current.secureUrl, { width: 1200 })}
          alt={title}
          fill
          sizes="(max-width: 1023px) 100vw, 760px"
          className="object-cover"
          priority={active === 0}
        />
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">
            {active + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show photo ${index + 1}`}
              className={
                "relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 bg-surface-muted  " +
                (index === active
                  ? "border-brand-500"
                  : "border-transparent")
              }
            >
              <Image
                src={optimizedCloudinaryUrl(image.secureUrl, { width: 240 })}
                alt={`${title} photo ${index + 1}`}
                fill
                sizes="112px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
