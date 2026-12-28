"use client";

import {
  Popover as HeadlessPopover,
  PopoverButton,
  PopoverPanel,
  useClose,
} from "@headlessui/react";
import { useEffect } from "react";
import { twMerge } from "tailwind-merge";

const AUTO_CLOSE_MS = 2000;

const AutoClose = () => {
  const close = useClose();

  useEffect(() => {
    const timeout = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(timeout);
  }, [close]);

  return null;
};

type PopoverProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
};

export const Popover = ({ label, children, className }: PopoverProps) => (
  <HeadlessPopover className={twMerge("w-fit", className)}>
    <PopoverButton className="relative flex cursor-default items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
      {children}
    </PopoverButton>
    <PopoverPanel
      transition
      anchor={{ to: "bottom", gap: 6, padding: 8 }}
      className="z-10 rounded-full bg-mist-950 px-2.75 py-1 text-xs font-medium text-white shadow-sm transition-opacity data-closed:opacity-0 dark:bg-mist-100 dark:text-mist-950"
    >
      {label}
      <AutoClose />
    </PopoverPanel>
  </HeadlessPopover>
);
