"use client";

import { TrashIcon } from "@heroicons/react/16/solid";
import { useState } from "react";
import { twMerge } from "tailwind-merge";

import { Button } from "@/components/ui/Button";
import { DeleteAccountDialog } from "./DeleteAccountDialog";

type DeleteAccountButtonProps = {
  className?: string;
};

export const DeleteAccountButton = ({
  className,
}: DeleteAccountButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="secondary"
        className={twMerge("text-red-600 dark:text-red-500", className)}
        icon={TrashIcon}
        onClick={() => setOpen(true)}
      >
        Delete account
      </Button>
      <DeleteAccountDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
};
