import { createClient, type SanityClient } from "@sanity/client";
import { exportDataset as sanityExport } from "@sanity/export";
import fs from "fs/promises";
import path from "path";
import os from "os";

export interface SanityProject {
  id: string;
  displayName: string;
}

export interface SanityDataset {
  name: string;
}

interface SanityConfig {
  authToken?: string;
  authType?: string;
}

async function getAuthToken(): Promise<string | null> {
  const configPath = path.join(os.homedir(), ".config", "sanity", "config.json");
  try {
    const content = await fs.readFile(configPath, "utf-8");
    const config: SanityConfig = JSON.parse(content);
    return config.authToken || null;
  } catch {
    return null;
  }
}

export async function checkAuth(): Promise<{ authenticated: boolean; user?: string }> {
  const token = await getAuthToken();
  if (!token) {
    return { authenticated: false };
  }

  try {
    // Verify token by fetching user info
    const response = await fetch("https://api.sanity.io/v1/users/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return { authenticated: false };
    }

    const user = (await response.json()) as { email?: string; name?: string };
    return { authenticated: true, user: user.email || user.name };
  } catch {
    return { authenticated: false };
  }
}

export async function listProjects(): Promise<SanityProject[]> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch("https://api.sanity.io/v1/projects", {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.statusText}`);
  }

  const projects = (await response.json()) as Array<{
    id: string;
    displayName: string;
  }>;

  return projects.map((p) => ({
    id: p.id,
    displayName: p.displayName || p.id,
  }));
}

export async function listDatasets(projectId: string): Promise<SanityDataset[]> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(
    `https://api.sanity.io/v1/projects/${projectId}/datasets`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch datasets: ${response.statusText}`);
  }

  const datasets = (await response.json()) as Array<{ name: string }>;
  return datasets.map((d) => ({ name: d.name }));
}

export async function exportDataset(
  projectId: string,
  dataset: string,
  outputPath: string
): Promise<void> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const client: SanityClient = createClient({
    projectId,
    dataset,
    token,
    apiVersion: "2024-01-01",
    useCdn: false,
  });

  await sanityExport({
    client,
    dataset,
    outputPath,
    assets: true,
    drafts: true,
    raw: false,
  });
}
