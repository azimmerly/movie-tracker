"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";

import { getSession } from "@/data/auth";
import { db } from "@/lib/db";
import { movieList } from "@/lib/db/schema";
import type {
  AddListData,
  MovieList,
  UpdateListData,
  UpdateListVisibilityData,
} from "@/types";
import { logError } from "@/utils/logError";
import {
  addListSchema,
  updateListSchema,
  updateListVisibilitySchema,
} from "@/utils/validation/list";

export const addMovieListAction = async (data: AddListData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const validated = addListSchema.parse(data);
    const [newList] = await db
      .insert(movieList)
      .values({ ...validated, userId: session.user.id })
      .returning({ id: movieList.id });

    refresh();
    return { success: true, data: newList };
  } catch (e) {
    logError("list/addMovieList", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const updateMovieListAction = async (data: UpdateListData) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { id, ...rest } = updateListSchema.parse(data);
    const [updatedList] = await db
      .update(movieList)
      .set(rest)
      .where(and(eq(movieList.id, id), eq(movieList.userId, session.user.id)))
      .returning({ id: movieList.id });

    if (!updatedList) {
      throw new Error("Movie list not found or unauthorized");
    }

    refresh();
    return { success: true, data: updatedList };
  } catch (e) {
    logError("list/updateMovieList", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const updateMovieListVisibilityAction = async (
  data: UpdateListVisibilityData,
) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const { id, private: isPrivate } = updateListVisibilitySchema.parse(data);
    const [updatedList] = await db
      .update(movieList)
      .set({ private: isPrivate })
      .where(and(eq(movieList.id, id), eq(movieList.userId, session.user.id)))
      .returning({ id: movieList.id });

    if (!updatedList) {
      throw new Error("Movie list not found or unauthorized");
    }

    refresh();
    return { success: true, data: updatedList };
  } catch (e) {
    logError("list/updateMovieListVisibility", e);
    return { success: false, message: "Something went wrong" };
  }
};

export const deleteMovieListAction = async (id: MovieList["id"]) => {
  const session = await getSession();
  if (!session) {
    return { success: false, message: "Not authenticated" };
  }

  try {
    const [deletedList] = await db
      .delete(movieList)
      .where(and(eq(movieList.id, id), eq(movieList.userId, session.user.id)))
      .returning({ id: movieList.id });

    if (!deletedList) {
      throw new Error("Movie list not found or unauthorized");
    }

    return { success: true, data: deletedList };
  } catch (e) {
    logError("list/deleteMovieList", e);
    return { success: false, message: "Something went wrong" };
  }
};
