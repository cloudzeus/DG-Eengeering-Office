#!/usr/bin/env node
// Project binding tool: PMS project <-> local working folder <-> GitHub repo.
// Store: registry/projects/bindings.json (keyed by repo). Local-first, no DGproject change.
//
// Commands:
//   rebuild                      merge registry/projects/local-checkouts.tsv into bindings (preserves PMS links)
//   list                         print the binding table
//   whereami [path]              resolve path (default cwd) -> repo -> its binding (folders + PMS project)
//   link <repo> [--pms-id ID] [--pms-name "N"] [--primary FOLDER] [--verified]
//   show <repo>                  print one binding
//   --selftest                   run internal checks
//
// PMS project ids/names come from the DGproject MCP (list_projects) — the agent passes them
// to `link`; this tool never calls the MCP itself.

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const TSV = path.join(ROOT, "registry/projects/local-checkouts.tsv");
const DB = path.join(ROOT, "registry/projects/bindings.json");

const load = () => fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, "utf8")) : { generated: null, bindings: {} };
const save = (d) => { d.generated = new Date().toISOString().slice(0, 10); fs.writeFileSync(DB, JSON.stringify(d, null, 2) + "\n"); };

function rebuild() {
  const d = load();
  if (!fs.existsSync(TSV)) { console.error(`no ${TSV} — run scan-local-checkouts.sh first`); process.exit(1); }
  const rows = fs.readFileSync(TSV, "utf8").trim().split("\n").slice(1); // skip header
  for (const line of rows) {
    const [repo, folder] = line.split("\t");
    if (!repo || !folder) continue;
    const b = d.bindings[repo] ??= { repo, folders: [], primary_folder: null, pms_project_id: null, pms_project_name: null, verified: false, notes: "" };
    if (!b.folders.includes(folder)) b.folders.push(folder);
    if (!b.primary_folder) b.primary_folder = folder;
  }
  save(d);
  const linked = Object.values(d.bindings).filter(b => b.pms_project_id).length;
  console.log(`bindings: ${Object.keys(d.bindings).length} repos, ${linked} linked to a PMS project`);
}

function repoOf(p) {
  try {
    const top = execSync(`git -C "${p}" rev-parse --show-toplevel`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const url = execSync(`git -C "${top}" remote get-url origin`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return { top, repo: url.replace(/\.git$/, "").replace(/^.*[/:]/, "") };
  } catch { return null; }
}

function whereami(p) {
  const target = p || process.cwd();
  const info = repoOf(target);
  if (!info) { console.log(`not a git repo (or no origin): ${target}`); return; }
  const d = load();
  const b = d.bindings[info.repo];
  console.log(`folder : ${info.top}`);
  console.log(`repo   : ${info.repo}`);
  if (b) {
    console.log(`PMS    : ${b.pms_project_name || "(unlinked)"}${b.pms_project_id ? ` [${b.pms_project_id}]` : ""}`);
    if (b.folders.length > 1) console.log(`other checkouts: ${b.folders.filter(f => f !== info.top).join(", ")}`);
    if (!b.pms_project_id) console.log(`→ link with: node scripts/synchronization/link-project.mjs link ${info.repo} --pms-id <id> --pms-name "<name>"`);
  } else {
    console.log(`PMS    : (repo not in registry — run rebuild, or this repo isn't cloudzeus)`);
  }
}

function link(repo, opts) {
  const d = load();
  const b = d.bindings[repo] ??= { repo, folders: [], primary_folder: null, pms_project_id: null, pms_project_name: null, verified: false, notes: "" };
  if (opts["pms-id"]) b.pms_project_id = opts["pms-id"];
  if (opts["pms-name"]) b.pms_project_name = opts["pms-name"];
  if (opts["primary"]) { b.primary_folder = opts["primary"]; if (!b.folders.includes(opts["primary"])) b.folders.push(opts["primary"]); }
  if (opts["verified"]) b.verified = true;
  save(d);
  console.log(`linked ${repo} -> PMS ${b.pms_project_name || b.pms_project_id || "(none)"}`);
}

function parseOpts(args) {
  const o = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const k = args[i].slice(2);
      if (args[i + 1] && !args[i + 1].startsWith("--")) { o[k] = args[++i]; } else { o[k] = true; }
    }
  }
  return o;
}

function list() {
  const d = load();
  const rows = Object.values(d.bindings).sort((a, b) => a.repo.localeCompare(b.repo));
  console.log(`repo\tPMS project\tprimary folder\t#folders`);
  for (const b of rows) console.log(`${b.repo}\t${b.pms_project_name || "-"}\t${b.primary_folder || "-"}\t${b.folders.length}`);
  console.log(`\n${rows.length} repos, ${rows.filter(b => b.pms_project_id).length} linked`);
}

function selftest() {
  let ok = 0, fail = 0;
  const t = (n, c) => c ? (ok++, console.log("  ✓ " + n)) : (fail++, console.log("  ✗ " + n));
  rebuild();
  const d1 = load(); const n1 = Object.keys(d1.bindings).length;
  rebuild();
  const d2 = load(); const n2 = Object.keys(d2.bindings).length;
  t(`rebuild idempotent (${n1}=${n2})`, n1 === n2);
  const info = repoOf(ROOT);
  t(`whereami resolves office repo (${info?.repo})`, !!info && /Eengeering-Office/.test(info.repo));
  t("bindings.json valid JSON", !!d2.bindings);
  console.log(`selftest: ${ok} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

const [cmd, ...rest] = process.argv.slice(2);
if (process.argv.includes("--selftest")) selftest();
else if (cmd === "rebuild") rebuild();
else if (cmd === "list") list();
else if (cmd === "whereami") whereami(rest[0]);
else if (cmd === "show") { const d = load(); console.log(JSON.stringify(d.bindings[rest[0]] || null, null, 2)); }
else if (cmd === "link") { const repo = rest[0]; if (!repo) { console.error("usage: link <repo> --pms-id ID --pms-name N"); process.exit(1); } link(repo, parseOpts(rest.slice(1))); }
else { console.log("commands: rebuild | list | whereami [path] | show <repo> | link <repo> --pms-id ID --pms-name N [--primary F] [--verified] | --selftest"); }
