import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { RegisterClient } from "@/components/RegisterClient";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentSessionUser();
  if (user) {
    redirect(user.role === "teacher" ? "/teacher" : "/student");
  }
  return <RegisterClient />;
}
