"use client";

import { usePathname } from "next/navigation";

import { TABS } from "@/components/dashboard/DashboardTabs";
import { Typography } from "@/components/ui/Typography";

type DashboardTitleProps = {
  basePath: string;
};

export const DashboardTitle = ({ basePath }: DashboardTitleProps) => {
  const pathname = usePathname();
  const tab = TABS.find(({ segment }) => pathname === `${basePath}/${segment}`);

  return <Typography.H1>{tab?.title ?? "Dashboard"}</Typography.H1>;
};
