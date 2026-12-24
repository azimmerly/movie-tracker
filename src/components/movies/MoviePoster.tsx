import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { twMerge } from "tailwind-merge";

import { Skeleton } from "@/components/ui/Skeleton";
import { getMovieImage, type MovieImageSize } from "@/utils/getMovieImage";

type MoviePosterProps = {
  alt: string;
  href?: string;
  posterPath: string;
  size: MovieImageSize;
  preload?: boolean;
  glow?: boolean;
};

const IMAGE_CONFIG = {
  sm: {
    width: 64,
    height: 96,
    wrapperClass: "h-24 w-16 rounded",
    sizes: "64px",
  },
  md: {
    width: 80,
    height: 120,
    wrapperClass: "h-31.5 w-21 rounded-md sm:h-36 sm:w-24",
    sizes: "(min-width: 640px) 96px, 84px",
  },
  lg: {
    width: 320,
    height: 480,
    wrapperClass: "h-84 w-56 rounded-lg lg:h-120 lg:w-80 lg:rounded-xl",
    sizes: "(min-width: 1024px) 320px, 224px",
  },
  fill: {
    width: 342,
    height: 513,
    wrapperClass: "block aspect-2/3 w-full rounded-xl",
    sizes: "(min-width: 1024px) 240px, (min-width: 640px) 25vw, 50vw",
  },
} as const;

export const MoviePoster = ({
  posterPath,
  alt,
  size,
  href,
  preload,
  glow,
}: MoviePosterProps) => {
  const { width, height, wrapperClass, sizes } = IMAGE_CONFIG[size];
  const src = getMovieImage(posterPath, size);
  const className = twMerge(
    "relative shrink-0 overflow-hidden shadow-xs",
    wrapperClass,
  );

  const content = (
    <>
      <Skeleton className="absolute inset-0" />
      <Image
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        src={src}
        className="relative h-full w-full rounded-[inherit] object-cover"
        preload={preload}
        unoptimized
        draggable={false}
      />
    </>
  );

  if (href) {
    return (
      <Link href={href as Route} className={className}>
        {content}
        <span className="poster-shimmer" aria-hidden />
      </Link>
    );
  }

  const poster = <div className={className}>{content}</div>;

  if (glow) {
    return (
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 -z-10 scale-x-120 scale-y-108 overflow-hidden opacity-25 blur-3xl brightness-150 saturate-220 dark:brightness-110">
          <Image
            fill
            unoptimized
            alt=""
            loading="eager"
            src={src}
            className="scale-125 object-cover"
          />
        </div>
        {poster}
      </div>
    );
  }

  return poster;
};
