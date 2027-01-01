import "server-only";

import type { User } from "better-auth";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  lte,
  or,
  sql,
} from "drizzle-orm";

import { LIST_CARD_POSTERS } from "@/consts";
import { getSession } from "@/data/auth";
import { db } from "@/lib/db";
import { listMovie, movie, movieList, user, userMovie } from "@/lib/db/schema";
import type { MovieList } from "@/types";
import { ascLower } from "@/utils/ascLower";
import { logError } from "@/utils/logError";

const getMovieListOrderBy = (sort?: string) => {
  switch (sort) {
    case "created":
      return [desc(movieList.createdAt)];
    case "title":
      return [ascLower(movieList.title)];
    case "count":
      return [desc(sql`movie_count`), ascLower(movieList.title)];
    default:
      return [desc(movieList.createdAt)];
  }
};

const getMovieOrderBy = (sort?: string) => {
  switch (sort) {
    case "added":
      return [desc(listMovie.createdAt)];
    case "title":
      return [ascLower(movie.title)];
    case "rating":
      return [desc(userMovie.rating), ascLower(movie.title)];
    case "released":
      return [desc(movie.releaseDate), ascLower(movie.title)];
    default:
      return [desc(listMovie.createdAt)];
  }
};

const withPosterPaths = async <T extends { id: MovieList["id"] }>(
  lists: T[],
) => {
  if (!lists.length) {
    return lists.map((list) => ({ ...list, posterPaths: [] as string[] }));
  }

  const ranked = db
    .select({
      listId: listMovie.listId,
      posterPath: movie.posterPath,
      rank: sql<number>`row_number() over (partition by ${listMovie.listId} order by ${listMovie.createdAt} desc)`.as(
        "rank",
      ),
    })
    .from(listMovie)
    .innerJoin(movie, eq(movie.id, listMovie.movieId))
    .where(
      inArray(
        listMovie.listId,
        lists.map(({ id }) => id),
      ),
    )
    .as("ranked");

  const rows = await db
    .select({ listId: ranked.listId, posterPath: ranked.posterPath })
    .from(ranked)
    .where(lte(ranked.rank, LIST_CARD_POSTERS))
    .orderBy(ranked.rank);

  const rowsByList = Map.groupBy(rows, ({ listId }) => listId);

  return lists.map((list) => ({
    ...list,
    posterPaths:
      rowsByList.get(list.id)?.map(({ posterPath }) => posterPath) ?? [],
  }));
};

export const getAllMovieLists = async (
  pageSize: number,
  offset: number,
  search?: string,
  sort?: string,
) => {
  try {
    const hasMovies = exists(
      db
        .select({ id: listMovie.id })
        .from(listMovie)
        .where(eq(listMovie.listId, movieList.id)),
    );

    const whereClause = and(
      eq(movieList.private, false),
      hasMovies,
      search ? ilike(movieList.title, `%${search}%`) : undefined,
    );

    const [allMovieLists, [{ totalCount }]] = await Promise.all([
      db
        .select({
          id: movieList.id,
          title: movieList.title,
          description: movieList.description,
          createdAt: movieList.createdAt,
          private: movieList.private,
          movieCount: count(listMovie.id).as("movie_count"),
          user: { name: user.name, image: user.image },
        })
        .from(movieList)
        .leftJoin(listMovie, eq(movieList.id, listMovie.listId))
        .innerJoin(user, eq(movieList.userId, user.id))
        .where(whereClause)
        .groupBy(movieList.id, user.id)
        .orderBy(...getMovieListOrderBy(sort), asc(movieList.id))
        .limit(pageSize)
        .offset(offset),
      db.select({ totalCount: count() }).from(movieList).where(whereClause),
    ]);

    return {
      success: true,
      data: { lists: await withPosterPaths(allMovieLists), totalCount },
    };
  } catch (e) {
    logError("list/getAllMovieLists", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const getUserMovieLists = async (
  userId: User["id"],
  pageSize: number,
  offset: number,
  search?: string,
  sort?: string,
) => {
  try {
    const session = await getSession();
    const includePrivate = session?.user.id === userId;

    const whereClause = and(
      eq(movieList.userId, userId),
      includePrivate ? undefined : eq(movieList.private, false),
      search ? ilike(movieList.title, `%${search}%`) : undefined,
    );

    const [userMovieLists, [{ totalCount }]] = await Promise.all([
      db
        .select({
          id: movieList.id,
          title: movieList.title,
          description: movieList.description,
          createdAt: movieList.createdAt,
          private: movieList.private,
          movieCount: count(listMovie.id).as("movie_count"),
          user: { name: user.name, image: user.image },
        })
        .from(movieList)
        .where(whereClause)
        .leftJoin(listMovie, eq(movieList.id, listMovie.listId))
        .innerJoin(user, eq(movieList.userId, user.id))
        .groupBy(movieList.id, user.id)
        .orderBy(...getMovieListOrderBy(sort), asc(movieList.id))
        .limit(pageSize)
        .offset(offset),
      db.select({ totalCount: count() }).from(movieList).where(whereClause),
    ]);

    return {
      success: true,
      data: { lists: await withPosterPaths(userMovieLists), totalCount },
    };
  } catch (e) {
    logError("list/getUserMovieLists", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const getMovieListById = async (
  id: MovieList["id"],
  pageSize: number,
  offset: number,
  search?: string,
  sort?: string,
) => {
  try {
    const list = await db.query.movieList.findFirst({
      where: eq(movieList.id, id),
      columns: {
        id: true,
        title: true,
        description: true,
        createdAt: true,
        private: true,
      },
      with: {
        user: {
          columns: { id: true, name: true, image: true },
        },
      },
    });

    if (!list) {
      return { success: true, data: undefined };
    }

    if (list.private) {
      const session = await getSession();
      if (session?.user.id !== list.user.id) {
        return { success: true, data: undefined };
      }
    }

    const searchFilter = search
      ? or(
          ilike(movie.title, `%${search}%`),
          sql`${movie.genres}::text ilike ${"%" + search + "%"}`,
        )
      : undefined;

    const listFilter = and(eq(listMovie.listId, id), searchFilter);

    const [movies, [{ totalCount }]] = await Promise.all([
      db
        .select({
          rating: sql<number>`coalesce(${userMovie.rating}, 0)`.as("rating"),
          favorite: sql<boolean>`coalesce(${userMovie.favorite}, false)`.as(
            "favorite",
          ),
          movie: movie,
        })
        .from(listMovie)
        .innerJoin(movie, eq(movie.id, listMovie.movieId))
        .leftJoin(
          userMovie,
          and(
            eq(userMovie.movieId, movie.id),
            eq(userMovie.userId, list.user.id),
          ),
        )
        .where(listFilter)
        .orderBy(...getMovieOrderBy(sort), asc(movie.id))
        .limit(pageSize)
        .offset(offset),
      db
        .select({ totalCount: count() })
        .from(listMovie)
        .innerJoin(movie, eq(movie.id, listMovie.movieId))
        .where(listFilter),
    ]);

    return { success: true, data: { ...list, movies, totalCount } };
  } catch (e) {
    logError("list/getMovieListById", e);
    return { success: false, message: "Something went wrong" };
  }
};
