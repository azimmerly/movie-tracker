"use client";

import { CheckCircleIcon, PlusCircleIcon } from "@heroicons/react/16/solid";
import { startTransition, useOptimistic } from "react";
import { toast } from "sonner";

import { addUserMovieAction } from "@/actions/movie";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { AddToListDialog } from "./AddToListDialog";

type MovieUserActionsProps = {
  inLibrary: boolean;
} & React.ComponentProps<typeof AddToListDialog>;

export const MovieUserActions = ({
  movie,
  inLibrary,
  lists,
}: MovieUserActionsProps) => {
  const [optimisticInLibrary, setOptimisticInLibrary] =
    useOptimistic(inLibrary);

  const handleAddUserMovie = () => {
    startTransition(async () => {
      setOptimisticInLibrary(true);
      try {
        const res = await addUserMovieAction({ movieId: movie.id });
        if (res.success) {
          toast.success("Added to your movies");
        } else {
          toast.error(res.message);
        }
      } catch {
        toast.error("Something went wrong");
      }
    });
  };

  return (
    <div className="flex w-full flex-col gap-2.5">
      {optimisticInLibrary ? (
        <Chip
          variant="success"
          icon={CheckCircleIcon}
          className="pointer-events-none w-full justify-center py-2 text-sm"
          text="In my movies"
        />
      ) : (
        <Button
          className="w-full"
          icon={PlusCircleIcon}
          onClick={handleAddUserMovie}
        >
          Add to my movies
        </Button>
      )}
      <AddToListDialog movie={movie} lists={lists} />
    </div>
  );
};
