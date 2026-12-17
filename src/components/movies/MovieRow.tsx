import { CalendarDaysIcon } from "@heroicons/react/16/solid";
import Link from "next/link";

import { GenreChip } from "@/components/movies/GenreChip";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { MovieRatingControls } from "@/components/movies/MovieRatingControls";
import { Tooltip } from "@/components/ui/Tooltip";
import { Typography } from "@/components/ui/Typography";
import type { Movie, UserMovie } from "@/types";
import { formatDate, formatYear } from "@/utils/formatDate";

type MovieRowProps = {
  movie: Movie;
  owner: boolean;
  options: React.ReactNode;
  priority?: boolean;
  children?: React.ReactNode;
} & Pick<UserMovie, "rating" | "favorite">;

export const MovieRow = ({
  movie,
  owner,
  rating,
  favorite,
  options,
  priority,
  children,
}: MovieRowProps) => (
  <li className="flex justify-between py-4">
    <div className="flex gap-4">
      <div className="flex shrink-0 self-start rounded-md transition ease-out hover:-translate-y-0.5 hover:scale-103 hover:shadow-md has-focus-visible:-translate-y-0.5 has-focus-visible:scale-103 has-focus-visible:shadow-md">
        <MoviePoster
          size="md"
          alt={movie.title}
          posterPath={movie.posterPath}
          href={`/movie/${movie.id}`}
          priority={priority}
        />
      </div>
      <div>
        <span className="flex flex-wrap gap-x-3 gap-y-0.5">
          <Link href={`/movie/${movie.id}`}>
            <Typography.Body className="text-base font-semibold hover:underline">
              {movie.title}
            </Typography.Body>
          </Link>
          <Tooltip
            label={formatDate(movie.releaseDate)}
            className="self-center"
          >
            <Typography.Tiny muted className="flex items-center gap-0.5">
              <CalendarDaysIcon className="mb-px size-3.5" />
              {formatYear(movie.releaseDate)}
            </Typography.Tiny>
          </Tooltip>
        </span>
        <div className="mt-2 flex flex-wrap gap-1.25">
          {movie.genres.slice(0, 3).map((genre) => (
            <GenreChip
              key={genre}
              genre={genre}
              className="text-[11px] sm:text-xs"
            />
          ))}
        </div>
        <MovieRatingControls
          owner={owner}
          movieId={movie.id}
          rating={rating}
          favorite={favorite}
        />
        {children}
      </div>
    </div>
    {options}
  </li>
);
