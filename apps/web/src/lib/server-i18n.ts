import "server-only";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export type ServerT = ReturnType<typeof getT>;

export async function getRequestT(): Promise<ServerT> {
  const lang = await getLang();
  return getT(lang);
}
