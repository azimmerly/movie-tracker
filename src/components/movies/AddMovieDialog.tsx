"use client";

import {
  FilmIcon,
  MagnifyingGlassIcon,
  PlusCircleIcon,
} from "@heroicons/react/16/solid";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { searchMoviesAction, searchMoviesForListAction } from "@/actions/movie";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { InputField } from "@/components/ui/InputField";
import { Typography } from "@/components/ui/Typography";
import type {
  Movie,
  MovieList,
  MovieSearchData,
  MovieSearchResponseData,
} from "@/types";
import { movieSearchSchema } from "@/utils/validation/movie";
import { SearchResultRow } from "./SearchResultRow";

type AddMovieDialogProps = {
  listId?: MovieList["id"];
};

export const AddMovieDialog = ({ listId }: AddMovieDialogProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [movies, setMovies] = useState<MovieSearchResponseData>();
  const [addedIds, setAddedIds] = useState<Set<Movie["id"]>>(new Set());

  const handleMovieAdded = (movieId: Movie["id"]) => {
    setAddedIds((prev) => new Set(prev).add(movieId));
  };

  const handleMovieAddFailed = (movieId: Movie["id"]) => {
    setAddedIds((prev) => {
      const next = new Set(prev);
      next.delete(movieId);
      return next;
    });
  };

  const { register, reset, handleSubmit, formState } = useForm<MovieSearchData>(
    {
      resolver: zodResolver(movieSearchSchema),
      mode: "onChange",
    },
  );

  const handleSearchMovie = async (formData: MovieSearchData) => {
    const res = listId
      ? await searchMoviesForListAction(formData, listId)
      : await searchMoviesAction(formData);
    if (res.success && res.data) {
      reset();
      setMovies(res.data.movies);
      setAddedIds(new Set(res.data.addedIds));
    } else {
      toast.error(res.message);
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsDialogOpen(true)}
        icon={PlusCircleIcon}
        className="w-full min-w-max sm:w-fit"
      >
        Add movie
      </Button>
      <Dialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onTransitionEnd={() => {
          reset();
          setMovies(undefined);
          setAddedIds(new Set());
        }}
        className="sm:max-w-xl"
        header={{ icon: FilmIcon, title: "Add a movie" }}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(handleSearchMovie)}
        >
          <InputField
            autoFocus
            id="list-title"
            type="text"
            label="Search for a movie"
            placeholder="Enter a movie title"
            {...register("title")}
            errorMessage={formState.errors?.title?.message}
          />
          <div className="mt-2 flex flex-col gap-3 sm:flex-row-reverse">
            <Button
              type="submit"
              variant="primary"
              className="w-full sm:w-fit"
              icon={MagnifyingGlassIcon}
              disabled={formState.isSubmitting || !formState.isValid}
              busy={formState.isSubmitting}
            >
              Search
            </Button>
            <Button
              variant="secondary"
              className="w-full sm:w-fit"
              onClick={() => setIsDialogOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
        {movies && (
          <div className="mt-4 max-h-102 scrollbar-none overflow-auto pb-4">
            <div className="my-1 flex flex-col gap-2 px-1">
              {!movies.length ? (
                <Typography.Small
                  muted
                  className="mt-6 text-center font-medium"
                >
                  No movies found for that title.
                </Typography.Small>
              ) : (
                <>
                  <ul className="divide-y divide-mist-200 dark:divide-mist-800">
                    {movies.map((movie) => (
                      <SearchResultRow
                        key={movie.id}
                        movie={movie}
                        listId={listId}
                        isAdded={addedIds.has(movie.id)}
                        onMovieAdded={handleMovieAdded}
                        onMovieAddFailed={handleMovieAddFailed}
                      />
                    ))}
                  </ul>
                  {movies.length > 3 && <div className="scroll-fade" />}
                </>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
};
