import { redirect } from "next/navigation";

import { getSession } from "@/actions/auth";
import { getUserStats } from "@/actions/user";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { DashboardTabs } from "@/components/dashboard/DashboardTabs";
import { DashboardTitle } from "@/components/dashboard/DashboardTitle";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

const DashboardLayout = async ({ children }: { children: React.ReactNode }) => {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  const { data: stats } = await getUserStats(session.user.id);

  return (
    <div className="flex flex-col gap-8">
      <DashboardTitle basePath="/dashboard" />
      {stats && <DashboardStats stats={stats} />}
      <hr className="border-mist-200 dark:border-mist-700" />
      <DashboardTabs basePath="/dashboard" />
      {children}
      <ScrollToTopButton />
    </div>
  );
};

export default DashboardLayout;
