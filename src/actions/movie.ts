"use server";

import { and, eq, exists, inArray } from "drizzle-orm";
import { refresh } from "next/cache";

import { getSession } from "@/data/auth";
import { db } from "@/lib/db";
import { listMovie, movie, movieList, userMovie } from "@/lib/db/schema";
import { fetchMovieDbMovie, searchMovieDbMovies } from "@/lib/movieDb";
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
import { logError } from "@/utils/logError";
import {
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

export const searchMoviesAction = async (data: MovieSearchData) => {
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

export const searchMoviesForListAction = async (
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

export const addUserMovieAction = async (data: AddUserMovieData) => {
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

    refresh();
    return { success: true };
  } catch (e) {
    logError("movie/addUserMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const addMovieAction = async (data: AddMovieData) => {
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

    refresh();
    return { success: true, data: newListMovie };
  } catch (e) {
    logError("movie/addMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const deleteMovieAction = async (data: DeleteMovieData) => {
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

    refresh();
    return { success: true, data: deletedListMovie };
  } catch (e) {
    logError("movie/deleteMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const deleteUserMovieAction = async (data: DeleteUserMovieData) => {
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

    refresh();
    return { success: true };
  } catch (e) {
    logError("movie/deleteUserMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const updateMovieAction = async (data: UpdateMovieData) => {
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

    refresh();
    return { success: true, data: updatedUserMovie };
  } catch (e) {
    logError("movie/updateMovie", e);
    return { success: false, message: "Something went wrong" };
  }
};
