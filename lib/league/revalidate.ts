import { revalidatePath, revalidateTag } from "next/cache";
import { getLeagueData } from "@/lib/league/data";

export async function refreshLeagueData() {
  revalidateTag("league-data", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/api/data-status");
  return getLeagueData();
}
