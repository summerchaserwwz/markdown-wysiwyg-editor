const test = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "../..");
const sessionRoot = path.resolve(projectRoot, "..");
const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);

/**
 * 读取根目录文档并移除 BOM。
 * @param {string} filePath
 * @returns {string}
 */
function readUtf8Text(filePath) {
  return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
}

test("新项目包含独立安装文档", () => {
  const installDocPath = path.join(sessionRoot, "docs", "INSTALL.md");
  const releaseDocPath = path.join(sessionRoot, "docs", "RELEASE.md");

  assert.equal(existsSync(installDocPath), true, "缺少 docs/INSTALL.md");
  assert.equal(existsSync(releaseDocPath), true, "缺少 docs/RELEASE.md");

  const installDoc = readUtf8Text(installDocPath);
  const releaseDoc = readUtf8Text(releaseDocPath);
  assert.match(installDoc, /Antigravity/);
  assert.match(installDoc, /VS Code/);
  assert.match(installDoc, /install-antigravity\.cmd/);
  assert.match(releaseDoc, /GitHub Release/);
  assert.match(releaseDoc, /create-release\.cmd/);
});

test("output 目录包含可重复执行的安装脚本", () => {
  const antigravityInstallerPath = path.join(sessionRoot, "output", "install-antigravity.cmd");
  const vscodeInstallerPath = path.join(sessionRoot, "output", "install-vscode.cmd");

  assert.equal(existsSync(antigravityInstallerPath), true, "缺少 output/install-antigravity.cmd");
  assert.equal(existsSync(vscodeInstallerPath), true, "缺少 output/install-vscode.cmd");

  const antigravityInstaller = readUtf8Text(antigravityInstallerPath);
  const vscodeInstaller = readUtf8Text(vscodeInstallerPath);

  assert.match(antigravityInstaller, /--install-extension/);
  assert.match(antigravityInstaller, /antigravity/);
  assert.match(antigravityInstaller, /USERPROFILE/);
  assert.match(antigravityInstaller, /TEMP/);
  assert.match(antigravityInstaller, /AppData\\Local/);
  assert.match(vscodeInstaller, /--install-extension/);
  assert.match(vscodeInstaller, /code/);
  assert.match(vscodeInstaller, /USERPROFILE/);
  assert.match(vscodeInstaller, /TEMP/);
  assert.match(vscodeInstaller, /AppData\\Local/);
});

test("output 安装脚本使用 UTF-8 BOM 编码，避免 Windows 下中文乱码", () => {
  const antigravityInstallerPath = path.join(sessionRoot, "output", "install-antigravity.cmd");
  const vscodeInstallerPath = path.join(sessionRoot, "output", "install-vscode.cmd");
  const antigravityBytes = readFileSync(antigravityInstallerPath);
  const vscodeBytes = readFileSync(vscodeInstallerPath);

  assert.equal(antigravityBytes.subarray(0, 3).equals(UTF8_BOM), true, "install-antigravity.cmd 缺少 UTF-8 BOM");
  assert.equal(vscodeBytes.subarray(0, 3).equals(UTF8_BOM), true, "install-vscode.cmd 缺少 UTF-8 BOM");
});

test("tools 目录包含 GitHub 推送与 Release 脚本", () => {
  const publishScriptPath = path.join(sessionRoot, "tools", "publish-github.cmd");
  const releaseScriptPath = path.join(sessionRoot, "tools", "create-release.cmd");

  assert.equal(existsSync(publishScriptPath), true, "缺少 tools/publish-github.cmd");
  assert.equal(existsSync(releaseScriptPath), true, "缺少 tools/create-release.cmd");

  const publishScript = readUtf8Text(publishScriptPath);
  const releaseScript = readUtf8Text(releaseScriptPath);

  assert.match(publishScript, /gh repo create/);
  assert.match(publishScript, /git remote set-url origin git@github\.com:/);
  assert.match(releaseScript, /gh release create/);
  assert.match(releaseScript, /docs\\releases\\/);
});
