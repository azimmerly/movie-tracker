import { createFetch } from "@better-fetch/fetch";

import { CACHE_ONE_DAY, CACHE_ONE_WEEK, MOVIE_DB_API_URL } from "@/consts";
import { env } from "@/env";
import type { Movie } from "@/types";
import {
  movieBrowseResponseSchema,
  movieDetailsResponseSchema,
  movieSearchResponseSchema,
} from "@/utils/validation/movie";

const movieDbFetch = createFetch({
  retry: 2,
  timeout: 5000,
  throw: true,
  baseURL: MOVIE_DB_API_URL,
  method: "GET",
  headers: {
    accept: "application/json",
    authorization: `Bearer ${env.MOVIEDB_API_KEY}`,
  },
});

const normalizeQuery = (query: string) => query.trim().toLowerCase();

export const fetchMovieDbMovie = (id: Movie["id"]) =>
  movieDbFetch("/movie/:id", {
    params: { id: id.toString() },
    query: { append_to_response: "credits" },
    output: movieDetailsResponseSchema,
    next: { revalidate: CACHE_ONE_WEEK, tags: [`movie-${id}`] },
  });

export const browseMovieDbMovies = (
  page: number,
  query?: string,
  genreId?: number,
) => {
  if (query) {
    return movieDbFetch("/search/movie", {
      output: movieBrowseResponseSchema,
      next: { revalidate: CACHE_ONE_DAY },
      query: { query: normalizeQuery(query) },
    });
  }

  if (genreId) {
    return movieDbFetch("/discover/movie", {
      output: movieBrowseResponseSchema,
      next: { revalidate: CACHE_ONE_DAY },
      query: { page, with_genres: genreId, "vote_count.gte": 50 },
    });
  }

  return movieDbFetch("/movie/popular", {
    output: movieBrowseResponseSchema,
    next: { revalidate: CACHE_ONE_DAY },
    query: { page },
  });
};

export const searchMovieDbMovies = (title: string) =>
  movieDbFetch("/search/movie", {
    output: movieSearchResponseSchema,
    query: { query: normalizeQuery(title) },
    next: { revalidate: CACHE_ONE_DAY },
  });
