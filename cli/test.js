// Smoke test. Set NEXT_STEROID_TEMPLATE to a local template checkout to run offline.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cwd = mkdtempSync(join(tmpdir(), "steroid-"));
const cli = join(import.meta.dirname, "index.js");
const flags = ["-y", "--no-install", "--author", 'A "quoted" $& name'];

try {
  execFileSync("node", [cli, "my-app", ...flags], { cwd, stdio: "pipe" });
  const read = (file) => readFileSync(join(cwd, "my-app", file), "utf8");

  assert.equal(JSON.parse(read("package.json")).name, "my-app");
  assert.match(read("src/config/site.ts"), /name: "My App"/);
  assert.ok(read("src/config/site.ts").includes('A \\"quoted\\" $& name'));
  assert.doesNotMatch(read("src/config/site.ts"), /YOUR_|khushal/i);
  for (const file of ["LICENSE", "docs", "cli", "src/app/client-components.tsx"])
    assert.ok(!existsSync(join(cwd, "my-app", file)), `${file} should be removed`);

  assert.doesNotMatch(read("eslint.config.mjs"), /cli\//);

  assert.equal(read("CLAUDE.md"), "@AGENTS.md\n");
  assert.match(read("AGENTS.md"), /^# Project rules$/m);
  assert.doesNotMatch(read("AGENTS.md"), /playbook|showcase|cli\//i);

  // The playbook inlines the rules, so the two must not drift apart.
  const rules = readFileSync(join(import.meta.dirname, "..", "AGENTS.md"), "utf8");
  const playbook = readFileSync(
    join(import.meta.dirname, "..", "docs/PROJECT_CONVERSION_PLAYBOOK.md"),
    "utf8",
  );
  assert.ok(playbook.includes(rules.slice(rules.indexOf("# Project rules"))));

  // Refuses to overwrite an existing project, and rejects bad names.
  assert.equal(spawnSync("node", [cli, "my-app", ...flags], { cwd }).status, 1);
  assert.equal(spawnSync("node", [cli, "Bad Name", ...flags], { cwd }).status, 1);
  console.log("ok");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
