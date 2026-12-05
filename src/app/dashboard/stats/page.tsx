import { redirect } from "next/navigation";

import { StatsTabContent } from "@/components/dashboard/StatsTabContent";
import { getSession } from "@/data/auth";

const MyStats = async () => {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  return <StatsTabContent userId={session.user.id} />;
};

export default MyStats;
