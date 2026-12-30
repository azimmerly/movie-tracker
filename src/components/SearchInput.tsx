"use client";

import { Button, Field, Input, Label } from "@headlessui/react";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/16/solid";
import { useSearchParams } from "next/navigation";
import { type ChangeEvent, useState, useTransition } from "react";
import { twMerge } from "tailwind-merge";

import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Typography } from "@/components/ui/Typography";
import { useDebouncedCallback } from "@/utils/useDebouncedCallback";
import { useQueryString } from "@/utils/useQueryString";

type SearchInputProps = {
  placeholder: string;
  className?: string;
  replaces?: string[];
};

export const SearchInput = ({
  placeholder,
  className,
  replaces = [],
}: SearchInputProps) => {
  const searchParams = useSearchParams();
  const { setQueryParams } = useQueryString();
  const searchParam = searchParams.get("search") ?? "";
  const [search, setSearch] = useState(searchParam);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam);
  const [isPending, startTransition] = useTransition();

  if (prevSearchParam !== searchParam) {
    setPrevSearchParam(searchParam);
    setSearch(searchParam);
  }

  const [debouncedUpdateQueryString, cancelUpdate] = useDebouncedCallback(
    (value: string) => {
      if (value === searchParam && !isPending) {
        return;
      }

      const replaced = value ? replaces : [];
      startTransition(() => {
        setQueryParams({
          search: value,
          page: null,
          ...Object.fromEntries(replaced.map((param) => [param, null])),
        });
      });
    },
    800,
  );

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    debouncedUpdateQueryString(value);
  };

  const clearSearch = () => {
    cancelUpdate();
    setSearch("");
    startTransition(() => {
      setQueryParams({ search: null, page: null });
    });
  };

  return (
    <Field
      className={twMerge("flex w-full flex-col gap-1 sm:max-w-56", className)}
    >
      <Label className="sr-only sm:not-sr-only">
        <Typography.Tiny muted>Search</Typography.Tiny>
      </Label>
      <div className="relative grid grid-cols-1">
        <Input
          maxLength={100}
          value={search}
          onChange={handleSearch}
          autoComplete="off"
          placeholder={placeholder}
          className="col-start-1 row-start-1 rounded-md border-none bg-white px-7.5 py-2 text-sm text-mist-900 shadow-xs ring-1 ring-mist-300 outline-none ring-inset placeholder:text-mist-400 focus:ring-2 focus:ring-blue-600 focus:ring-inset dark:bg-mist-900 dark:text-white dark:ring-mist-800"
        />
        {isPending ? (
          <LoadingSpinner className="pointer-events-none col-start-1 row-start-1 ml-2.5 size-3.5 self-center text-mist-400" />
        ) : (
          <MagnifyingGlassIcon
            aria-hidden="true"
            className="pointer-events-none col-start-1 row-start-1 ml-2 size-4 self-center text-mist-400"
          />
        )}
        {!!search.length && (
          <Button
            onClick={clearSearch}
            aria-label="Clear search"
            className="absolute top-1/2 right-0 mr-1 -translate-y-1/2 cursor-pointer rounded-md p-1 text-mist-400 transition hover:text-mist-500 dark:text-mist-400 dark:hover:text-mist-300"
          >
            <XMarkIcon className="size-4" />
          </Button>
        )}
      </div>
    </Field>
  );
};
