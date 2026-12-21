import { repository } from "../src/lib/db/repository.ts";
import { resolveDbPath } from "../src/lib/db/sqlite.ts";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: npm run faculty:invite -- faculty@college.edu");
  process.exit(1);
}

const invite = repository.createFacultyInvite({
  email,
  createdBy: "cli_admin",
  expiresInDays: 7,
});

console.log(`Database: ${resolveDbPath()}`);
console.log(`Issued single-use faculty invite for: ${email}`);
console.log(`Expires at: ${invite.expiresAt}`);
console.log(`Invite token (share securely, shown once): ${invite.rawToken}`);
