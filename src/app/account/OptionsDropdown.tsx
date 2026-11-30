"use client";

import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { useState } from "react";

import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { UpdateAccountDialog } from "./UpdateAccountDialog";

type OptionsDropdownProps = {
  username: string;
};

export const OptionsDropdown = ({ username }: OptionsDropdownProps) => {
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);

  const menuOptions = [
    {
      label: "Edit profile",
      icon: PencilSquareIcon,
      onClick: () => setIsUpdateDialogOpen(true),
    },
  ] as const;

  return (
    <>
      <DropdownMenu options={menuOptions} />
      <UpdateAccountDialog
        username={username}
        open={isUpdateDialogOpen}
        onClose={() => setIsUpdateDialogOpen(false)}
      />
    </>
  );
};
