import "server-only";

import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  gt,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";
import { after } from "next/server";

import { CACHE_ONE_DAY } from "@/consts";
import { getSession } from "@/data/auth";
import { db } from "@/lib/db";
import { listMovie, movie, movieList, userMovie } from "@/lib/db/schema";
import { browseMovieDbMovies, fetchMovieDbMovie } from "@/lib/movieDb";
import type { Movie } from "@/types";
import { ascLower } from "@/utils/ascLower";
import { getGenreId } from "@/utils/getGenreId";
import { logError } from "@/utils/logError";
import { PENDING_STATUSES } from "@/utils/validation/movie";

const getUserMoviesOrderBy = (sort?: string) => {
  switch (sort) {
    case "added":
      return [desc(userMovie.createdAt)];
    case "title":
      return [ascLower(movie.title)];
    case "rating":
      return [desc(userMovie.rating), ascLower(movie.title)];
    case "released":
      return [desc(movie.releaseDate), ascLower(movie.title)];
    default:
      return [desc(userMovie.createdAt)];
  }
};

const refreshMovie = async (id: Movie["id"]) => {
  try {
    const fetchedMovieData = await fetchMovieDbMovie(id);
    await db.update(movie).set(fetchedMovieData).where(eq(movie.id, id));
  } catch (e) {
    logError("movie/refreshMovie", e);
  }
};

export const browseMovies = async (
  page: number,
  search?: string,
  genre?: string,
) => {
  try {
    const query = search?.trim();
    const genreId = getGenreId(genre);
    const data = await browseMovieDbMovies(page, query, genreId);

    return {
      success: true,
      data: query ? { ...data, totalCount: data.movies.length } : data,
    };
  } catch (e) {
    logError("movie/browseMovies", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const getMovieUserState = async (id: Movie["id"]) => {
  const session = await getSession();
  if (!session) {
    return { success: true, data: undefined };
  }

  try {
    const [savedUserMovie, lists] = await Promise.all([
      db.query.userMovie.findFirst({
        where: and(
          eq(userMovie.userId, session.user.id),
          eq(userMovie.movieId, id),
        ),
        columns: { id: true },
      }),
      db
        .select({
          id: movieList.id,
          title: movieList.title,
          added: sql<boolean>`${listMovie.id} is not null`,
        })
        .from(movieList)
        .leftJoin(
          listMovie,
          and(eq(listMovie.listId, movieList.id), eq(listMovie.movieId, id)),
        )
        .where(eq(movieList.userId, session.user.id))
        .orderBy(ascLower(movieList.title)),
    ]);

    return { success: true, data: { inLibrary: !!savedUserMovie, lists } };
  } catch (e) {
    logError("movie/getMovieUserState", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const getMovie = async (id: Movie["id"]) => {
  try {
    const movieData = await db.query.movie.findFirst({
      where: eq(movie.id, id),
    });

    if (!movieData) {
      return { success: true, data: await fetchMovieDbMovie(id) };
    }

    if (PENDING_STATUSES.has(movieData.status)) {
      const today = new Date().toISOString().split("T")[0];
      const isStale =
        Date.now() - movieData.updatedAt.getTime() > CACHE_ONE_DAY * 1000;

      if (movieData.releaseDate <= today && isStale) {
        after(() => refreshMovie(id));
      }
    }

    return { success: true, data: movieData };
  } catch (e) {
    logError("movie/getMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const getMovieAvgRating = async (id: Movie["id"]) => {
  try {
    const result = await db
      .select({ avg: avg(userMovie.rating), count: count() })
      .from(userMovie)
      .where(and(eq(userMovie.movieId, id), gt(userMovie.rating, 0)))
      .then(([row]) => row);
    return result?.avg
      ? { avg: parseFloat(result.avg) / 2, count: result.count }
      : null;
  } catch (e) {
    logError("movie/getMovieAvgRating", e);
    return null;
  }
};

export const getUserMovies = async (
  userId: string,
  pageSize: number,
  offset: number,
  search?: string,
  sort?: string,
) => {
  try {
    const session = await getSession();
    const includePrivate = session?.user.id === userId;

    const searchFilter = search
      ? or(
          ilike(movie.title, `%${search}%`),
          sql`${movie.genres}::text ilike ${"%" + search + "%"}`,
        )
      : undefined;

    const [movies, [{ totalCount }]] = await Promise.all([
      db
        .select({
          rating: userMovie.rating,
          favorite: userMovie.favorite,
          movie,
        })
        .from(userMovie)
        .innerJoin(movie, eq(movie.id, userMovie.movieId))
        .where(and(eq(userMovie.userId, userId), searchFilter))
        .orderBy(...getUserMoviesOrderBy(sort), asc(movie.id))
        .limit(pageSize)
        .offset(offset),
      db
        .select({ totalCount: count() })
        .from(userMovie)
        .innerJoin(movie, eq(movie.id, userMovie.movieId))
        .where(and(eq(userMovie.userId, userId), searchFilter)),
    ]);

    const movieIds = movies.map(({ movie }) => movie.id);
    const memberships = await db
      .select({
        movieId: listMovie.movieId,
        list: { id: movieList.id, title: movieList.title },
      })
      .from(listMovie)
      .innerJoin(
        movieList,
        and(
          eq(movieList.id, listMovie.listId),
          eq(movieList.userId, userId),
          includePrivate ? undefined : eq(movieList.private, false),
        ),
      )
      .where(inArray(listMovie.movieId, movieIds))
      .orderBy(asc(movieList.title));

    const listsByMovieId = Map.groupBy(memberships, ({ movieId }) => movieId);

    const moviesWithLists = movies.map((m) => {
      const movieMemberships = listsByMovieId.get(m.movie.id) ?? [];
      return { ...m, lists: movieMemberships.map(({ list }) => list) };
    });

    return { success: true, data: { movies: moviesWithLists, totalCount } };
  } catch (e) {
    logError("movie/getUserMovies", e);
    return { success: false, message: "Something went wrong" };
  }
};
