"use client";

import { Checkbox } from "@headlessui/react";
import { StarIcon } from "@heroicons/react/16/solid";
import { HeartIcon } from "@heroicons/react/20/solid";
import { startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { updateMovieAction } from "@/actions/movie";
import { Popover } from "@/components/ui/Popover";
import { MAX_STARS } from "@/consts";
import type { Movie, UserMovie } from "@/types";

type MovieRating = Pick<UserMovie, "rating" | "favorite">;

type MovieRatingControlsProps = {
  owner: boolean;
  movieId: Movie["id"];
} & MovieRating;

export const MovieRatingControls = ({
  owner,
  movieId,
  rating,
  favorite,
}: MovieRatingControlsProps) => {
  const [starClicks, setStarClicks] = useState(0);
  const [optimistic, setOptimistic] = useOptimistic(
    { rating, favorite },
    (current, change: Partial<MovieRating>) => ({ ...current, ...change }),
  );

  const handleUpdate = (change: Partial<MovieRating>) => {
    startTransition(async () => {
      setOptimistic(change);
      try {
        const res = await updateMovieAction({
          movieId,
          ...optimistic,
          ...change,
        });
        if (!res.success) {
          toast.error(res.message);
        }
      } catch {
        toast.error("Something went wrong");
      }
    });
  };

  const renderStars = (rating: UserMovie["rating"]) => {
    return Array.from({ length: MAX_STARS }, (_, index) => {
      const fullValue = (index + 1) * 2;
      const halfValue = fullValue - 1;
      const isFull = rating >= fullValue;
      const isHalf = !isFull && rating >= halfValue;
      const isFilled = isFull || isHalf;

      return (
        <span key={index} className="relative size-5.5">
          <span
            key={isFilled ? starClicks : "stable"}
            className={twMerge("relative block", isFilled && "animate-pop-in")}
          >
            <StarIcon className="size-5.5 fill-mist-200 dark:fill-mist-700" />
            {isFilled && (
              <StarIcon
                className={twMerge(
                  "absolute inset-0 size-5.5 fill-amber-400 dark:fill-amber-500",
                  isHalf && "[clip-path:inset(0_50%_0_0)]",
                )}
              />
            )}
          </span>
          {owner &&
            [halfValue, fullValue].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={rating === value}
                aria-label={`Rate ${value / 2} out of ${MAX_STARS} stars`}
                className={twMerge(
                  "absolute inset-y-0 w-1/2 cursor-pointer",
                  value === halfValue ? "left-0" : "right-0",
                )}
                onClick={() => {
                  setStarClicks((clicks) => clicks + 1);
                  handleUpdate({ rating: rating === value ? 0 : value });
                }}
              />
            ))}
        </span>
      );
    });
  };

  const renderHeart = (favorite: UserMovie["favorite"]) => {
    const icon = (
      <HeartIcon
        key={+favorite}
        className={twMerge(
          "size-5.25",
          favorite
            ? "animate-pop-in fill-rose-400 dark:fill-rose-500"
            : "fill-mist-200 dark:fill-mist-700",
        )}
      />
    );

    return owner ? (
      <Checkbox
        aria-label="Favorite"
        checked={favorite}
        onChange={(checked) => handleUpdate({ favorite: checked })}
        className="mt-px ml-2 flex cursor-pointer items-center"
      >
        {icon}
      </Checkbox>
    ) : (
      <span className="mt-px ml-2">{icon}</span>
    );
  };

  const ratingAndFavorite = (
    <>
      {renderStars(optimistic.rating)}
      {renderHeart(optimistic.favorite)}
    </>
  );

  if (owner) {
    return <div className="mt-3 flex items-center">{ratingAndFavorite}</div>;
  }

  return (
    <Popover
      label="You can only rate or favorite your own movies"
      className="mt-3"
    >
      <span className="sr-only">
        {rating ? `Rated ${rating / 2} out of ${MAX_STARS} stars` : "Not rated"}
      </span>
      {ratingAndFavorite}
    </Popover>
  );
};
