"use client";

import {
  Dialog,
  DialogPanel,
  Button as HeadlessButton,
} from "@headlessui/react";
import {
  FilmIcon,
  HomeIcon,
  ListBulletIcon,
  UserCircleIcon,
  UserPlusIcon,
} from "@heroicons/react/16/solid";
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  Cog6ToothIcon,
  HomeIcon as HomeOutlineIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { User } from "better-auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { twMerge } from "tailwind-merge";

import { NavLogo } from "@/components/layout/NavLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { Typography } from "@/components/ui/Typography";
import { useSignOut } from "@/utils/useSignOut";

type NavClientProps = {
  user?: User;
};

const navLinks = [
  {
    href: "/lists",
    label: "Lists",
    icon: ListBulletIcon,
    isActive: (path: string) => path === "/lists",
    divided: false,
  },
  {
    href: "/movies",
    label: "Movies",
    icon: FilmIcon,
    isActive: (path: string) => path === "/movies",
    divided: false,
  },
  {
    href: "/dashboard/lists",
    label: "Dashboard",
    icon: HomeIcon,
    isActive: (path: string) => path.startsWith("/dashboard"),
    divided: true,
  },
] as const;

export const NavClient = ({ user }: NavClientProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const signOut = useSignOut();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountOptions = [
    {
      label: "Account",
      icon: Cog6ToothIcon,
      onClick: () => router.push("/account"),
    },
    {
      label: "Sign out",
      icon: ArrowRightStartOnRectangleIcon,
      onClick: signOut,
    },
  ] as const;

  const desktopOptions = [
    {
      label: "Dashboard",
      icon: HomeOutlineIcon,
      onClick: () => router.push("/dashboard/lists"),
    },
    ...accountOptions,
  ] as const;

  return (
    <>
      <nav className="mx-auto flex h-17 max-w-7xl items-center justify-between p-3.5 sm:px-6">
        <div className="flex items-center gap-12">
          <NavLogo />
          <div className="hidden gap-1.5 lg:flex">
            {navLinks.map(({ label, href, icon: Icon, isActive, divided }) => {
              const active = isActive(pathname);
              return (
                <Fragment key={href}>
                  {divided && (
                    <span
                      aria-hidden="true"
                      className="mx-1.5 my-2.5 w-px bg-mist-300 dark:bg-mist-700"
                    />
                  )}
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={twMerge(
                      "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold hover:bg-mist-200/60 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden dark:hover:bg-mist-800/70",
                      active &&
                        "pointer-events-none bg-mist-200/60 dark:bg-mist-800/70",
                    )}
                  >
                    <Icon className="size-4 text-blue-600/70 dark:text-blue-500/70" />
                    {label}
                  </Link>
                </Fragment>
              );
            })}
          </div>
        </div>
        <div className="flex items-center">
          <ThemeToggle className="mr-5" />
          <div className="flex lg:hidden">
            <HeadlessButton
              onClick={() => setMobileMenuOpen(true)}
              className="-m-1.5 rounded-md p-1.5 text-mist-500 hover:bg-mist-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden dark:text-mist-400 dark:hover:bg-mist-800"
            >
              <span className="sr-only">Open main menu</span>
              <Bars3Icon aria-hidden="true" className="size-6" />
            </HeadlessButton>
          </div>
          <div className="hidden lg:flex">
            {!user ? (
              <div className="flex gap-2">
                <Button
                  icon={UserCircleIcon}
                  onClick={() => router.push("/sign-in")}
                >
                  Sign in
                </Button>
                <Button
                  variant="secondary"
                  icon={UserPlusIcon}
                  onClick={() => router.push("/sign-up")}
                >
                  Create account
                </Button>
              </div>
            ) : (
              <DropdownMenu
                text={user.name}
                icon={<Avatar image={user.image} className="size-5.5" />}
                header={
                  <div className="flex flex-col gap-0.5">
                    <Typography.Tiny className="font-medium">
                      {user.name}
                    </Typography.Tiny>
                    <Typography.Tiny muted>{user.email}</Typography.Tiny>
                  </div>
                }
                options={desktopOptions}
              />
            )}
          </div>
        </div>
      </nav>
      <Dialog
        open={mobileMenuOpen}
        onClose={setMobileMenuOpen}
        className="lg:hidden"
      >
        <DialogPanel className="fixed inset-y-0 right-0 z-10 w-full overflow-y-auto bg-mist-50 px-3.5 sm:max-w-sm sm:px-6 sm:ring-1 sm:ring-mist-900/10 dark:bg-mist-950 dark:sm:ring-mist-800">
          <div className="flex h-17 items-center justify-between sm:justify-end">
            <NavLogo
              className="sm:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="flex items-center">
              <ThemeToggle className="mr-5" />
              <HeadlessButton
                onClick={() => setMobileMenuOpen(false)}
                className="-m-1.5 rounded-md p-1.5 text-mist-500 hover:bg-mist-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden dark:text-mist-400 dark:hover:bg-mist-800"
              >
                <span className="sr-only">Close menu</span>
                <XMarkIcon aria-hidden="true" className="size-6" />
              </HeadlessButton>
            </div>
          </div>
          <div className="box-content divide-y divide-mist-200 dark:divide-mist-800">
            <div className="space-y-1.5 py-4 font-medium">
              {navLinks.map(({ label, href, icon: Icon, isActive }) => {
                const active = isActive(pathname);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={twMerge(
                      "flex items-center gap-2 rounded-md px-3 py-2 hover:bg-mist-200/60 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden dark:hover:bg-mist-800/70",
                      active &&
                        "pointer-events-none bg-mist-200/60 dark:bg-mist-800/70",
                    )}
                  >
                    <Icon className="size-4 text-blue-600/70 dark:text-blue-500/70" />
                    {label}
                  </Link>
                );
              })}
            </div>
            <div className="py-4">
              {!user ? (
                <div className="flex flex-col gap-3">
                  <Button
                    icon={UserCircleIcon}
                    className="w-full"
                    onClick={() => {
                      router.push("/sign-in");
                      setMobileMenuOpen(false);
                    }}
                  >
                    Sign in
                  </Button>
                  <Button
                    icon={UserPlusIcon}
                    className="w-full"
                    variant="secondary"
                    onClick={() => {
                      router.push("/sign-up");
                      setMobileMenuOpen(false);
                    }}
                  >
                    Create account
                  </Button>
                </div>
              ) : (
                <div className="space-y-1.5 font-medium">
                  {accountOptions.map(({ label, icon: Icon, onClick }) => (
                    <HeadlessButton
                      key={label}
                      onClick={() => {
                        onClick();
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 hover:bg-mist-200/60 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-hidden dark:hover:bg-mist-800/70"
                    >
                      <Icon className="size-5" />
                      {label}
                    </HeadlessButton>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogPanel>
      </Dialog>
    </>
  );
};
