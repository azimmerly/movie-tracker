import { z } from "zod";

import {
  BROWSE_MOVIES_MAX_RESULTS,
  BROWSE_MOVIES_PAGE_SIZE,
  MAX_STARS,
} from "@/consts";

const listIdSchema = z.uuid();
export const movieIdSchema = z.int().positive();

export const addMovieSchema = z.object({
  listId: listIdSchema,
  movieId: movieIdSchema,
});

export const deleteMovieSchema = z.object({
  listId: listIdSchema,
  movieId: movieIdSchema,
});

export const addUserMovieSchema = z.object({
  movieId: movieIdSchema,
});

export const deleteUserMovieSchema = z.object({
  movieId: movieIdSchema,
});

export const updateMovieSchema = z.object({
  movieId: movieIdSchema,
  rating: z
    .int()
    .min(0)
    .max(MAX_STARS * 2),
  favorite: z.boolean(),
});

export const movieSearchSchema = z.object({
  title: z.string().trim().min(1, { error: "Required" }),
});

const movieResultsSchema = z
  .array(
    z.object({
      id: z.int().positive(),
      title: z.string(),
      release_date: z.string().optional(),
      poster_path: z.string().nullable(),
      genre_ids: z.array(z.number()).optional(),
    }),
  )
  .transform((results) => {
    const filteredMovies = results.filter(
      (movie) =>
        movie.release_date && movie.poster_path && !!movie.genre_ids?.length,
    );
    return filteredMovies.slice(0, BROWSE_MOVIES_PAGE_SIZE).map((movie) => ({
      id: movie.id,
      title: movie.title,
      releaseDate: movie.release_date!,
      posterPath: movie.poster_path!,
    }));
  });

export const movieSearchResponseSchema = z
  .object({ results: movieResultsSchema })
  .transform(({ results }) => results);

export const movieBrowseResponseSchema = z
  .object({ results: movieResultsSchema, total_results: z.int() })
  .transform(({ results, total_results }) => ({
    movies: results,
    totalCount: Math.min(total_results, BROWSE_MOVIES_MAX_RESULTS),
  }));

const MOVIE_STATUSES = [
  "Rumored",
  "Planned",
  "In Production",
  "Post Production",
  "Released",
  "Canceled",
] as const;

export const PENDING_STATUSES = new Set<string>([
  "Rumored",
  "Planned",
  "In Production",
  "Post Production",
] as const satisfies ReadonlyArray<(typeof MOVIE_STATUSES)[number]>);

export const movieDetailsResponseSchema = z
  .object({
    id: z.int().positive(),
    title: z.string(),
    status: z.enum(MOVIE_STATUSES),
    imdb_id: z.string().nullable(),
    overview: z.string().nullable(),
    tagline: z.string().nullable(),
    runtime: z.number().nullable(),
    poster_path: z.string(),
    release_date: z.string(),
    original_language: z.string(),
    genres: z.array(z.object({ name: z.string() })),
    credits: z.object({
      crew: z.array(z.object({ job: z.string(), name: z.string() })),
      cast: z.array(z.object({ name: z.string(), order: z.number() })),
    }),
  })
  .transform((data) => ({
    id: data.id,
    title: data.title,
    imdbId: data.imdb_id ?? null,
    overview: data.overview ?? null,
    tagline: data.tagline ?? null,
    runtime: data.runtime ?? null,
    posterPath: data.poster_path,
    status: data.status,
    releaseDate: data.release_date,
    language: data.original_language,
    genres: data.genres.slice(0, 5).map(({ name }) => name),
    directors: data.credits.crew
      .filter(({ job }) => job === "Director")
      .slice(0, 10)
      .map(({ name }) => name),
    cast: data.credits.cast
      .sort((a, b) => a.order - b.order)
      .slice(0, 10)
      .map(({ name }) => name),
  }));
