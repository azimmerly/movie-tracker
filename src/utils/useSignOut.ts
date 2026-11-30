import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authClient } from "@/lib/authClient";
import { broadcastAuthChange } from "@/utils/authBroadcast";

export const useSignOut = () => {
  const router = useRouter();

  return async () => {
    const { error } = await authClient.signOut();

    if (error) {
      toast.error("Couldn't sign out");
      return;
    }

    toast.success("Signed out");
    broadcastAuthChange();
    router.refresh();
  };
};
