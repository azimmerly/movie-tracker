import { StarIcon } from "@heroicons/react/16/solid";
import { twMerge } from "tailwind-merge";

import { getMovieAvgRating } from "@/actions/movie";
import { Typography } from "@/components/ui/Typography";
import { MAX_STARS } from "@/consts";
import type { Movie } from "@/types";

type MovieAvgRatingProps = {
  movieId: Movie["id"];
};

export const MovieAvgRating = async ({ movieId }: MovieAvgRatingProps) => {
  const rating = await getMovieAvgRating(movieId);

  return (
    <Typography.Small muted className="flex items-center gap-0.75">
      <StarIcon
        className={twMerge(
          "mb-px size-4.5",
          rating
            ? "fill-amber-400 dark:fill-amber-500"
            : "fill-mist-400 dark:fill-mist-500",
        )}
      />
      {rating ? (
        <span>
          <span className="font-semibold text-mist-900 dark:text-white">
            {Number(rating.avg.toFixed(1))}
          </span>{" "}
          <span className="text-xs">
            / {MAX_STARS} ({rating.count}{" "}
            {rating.count === 1 ? "rating" : "ratings"})
          </span>
        </span>
      ) : (
        "No ratings yet"
      )}
    </Typography.Small>
  );
};
