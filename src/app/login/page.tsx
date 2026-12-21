import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { isDemoModeEnabled } from "@/lib/security/validation";
import { LoginClient } from "@/components/LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; role?: string }>;
}) {
  const currentUser = await getCurrentSessionUser();
  const params = await searchParams;
  const demoMode = isDemoModeEnabled();
  // Never enumerate real users; only return fictional is_demo=1 profiles in explicit demo mode
  const demoUsers = demoMode
    ? repository.listDemoUsers().map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        isDemo: true,
      }))
    : [];

  return (
    <LoginClient
      currentUser={currentUser}
      demoMode={demoMode}
      demoUsers={demoUsers}
      initialEmail={typeof params.email === "string" ? params.email : ""}
      initialRole={params.role === "teacher" ? "teacher" : undefined}
    />
  );
}
