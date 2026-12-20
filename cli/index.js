#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const TEMPLATE =
  process.env.NEXT_STEROID_TEMPLATE ??
  "https://github.com/Khushal-ag/nextjs-template.git";

const USAGE = `Usage: create-next-steroid <project-name> [options]
  --author <name>   Your name
  --url <url>       Production site URL
  --no-install      Skip installing dependencies
  -y, --yes         Ask no questions`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    author: { type: "string" },
    url: { type: "string" },
    "no-install": { type: "boolean" },
    yes: { type: "boolean", short: "y" },
    help: { type: "boolean", short: "h" },
  },
});
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const interactive = process.stdin.isTTY && !values.yes;
const rl = interactive
  ? createInterface({ input: process.stdin, output: process.stdout })
  : null;
const ask = async (question, fallback) =>
  (rl ? (await rl.question(`${question} `)).trim() : "") || fallback;

const target = positionals[0] ?? (await ask("Project name:", ""));
if (!target) fail(USAGE);
const dir = resolve(target);
const name = basename(dir);
if (!/^[a-z0-9][a-z0-9._-]*$/.test(name))
  fail(`"${name}" is not a valid package name: use lowercase letters, numbers and dashes.`);
if (existsSync(dir) && readdirSync(dir).length > 0)
  fail(`${dir} already exists and is not empty.`);

const author = values.author ?? (await ask("Your name (optional):", ""));
const url = (values.url ?? (await ask("Site URL (optional):", "http://localhost:3000"))).replace(/\/$/, "");
rl?.close();
if (!URL.canParse(url)) fail(`"${url}" is not a full URL, e.g. https://example.com`);

const run = (command, args, options) =>
  execFileSync(command, args, { cwd: dir, stdio: "inherit", ...options });
const path = (file) => join(dir, file);
const read = (file) => readFileSync(path(file), "utf8");
const write = (file, text) => writeFileSync(path(file), text);

execFileSync("git", ["clone", "--quiet", "--depth", "1", TEMPLATE, dir], { stdio: "inherit" });
rmSync(path(".git"), { recursive: true, force: true });

// The template's playbook holds the clean (non-demo) version of each file.
const playbook = read("docs/PROJECT_CONVERSION_PLAYBOOK.md");
function block(heading) {
  const start = playbook.indexOf(`\n${heading}`);
  const match = start < 0 ? null : /```\w*\n([\s\S]*?)\n```/.exec(playbook.slice(start));
  if (!match) fail(`Template changed: no code block under "${heading}" in the playbook.`);
  return `${match[1]}\n`;
}

const title = name
  .split(/[-_.]+/)
  .filter(Boolean)
  .map((word) => word[0].toUpperCase() + word.slice(1))
  .join(" ");
const quoted = (text) => JSON.stringify(text).slice(1, -1);
const fill = (text, replacements) =>
  replacements.reduce((out, [from, to]) => out.replaceAll(from, () => quoted(to)), text);

write("src/styles/globals.css", block("### `src/styles/globals.css`"));
write("src/app/page.tsx", block("#### Minimal placeholder home"));
write("src/app/loading.tsx", block("### `src/app/loading.tsx`"));
// A fixed date keeps the sitemap static; new Date() would make it render per request.
const today = new Date().toISOString().slice(0, 10);
write("src/app/sitemap.ts", read("src/app/sitemap.ts").replace(/\d{4}-\d{2}-\d{2}/, today));
write(
  "src/config/site.ts",
  fill(block("### `src/config/site.ts`"), [
    ["https://YOUR_DOMAIN.example", url],
    ["YOUR_SITE_NAME", title],
    ["YOUR_SHORT_NAME", title],
    ["YOUR_SITE_DESCRIPTION", `${title} website`],
    ["YOUR_TEAM@example.com", "team@example.com"],
    ["YOUR_AUTHOR_NAME", author],
    ["https://YOUR_AUTHOR_URL.example", url],
    ["YOUR_CREATOR_NAME", author],
    ["YOUR_PUBLISHER_NAME", author],
    ['"YOUR_KEYWORD_1", "YOUR_KEYWORD_2"', ""],
    ["https://github.com/YOUR_ORG_OR_USER/YOUR_REPO", url],
    ["https://github.com/YOUR_ORG_OR_USER", url],
    ["YOUR_ORG_OR_USER@github", ""],
    ["@YOUR_HANDLE", ""],
  ]).replace("${baseUrl}/og.png", "${baseUrl}/icon-512.png"),
);

for (const file of [
  "src/app/client-components.tsx",
  "cli",
  "docs",
  "LICENSE",
  "renovate.json",
  "public/og.png",
])
  rmSync(path(file), { recursive: true, force: true });

const manifest = JSON.parse(read("public/site.webmanifest"));
Object.assign(manifest, { name: title, short_name: title, description: `${title} website` });
write("public/site.webmanifest", `${JSON.stringify(manifest, null, 2)}\n`);

write("eslint.config.mjs", read("eslint.config.mjs").replace(/\n *"cli\/\*\*",/, ""));

const pkg = JSON.parse(read("package.json"));
pkg.name = name;
if (author) pkg.author = author;
else delete pkg.author;
const agent = process.env.npm_config_user_agent?.split("/")[0];
const pm = ["npm", "pnpm", "yarn"].includes(agent) ? agent : "bun";
if (pm !== "bun") {
  rmSync(path("bun.lock"), { force: true });
  const exec = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx" }[pm];
  pkg.scripts.ui = `${exec} shadcn@latest`;
  pkg.scripts.cleani = `rm -rf .next node_modules && ${pm} install`;
  write(".husky/pre-commit", `${pm === "npm" ? "npx" : pm} lint-staged\n`);
}

write("package.json", `${JSON.stringify(pkg, null, 2)}\n`);

write(
  "README.md",
  `# ${title}\n\n\`\`\`bash\n${pm} install\n${pm} run dev\n\`\`\`\n\nEdit \`src/config/site.ts\` and \`src/app/page.tsx\`. Check everything with \`${pm} run validate\`.\n`,
);

// git comes first so the "prepare" script can set up the husky hooks.
run("git", ["init", "--quiet"]);
let installed = false;
if (!values["no-install"]) {
  try {
    // npm, pnpm and yarn are .cmd files on Windows, which need a shell.
    run(pm, ["install"], { shell: process.platform === "win32" });
    installed = true;
  } catch {
    console.warn(`\nInstall failed. Run "${pm} install" inside ${name}.`);
  }
}
try {
  run("git", ["add", "-A"]);
  run("git", ["commit", "--quiet", "--no-verify", "-m", "Initial commit"]);
} catch {
  console.warn("Could not create the first commit. Check your git user settings.");
}

console.log(
  `\nCreated ${name}.\n\n  cd ${target}${installed ? "" : `\n  ${pm} install`}\n  ${pm} run dev\n`,
);
