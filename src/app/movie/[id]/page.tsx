import { CalendarDaysIcon as SmallCalendarDaysIcon } from "@heroicons/react/16/solid";
import {
  ArrowTopRightOnSquareIcon,
  CalendarDaysIcon,
  LanguageIcon,
} from "@heroicons/react/20/solid";
import { ClockIcon } from "@heroicons/react/24/outline";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthPrompt } from "@/components/AuthPrompt";
import { ErrorMessage } from "@/components/ErrorMessage";
import { GenreChip } from "@/components/movies/GenreChip";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { Chip } from "@/components/ui/Chip";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { Typography } from "@/components/ui/Typography";
import { IMDB_MOVIE_URL } from "@/consts";
import { getSession } from "@/data/auth";
import { getMovie, getMovieUserState } from "@/data/movie";
import { formatDate } from "@/utils/formatDate";
import { formatLanguage } from "@/utils/formatLanguage";
import { formatRuntime } from "@/utils/formatRuntime";
import { movieIdSchema } from "@/utils/validation/movie";
import { MovieAvgRating } from "./MovieAvgRating";
import { MovieUserActions } from "./MovieUserActions";

type MoviePageProps = {
  params: Promise<{ id: string }>;
};

const MoviePage = async ({ params }: MoviePageProps) => {
  const { id } = await params;
  const parsedId = movieIdSchema.safeParse(Number(id));

  if (!parsedId.success) {
    notFound();
  }

  const [{ data: movie, success }, { data: userState }, session] =
    await Promise.all([
      getMovie(parsedId.data),
      getMovieUserState(parsedId.data),
      getSession(),
    ]);

  if (!success) {
    return <ErrorMessage />;
  }

  if (!movie) {
    notFound();
  }

  return (
    <div className="mt-12 flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center lg:gap-12">
      <div className="flex shrink-0 flex-col items-center gap-4">
        <MoviePoster
          size="lg"
          alt={movie.title}
          posterPath={movie.posterPath}
          preload
          glow
        />
        {userState ? (
          <MovieUserActions
            movie={{ id: movie.id, title: movie.title }}
            inLibrary={userState.inLibrary}
            lists={userState.lists}
          />
        ) : (
          !session && (
            <AuthPrompt
              action="save this movie"
              className="text-center text-balance"
            />
          )
        )}
      </div>
      <div className="flex flex-col items-center gap-9 lg:max-w-lg lg:items-start">
        <div className="flex flex-col items-center gap-2.5 lg:items-start">
          <Typography.H1 className="mb-1.5 max-w-2xl text-center lg:text-left">
            {movie.title}
          </Typography.H1>
          {!!movie.tagline && (
            <Typography.Small
              muted
              className="mb-1 max-w-md text-center italic lg:text-left"
            >{`"${movie.tagline}"`}</Typography.Small>
          )}
          <div className="flex flex-wrap justify-center gap-1.25 lg:justify-start">
            {movie.status !== "Released" && (
              <Chip
                variant="secondary"
                text={movie.status}
                icon={SmallCalendarDaysIcon}
              />
            )}
            {movie.genres.slice(0, 3).map((genre) => (
              <GenreChip key={genre} genre={genre} />
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 lg:items-start">
          <div className="flex max-w-xl flex-wrap items-center justify-center gap-y-2 lg:justify-start">
            {!!movie.runtime && (
              <Tooltip
                label="Runtime"
                className="flex items-center before:mx-2 before:content-['·'] first:before:hidden"
              >
                <Typography.Small muted className="flex items-center gap-0.5">
                  <ClockIcon className="size-4" strokeWidth={2} />
                  {formatRuntime(movie.runtime)}
                </Typography.Small>
              </Tooltip>
            )}
            {!!movie.releaseDate && (
              <Tooltip
                label="Release date"
                className="flex items-center before:mx-2 before:content-['·'] first:before:hidden"
              >
                <Typography.Small muted className="flex items-center gap-0.75">
                  <CalendarDaysIcon className="size-4" />
                  {formatDate(movie.releaseDate)}
                </Typography.Small>
              </Tooltip>
            )}
            {!!movie.language && (
              <Tooltip
                label="Language"
                className="flex items-center before:mx-2 before:content-['·'] first:before:hidden"
              >
                <Typography.Small muted className="flex items-center gap-0.5">
                  <LanguageIcon className="size-4" />
                  {formatLanguage(movie.language)}
                </Typography.Small>
              </Tooltip>
            )}
          </div>
          <Suspense fallback={<Skeleton className="h-5 w-32" />}>
            <MovieAvgRating movieId={movie.id} />
          </Suspense>
          {!!movie.imdbId && (
            <Typography.Link
              target="_blank"
              rel="noopener noreferrer"
              href={`${IMDB_MOVIE_URL}/${movie.imdbId}`}
              className="flex items-center gap-0.75 text-sm font-medium"
            >
              <ArrowTopRightOnSquareIcon className="size-4" />
              IMDb
            </Typography.Link>
          )}
        </div>
        <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
          {!!movie.directors?.length && (
            <div className="flex max-w-md flex-col gap-1">
              <Typography.Small className="font-semibold">
                Directed by
              </Typography.Small>
              <Typography.Small muted className="text-pretty">
                {movie.directors.join(", ")}
              </Typography.Small>
            </div>
          )}
          {!!movie.cast?.length && (
            <div className="flex max-w-md flex-col gap-1">
              <Typography.Small className="font-semibold">
                Cast
              </Typography.Small>
              <Typography.Small muted className="text-pretty">
                {movie.cast.join(", ")}
              </Typography.Small>
            </div>
          )}
          {!!movie.overview && (
            <div className="flex max-w-xl flex-col gap-1">
              <Typography.Small className="font-semibold">
                Overview
              </Typography.Small>
              <Typography.Small muted className="text-justify text-pretty">
                {movie.overview}
              </Typography.Small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MoviePage;
