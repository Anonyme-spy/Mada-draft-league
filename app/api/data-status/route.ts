import { getLeagueData } from "@/lib/league/data";

export const revalidate = false;

export async function GET() {
  const data = await getLeagueData();
  return Response.json({ source: data.source, updatedAt: data.updatedAt });
}
