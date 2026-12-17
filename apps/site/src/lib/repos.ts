import { readFileSync } from "node:fs";
import path from "node:path";

export interface RepoEntry {
  id: string;
  repository: string;
  docs?: string;
  local?: string;
  lang?: string;
  description?: string;
}

const file = path.resolve(process.cwd(), "../../repos.json");
const config = JSON.parse(readFileSync(file, "utf8")) as { repos: RepoEntry[] };

export const repos: RepoEntry[] = config.repos;

export function repoById(id: string) {
  return repos.find((repo) => repo.id === id);
}
