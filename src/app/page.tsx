import { getCurrentSessionUser } from "@/lib/auth/session";
import Landing from "./Landing";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentSessionUser();
  return <Landing role={user?.role} />;
}
