import { notFound } from "next/navigation";

import { browseMovies } from "@/actions/movie";
import { ActiveFilter } from "@/components/ActiveFilter";
import { ErrorMessage } from "@/components/ErrorMessage";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { NothingFound } from "@/components/NothingFound";
import { Pagination } from "@/components/Pagination";
import { SearchInput } from "@/components/SearchInput";
import { Typography } from "@/components/ui/Typography";
import { BROWSE_MOVIES_MAX_RESULTS, BROWSE_MOVIES_PAGE_SIZE } from "@/consts";
import { formatYear } from "@/utils/formatDate";
import { getGenreId } from "@/utils/getGenreId";
import { handleInvalidPage, parsePage } from "@/utils/pagination";

type MoviesProps = {
  searchParams: Promise<{ search?: string; genre?: string; page?: string }>;
};

const Movies = async ({ searchParams }: MoviesProps) => {
  const { search, genre, page } = await searchParams;
  const currentPage = parsePage(page);

  if (genre && getGenreId(genre) === undefined) {
    notFound();
  }

  handleInvalidPage(
    currentPage,
    BROWSE_MOVIES_MAX_RESULTS,
    BROWSE_MOVIES_PAGE_SIZE,
  );

  const { data, success } = await browseMovies(currentPage, search, genre);

  if (!success || !data) {
    return <ErrorMessage />;
  }

  const { movies, totalCount } = data;

  handleInvalidPage(currentPage, totalCount, BROWSE_MOVIES_PAGE_SIZE);

  return (
    <div className="flex flex-col gap-8">
      <div className="mb-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Typography.H1>Browse movies</Typography.H1>
          <Typography.Body muted>
            See what&apos;s popular, or search for something specific.
          </Typography.Body>
        </div>
        <SearchInput
          placeholder="Movie title"
          replaces={["genre"]}
          className="sm:w-72 sm:max-w-72 sm:shrink-0"
        />
      </div>
      <ActiveFilter
        value={search || genre}
        param={search ? "search" : "genre"}
        resource="movies"
      />
      {!!movies.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5">
          {movies.map((movie, index) => (
            <li
              key={movie.id}
              className="group relative overflow-hidden rounded-xl transition duration-200 ease-out hover:scale-102 hover:shadow-lg"
            >
              <MoviePoster
                size="fill"
                alt={movie.title}
                posterPath={movie.posterPath}
                href={`/movie/${movie.id}`}
                priority={index < 10}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-mist-950/85 via-mist-950/50 to-transparent p-3 pt-12 text-white opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
                <p className="line-clamp-2 text-sm leading-tight font-semibold">
                  {movie.title}
                </p>
                <p className="mt-0.5 text-xs text-white/70">
                  {formatYear(movie.releaseDate)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <NothingFound text="No movies found." />
      )}
      <Pagination
        totalCount={totalCount}
        currentPage={currentPage}
        pageSize={BROWSE_MOVIES_PAGE_SIZE}
        itemLabel="movies"
        showSummary={false}
      />
    </div>
  );
};

export default Movies;
