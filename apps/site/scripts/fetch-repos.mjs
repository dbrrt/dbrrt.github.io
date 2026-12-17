import { execFile } from "node:child_process";
import { access, cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(siteRoot, "../..");
const destRoot = path.join(siteRoot, "src/content/repos");
const config = JSON.parse(await readFile(path.join(repoRoot, "repos.json"), "utf8"));

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { cwd }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || stdout || error.message));
      else resolve();
    });
  });
}

async function fromGit(repo) {
  const checkout = await mkdtemp(path.join(tmpdir(), "dbrrt-docs-"));
  try {
    await run("git", [
      "clone",
      "--depth",
      "1",
      "--filter=blob:none",
      "--sparse",
      `https://github.com/${repo.repository}.git`,
      checkout,
    ]);
    await run("git", ["sparse-checkout", "set", repo.docs], checkout);
    return path.join(checkout, repo.docs);
  } catch (error) {
    await rm(checkout, { recursive: true, force: true });
    throw error;
  }
}

await rm(destRoot, { recursive: true, force: true });
await mkdir(destRoot, { recursive: true });

const cleanups = [];
try {
  for (const repo of config.repos) {
    if (!repo.docs) continue;
    await publish(repo, path.join(destRoot, repo.id));
  }
} finally {
  await Promise.all(cleanups.map((dir) => rm(dir, { recursive: true, force: true })));
}

async function publish(repo, dest) {
  const docs = repo.docs ?? "docs";
  const sibling = path.resolve(repoRoot, "..", repo.local ?? repo.id, docs);
  let source = sibling;
  let label = sibling;
  if (!(await hasIndex(sibling))) {
    const fetched = await fromGit({ ...repo, docs });
    cleanups.push(path.dirname(fetched));
    if (!(await hasIndex(fetched))) {
      throw new Error(`${repo.repository} has no ${docs}/index.md`);
    }
    source = fetched;
    label = repo.repository;
  }
  await mkdir(dest, { recursive: true });
  await cp(source, dest, { recursive: true });
  const published = path.relative(destRoot, dest) || repo.id;
  console.log(`${published} ← ${label}`);
  for (const child of await readChildren(source, label)) {
    await publish(child, path.join(dest, child.id));
  }
}

async function readChildren(dir, label) {
  let raw;
  try {
    raw = await readFile(path.join(dir, "children.json"), "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") return [];
    throw error;
  }
  const data = JSON.parse(raw);
  const list = Array.isArray(data) ? data : data.children;
  if (!Array.isArray(list)) {
    throw new Error(`${label} children.json needs a children array`);
  }
  return list.map((child) => {
    if (!child || !child.id || !child.repository) {
      throw new Error(`${label} children.json entry needs id and repository`);
    }
    return {
      id: child.id,
      repository: child.repository,
      docs: child.docs ?? "docs",
      local: child.local,
    };
  });
}

async function hasIndex(dir) {
  try {
    await access(path.join(dir, "index.md"));
    return true;
  } catch {
    return false;
  }
}
