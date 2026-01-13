import path from "path";
import ora from "ora";
import {
  listProjects,
  listDatasets,
  exportDataset,
  type SanityProject,
} from "./sanity.js";
import {
  formatTimestamp,
  formatBackupFilename,
  ensureDir,
  getBackupsDir,
  log,
} from "./utils.js";

interface BackupResult {
  project: string;
  dataset: string;
  success: boolean;
  path?: string;
  error?: string;
}

export async function runBackup(): Promise<{ success: number; failed: number }> {
  const timestamp = formatTimestamp();
  const backupsDir = getBackupsDir();
  const results: BackupResult[] = [];

  await ensureDir(backupsDir);

  log.info("Fetching projects...");
  let projects: SanityProject[];

  try {
    projects = await listProjects();
  } catch (err) {
    log.error("Failed to fetch projects. Are you logged in?");
    throw err;
  }

  if (projects.length === 0) {
    log.warn("No projects found for this account.");
    return { success: 0, failed: 0 };
  }

  log.info(`Found ${projects.length} project(s)`);
  console.log();

  for (const project of projects) {
    log.info(`Project: ${project.displayName} (${project.id})`);

    let datasets;
    try {
      datasets = await listDatasets(project.id);
    } catch (err) {
      log.error(`  Failed to list datasets: ${err instanceof Error ? err.message : err}`);
      results.push({
        project: project.displayName,
        dataset: "*",
        success: false,
        error: "Failed to list datasets",
      });
      continue;
    }

    if (datasets.length === 0) {
      log.dim(`  No datasets found`);
      continue;
    }

    for (const dataset of datasets) {
      const filename = formatBackupFilename(project.displayName, dataset.name, timestamp);
      const outputPath = path.join(backupsDir, filename);

      const spinner = ora(`  Exporting ${dataset.name}...`).start();

      try {
        await exportDataset(project.id, dataset.name, outputPath);
        spinner.succeed(`  Saved: ${filename}`);
        results.push({
          project: project.displayName,
          dataset: dataset.name,
          success: true,
          path: outputPath,
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        spinner.fail(`  Failed to export ${dataset.name}: ${errorMsg}`);
        results.push({
          project: project.displayName,
          dataset: dataset.name,
          success: false,
          error: errorMsg,
        });
      }
    }

    console.log();
  }

  // Print summary
  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  console.log("─".repeat(50));
  log.info("Backup Summary");
  console.log();

  if (successful.length > 0) {
    log.success(`${successful.length} dataset(s) backed up successfully`);
  }

  if (failed.length > 0) {
    log.error(`${failed.length} dataset(s) failed:`);
    for (const f of failed) {
      log.dim(`  - ${f.project}/${f.dataset}: ${f.error}`);
    }
  }

  console.log();
  log.dim(`Backups saved to: ${backupsDir}`);

  return { success: successful.length, failed: failed.length };
}
