import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateLeagueData(): void {
  revalidateTag("league-data", { expire: 0 });
  revalidatePath("/", "layout");
}
