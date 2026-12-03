import type { InferSelectModel } from "drizzle-orm";
import { z } from "zod";

import { listMovie, movie, movieList, userMovie } from "@/lib/db/schema";
import {
  addListSchema,
  updateListSchema,
  updateListVisibilitySchema,
} from "@/utils/validation/list";
import {
  addMovieSchema,
  addUserMovieSchema,
  deleteMovieSchema,
  deleteUserMovieSchema,
  movieSearchResponseSchema,
  movieSearchSchema,
  updateMovieSchema,
} from "@/utils/validation/movie";
import {
  signInSchema,
  signUpSchema,
  updateUserSchema,
} from "@/utils/validation/user";

// validation schema types
export type SignInData = z.infer<typeof signInSchema>;
export type SignUpData = z.infer<typeof signUpSchema>;
export type UpdateUserData = z.infer<typeof updateUserSchema>;
export type AddListData = z.input<typeof addListSchema>;
export type UpdateListData = z.input<typeof updateListSchema>;
export type UpdateListVisibilityData = z.input<
  typeof updateListVisibilitySchema
>;
export type MovieSearchData = z.infer<typeof movieSearchSchema>;
export type MovieSearchResponseData = z.infer<typeof movieSearchResponseSchema>;
export type AddMovieData = z.infer<typeof addMovieSchema>;
export type UpdateMovieData = z.infer<typeof updateMovieSchema>;
export type DeleteMovieData = z.infer<typeof deleteMovieSchema>;
export type AddUserMovieData = z.infer<typeof addUserMovieSchema>;
export type DeleteUserMovieData = z.infer<typeof deleteUserMovieSchema>;

// db schema types
export type Movie = InferSelectModel<typeof movie>;
export type UserMovie = InferSelectModel<typeof userMovie>;
export type ListMovie = InferSelectModel<typeof listMovie>;
export type MovieList = InferSelectModel<typeof movieList>;
