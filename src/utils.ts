import chalk from "chalk";
import path from "path";
import fs from "fs/promises";

export function formatTimestamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day}-${hours}${minutes}${seconds}`;
}

export function formatBackupFilename(
  projectName: string,
  dataset: string,
  timestamp: string
): string {
  const safeName = projectName.replace(/[^a-zA-Z0-9-_]/g, "-");
  const safeDataset = dataset.replace(/[^a-zA-Z0-9-_]/g, "-");
  return `${safeName}-${safeDataset}-${timestamp}.tar.gz`;
}

export async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export function getBackupsDir(): string {
  return path.join(process.cwd(), "backups");
}

export const log = {
  info: (msg: string) => console.log(chalk.blue("ℹ"), msg),
  success: (msg: string) => console.log(chalk.green("✓"), msg),
  warn: (msg: string) => console.log(chalk.yellow("⚠"), msg),
  error: (msg: string) => console.log(chalk.red("✗"), msg),
  dim: (msg: string) => console.log(chalk.dim(msg)),
};
