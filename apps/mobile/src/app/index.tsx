import { Redirect } from "expo-router";

import { LoadingView } from "@/components/ui/LoadingView";
import { useSession } from "@/providers/SessionProvider";

export default function Index() {
  const { user, isPending } = useSession();

  if (isPending) return <LoadingView />;
  return <Redirect href={user ? "/dashboard" : "/login"} />;
}
