import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";

export async function signOutAndReset(): Promise<void> {
  try {
    await authClient.signOut();
  } catch {
    // Sign-out is best effort; the session guard still reacts to cleared state.
  }
  queryClient.clear();
}
