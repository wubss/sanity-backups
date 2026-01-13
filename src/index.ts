#!/usr/bin/env node

import { checkAuth } from "./sanity.js";
import { runBackup } from "./backup.js";
import { log } from "./utils.js";

async function main(): Promise<void> {
  console.log();
  log.info("Sanity Backup Tool");
  console.log();

  // Check authentication
  log.info("Checking authentication...");
  const auth = await checkAuth();

  if (!auth.authenticated) {
    log.error("Not logged in to Sanity.");
    log.dim("Run: npx sanity login");
    process.exit(1);
  }

  if (auth.user) {
    log.success(`Logged in as ${auth.user}`);
  } else {
    log.success("Authenticated");
  }
  console.log();

  // Run backup
  const { success, failed } = await runBackup();

  // Exit with appropriate code
  if (failed > 0 && success === 0) {
    process.exit(1);
  } else if (failed > 0) {
    process.exit(2); // Partial failure
  }

  process.exit(0);
}

main().catch((err) => {
  log.error(`Fatal error: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
