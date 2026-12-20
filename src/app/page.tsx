import { getCurrentSessionUser } from "@/lib/auth/session";
import Landing from "./Landing";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Never auto-seeds demo data during normal anonymous homepage visits
  const user = await getCurrentSessionUser();
  return <Landing role={user?.role} userName={user?.name} />;
}
