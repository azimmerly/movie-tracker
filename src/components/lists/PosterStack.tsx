import { FilmIcon } from "@heroicons/react/16/solid";
import Image from "next/image";

import { getMovieImage } from "@/utils/getMovieImage";

export const PosterStack = ({ paths }: { paths: string[] }) => {
  if (!paths.length) {
    return (
      <div
        aria-hidden="true"
        className="hidden h-16 w-11 shrink-0 items-center justify-center rounded-md border-2 border-dashed border-mist-200 text-mist-200 sm:flex dark:border-mist-700/60 dark:text-mist-700/60"
      >
        <FilmIcon className="size-4" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="hidden shrink-0 items-center sm:flex">
      {paths.map((path, index) => (
        <span
          key={path}
          className="poster-fan -ml-3.5 shrink-0 origin-[50%_120%] first:ml-0"
          style={
            {
              "--i": index,
              "--r": paths.length - 1 - index,
            } as React.CSSProperties
          }
        >
          <Image
            src={getMovieImage(path, "sm")}
            alt=""
            width={44}
            height={64}
            unoptimized
            draggable={false}
            className="block h-16 w-11 rounded-md object-cover shadow-sm ring-2 ring-white dark:ring-mist-900"
          />
        </span>
      ))}
    </div>
  );
};
