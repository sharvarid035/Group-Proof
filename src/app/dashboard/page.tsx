import { getCurrentSessionUser } from "@/lib/auth/session";
import { isDemoModeEnabled } from "@/lib/security/validation";
import { DashboardChooserClient } from "@/components/DashboardChooserClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const currentUser = await getCurrentSessionUser();
  const demoMode = isDemoModeEnabled();

  return (
    <DashboardChooserClient currentUser={currentUser} demoMode={demoMode} />
  );
}
