import { redirect } from "next/navigation";

import { StatsTabContent } from "@/components/dashboard/StatsTabContent";
import { getSession } from "@/data/auth";

type UserStatsProps = {
  params: Promise<{ id: string }>;
};

const UserStats = async ({ params }: UserStatsProps) => {
  const { id } = await params;
  const session = await getSession();

  if (id === session?.user.id) {
    redirect("/dashboard/stats");
  }

  return <StatsTabContent userId={id} />;
};

export default UserStats;
