import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Self-registration is disabled; always route cleanly to /login without
 * auto-entering a previously logged-in user's dashboard.
 */
export default function RegisterPage() {
  redirect("/login");
}
