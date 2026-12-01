import { CalendarDaysIcon, KeyIcon } from "@heroicons/react/16/solid";
import { redirect } from "next/navigation";

import { getSession } from "@/actions/auth";
import { getUserProvider } from "@/actions/user";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { formatDate } from "@/utils/formatDate";
import { formatUserId } from "@/utils/formatUserId";
import { DeleteAccountButton } from "./DeleteAccountButton";
import { OptionsDropdown } from "./OptionsDropdown";
import { SignOutButton } from "./SignOutButton";

const PROVIDER_LABELS = {
  credential: "Email & Password",
  github: "GitHub",
} as const;

const Account = async () => {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  const { user } = session;
  const { data: providerId } = await getUserProvider();

  const provider = providerId
    ? PROVIDER_LABELS[providerId as keyof typeof PROVIDER_LABELS]
    : null;

  return (
    <>
      <Typography.H1 className="mb-8">Account</Typography.H1>
      <Card className="relative p-5 sm:p-6">
        <div className="absolute top-4 right-4 sm:top-5 sm:right-5">
          <OptionsDropdown username={user.name} />
        </div>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Avatar image={user.image} className="size-15" />
          <div className="flex w-full flex-col gap-0.5 text-center sm:text-left">
            <div className="flex justify-center gap-1.5 sm:justify-start">
              <Typography.Large>{user.name}</Typography.Large>
              <Typography.Body muted>{formatUserId(user.id)}</Typography.Body>
            </div>
            <Typography.Small muted className="truncate whitespace-nowrap">
              {user.email}
            </Typography.Small>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-1.25">
          <Typography.Small
            muted
            className="flex items-center gap-1.25 self-center sm:self-start"
          >
            <CalendarDaysIcon className="size-4" />
            <span className="font-medium">Joined: </span>
            {formatDate(user.createdAt)}
          </Typography.Small>
          <Typography.Small
            muted
            className="flex items-center gap-1.25 self-center sm:self-start"
          >
            <KeyIcon className="size-4" />
            <span className="font-medium">Sign-in method: </span>
            {provider}
          </Typography.Small>
        </div>
        <div className="mt-6 flex flex-col gap-2.5 border-t border-mist-200 pt-5 sm:flex-row dark:border-mist-800">
          <SignOutButton className="w-full sm:w-fit" />
          <DeleteAccountButton className="w-full sm:w-fit" />
        </div>
      </Card>
    </>
  );
};

export default Account;
