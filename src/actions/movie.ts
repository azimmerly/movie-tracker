"use server";

import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  exists,
  gt,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";
import { after } from "next/server";

import { getSession } from "@/actions/auth";
import { CACHE_ONE_DAY } from "@/consts";
import { db } from "@/lib/db";
import { listMovie, movie, movieList, userMovie } from "@/lib/db/schema";
import {
  browseMovieDbMovies,
  fetchMovieDbMovie,
  searchMovieDbMovies,
} from "@/lib/movieDb";
import type {
  AddMovieData,
  AddUserMovieData,
  DeleteMovieData,
  DeleteUserMovieData,
  Movie,
  MovieList,
  MovieSearchData,
  UpdateMovieData,
} from "@/types";
import { ascLower } from "@/utils/ascLower";
import { getGenreId } from "@/utils/getGenreId";
import { logError } from "@/utils/logError";
import {
  PENDING_STATUSES,
  addMovieSchema,
  addUserMovieSchema,
  deleteMovieSchema,
  deleteUserMovieSchema,
  movieSearchSchema,
  updateMovieSchema,
} from "@/utils/validation/movie";

const ensureMovie = async (id: Movie["id"]) => {
  const movieExists = await db.query.movie.findFirst({
    where: eq(movie.id, id),
    columns: { id: true },
  });

  if (movieExists) {
    return;
  }

  const fetchedMovieData = await fetchMovieDbMovie(id);
  await db.insert(movie).values(fetchedMovieData).onConflictDoNothing();
};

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

export const searchMovies = async (data: MovieSearchData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { title } = movieSearchSchema.parse(data);
    const movies = await searchMovieDbMovies(title);

    const addedRows = await db
      .select({ movieId: userMovie.movieId })
      .from(userMovie)
      .where(
        and(
          eq(userMovie.userId, session.user.id),
          inArray(
            userMovie.movieId,
            movies.map(({ id }) => id),
          ),
        ),
      );

    return {
      success: true,
      data: { movies, addedIds: addedRows.map(({ movieId }) => movieId) },
    };
  } catch (e) {
    logError("movie/searchMovies", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const searchMoviesForList = async (
  data: MovieSearchData,
  listId: MovieList["id"],
) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { title } = movieSearchSchema.parse(data);
    const validListId = addMovieSchema.shape.listId.parse(listId);

    const [ownedList, movies] = await Promise.all([
      db.query.movieList.findFirst({
        where: and(
          eq(movieList.id, validListId),
          eq(movieList.userId, session.user.id),
        ),
        columns: { id: true },
      }),
      searchMovieDbMovies(title),
    ]);

    if (!ownedList) {
      return { success: false, message: "List not found" };
    }

    const addedRows = await db
      .select({ movieId: listMovie.movieId })
      .from(listMovie)
      .where(
        and(
          eq(listMovie.listId, validListId),
          inArray(
            listMovie.movieId,
            movies.map(({ id }) => id),
          ),
        ),
      );

    return {
      success: true,
      data: { movies, addedIds: addedRows.map(({ movieId }) => movieId) },
    };
  } catch (e) {
    logError("movie/searchMoviesForList", e);
    return { success: false, message: "Something went wrong" };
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

export const addUserMovie = async (data: AddUserMovieData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { movieId } = addUserMovieSchema.parse(data);

    await ensureMovie(movieId);

    await db
      .insert(userMovie)
      .values({ userId: session.user.id, movieId })
      .onConflictDoNothing();

    return { success: true };
  } catch (e) {
    logError("movie/addUserMovie", e);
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

export const addMovie = async (data: AddMovieData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { listId, movieId } = addMovieSchema.parse(data);

    const ownedList = await db.query.movieList.findFirst({
      where: and(
        eq(movieList.id, listId),
        eq(movieList.userId, session.user.id),
      ),
      columns: { id: true },
    });
    if (!ownedList) {
      return { success: false, message: "List not found" };
    }

    await ensureMovie(movieId);

    const newListMovie = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(listMovie)
        .values({ listId, movieId })
        .onConflictDoNothing()
        .returning({ id: listMovie.id });

      if (!inserted) {
        throw new Error("Duplicate movie");
      }

      await tx
        .insert(userMovie)
        .values({ userId: session.user.id, movieId })
        .onConflictDoNothing();

      return inserted;
    });

    return { success: true, data: newListMovie };
  } catch (e) {
    logError("movie/addMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const deleteMovie = async (data: DeleteMovieData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { listId, movieId } = deleteMovieSchema.parse(data);

    const [deletedListMovie] = await db
      .delete(listMovie)
      .where(
        and(
          eq(listMovie.listId, listId),
          eq(listMovie.movieId, movieId),
          exists(
            db
              .select({ id: movieList.id })
              .from(movieList)
              .where(
                and(
                  eq(movieList.id, listId),
                  eq(movieList.userId, session.user.id),
                ),
              ),
          ),
        ),
      )
      .returning({ id: listMovie.id });

    if (!deletedListMovie) {
      throw new Error("List movie not found or unauthorized");
    }

    return { success: true, data: deletedListMovie };
  } catch (e) {
    logError("movie/deleteMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const deleteUserMovie = async (data: DeleteUserMovieData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { movieId } = deleteUserMovieSchema.parse(data);

    await db.transaction(async (tx) => {
      const [, [deleted]] = await Promise.all([
        tx.delete(listMovie).where(
          and(
            eq(listMovie.movieId, movieId),
            exists(
              tx
                .select({ id: movieList.id })
                .from(movieList)
                .where(
                  and(
                    eq(movieList.id, listMovie.listId),
                    eq(movieList.userId, session.user.id),
                  ),
                ),
            ),
          ),
        ),
        tx
          .delete(userMovie)
          .where(
            and(
              eq(userMovie.userId, session.user.id),
              eq(userMovie.movieId, movieId),
            ),
          )
          .returning({ id: userMovie.id }),
      ]);

      if (!deleted) {
        throw new Error("User movie not found or unauthorized");
      }
    });

    return { success: true };
  } catch (e) {
    logError("movie/deleteUserMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const updateMovie = async (data: UpdateMovieData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { movieId, favorite, rating } = updateMovieSchema.parse(data);

    const [updatedUserMovie] = await db
      .insert(userMovie)
      .values({ userId: session.user.id, movieId, favorite, rating })
      .onConflictDoUpdate({
        target: [userMovie.userId, userMovie.movieId],
        set: { favorite, rating },
      })
      .returning({ id: userMovie.id, movieId: userMovie.movieId });

    if (!updatedUserMovie) {
      throw new Error("Failed to update movie");
    }

    return { success: true, data: updatedUserMovie };
  } catch (e) {
    logError("movie/updateMovie", e);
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
