"use client";

import { ArrowRightStartOnRectangleIcon } from "@heroicons/react/16/solid";

import { Button } from "@/components/ui/Button";
import { useSignOut } from "@/utils/useSignOut";

type SignOutButtonProps = {
  className?: string;
};

export const SignOutButton = ({ className }: SignOutButtonProps) => {
  const signOut = useSignOut();

  return (
    <Button
      variant="secondary"
      className={className}
      icon={ArrowRightStartOnRectangleIcon}
      onClick={signOut}
    >
      Sign out
    </Button>
  );
};
