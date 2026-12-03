import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const tmpDir = path.join(root, ".pages-tmp");
const apiSrc = path.join(root, "src", "app", "api");
const apiBak = path.join(tmpDir, "api");
const dynSrc = path.join(root, "src", "app", "room", "[code]");
const dynBak = path.join(tmpDir, "[code]");

function moveIfExists(from, to) {
  if (fs.existsSync(from)) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(from, to);
  }
}

try {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  moveIfExists(apiSrc, apiBak);
  moveIfExists(dynSrc, dynBak);

  execSync("npx next build", {
    stdio: "inherit",
    env: { ...process.env, CF_PAGES_EXPORT: "1" },
  });
} finally {
  moveIfExists(apiBak, apiSrc);
  moveIfExists(dynBak, dynSrc);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
