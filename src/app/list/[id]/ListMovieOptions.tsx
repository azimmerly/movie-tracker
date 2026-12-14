"use client";

import { InformationCircleIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteMovieAction } from "@/actions/movie";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import type { Movie, MovieList } from "@/types";

type ListMovieOptionsProps = {
  owner: boolean;
  movieId: Movie["id"];
  listId: MovieList["id"];
};

export const ListMovieOptions = ({
  owner,
  movieId,
  listId,
}: ListMovieOptionsProps) => {
  const router = useRouter();

  const menuOptions = [
    {
      label: "Movie details",
      icon: InformationCircleIcon,
      onClick: () => router.push(`/movie/${movieId}`),
    },
    {
      hidden: !owner,
      label: "Remove movie",
      icon: TrashIcon,
      onClick: async () => {
        const res = await deleteMovieAction({ movieId, listId });
        if (res.success) {
          toast.success("Movie removed");
          router.refresh();
        } else {
          toast.error(res.message);
        }
      },
    },
  ] as const;

  return <DropdownMenu options={menuOptions} />;
};
