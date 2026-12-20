import { ensureDemoSeeded } from "../src/lib/db/seed.ts";
import { getAppliedMigrations, resolveDbPath } from "../src/lib/db/sqlite.ts";

console.log(`Seeding fictional demo project into ${resolveDbPath()} ...`);
ensureDemoSeeded();
const migrations = getAppliedMigrations();
console.log(
  `Done. Applied migrations: ${migrations.map((m) => `${m.version}_${m.name}`).join(", ")}`
);
console.log("Demo invite codes: Student GP-4829 | Faculty TCH-9012");
