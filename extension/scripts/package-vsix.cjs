const { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { ensureOutputInstallers } = require("./ensure-output-installers.cjs");
const { buildContentTypesXml } = require("../src/packaging/content-types.cjs");
const { buildRootRelationshipsXml } = require("../src/packaging/root-rels.cjs");
const { buildVsixManifestXml } = require("../src/packaging/vsix-manifest.cjs");

/**
 * 读取 UTF-8 BOM 兼容的 JSON 文件。
 * @param {string} filePath
 * @returns {Record<string, any>}
 */
function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
}

/**
 * 读取文本并移除 UTF-8 BOM，避免下游解析器把 BOM 当成非法字符。
 * @param {string} filePath
 * @returns {string}
 */
function readTextWithoutBom(filePath) {
  return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
}

/**
 * 递归列出目录内全部文件的相对路径。
 * @param {string} rootDir
 * @param {string} currentDir
 * @returns {string[]}
 */
function listRelativeFiles(rootDir, currentDir = rootDir) {
  /** @type {string[]} */
  const files = [];

  for (const entry of readdirSync(currentDir)) {
    const fullPath = path.join(currentDir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      files.push(...listRelativeFiles(rootDir, fullPath));
      continue;
    }

    files.push(path.relative(rootDir, fullPath).replace(/\\/g, "/"));
  }

  return files;
}

/**
 * 删除 output 目录中旧版本的同名 VSIX，避免安装脚本误选历史包。
 * @param {string} directory
 * @param {string} packageName
 */
function removePreviousVsixPackages(directory, packageName) {
  if (!existsSync(directory)) {
    return;
  }

  for (const entry of readdirSync(directory)) {
    const fullPath = path.join(directory, entry);
    const stat = statSync(fullPath);

    if (!stat.isFile()) {
      continue;
    }

    if (entry.startsWith(`${packageName}-`) && entry.endsWith(".vsix")) {
      rmSync(fullPath, { force: true });
    }
  }
}

const extensionRoot = path.resolve(__dirname, "..");
const sessionRoot = path.resolve(extensionRoot, "..");
const outputDir = path.join(sessionRoot, "output");
const stagingDir = path.join(outputDir, ".vsix-stage");
const extensionStageDir = path.join(stagingDir, "extension");
const rootRelsDir = path.join(stagingDir, "_rels");
const packageJson = readJson(path.join(extensionRoot, "package.json"));
const sessionReadmePath = path.join(sessionRoot, "README.md");

rmSync(stagingDir, { recursive: true, force: true });
mkdirSync(rootRelsDir, { recursive: true });
mkdirSync(extensionStageDir, { recursive: true });
mkdirSync(outputDir, { recursive: true });
ensureOutputInstallers(outputDir);
removePreviousVsixPackages(outputDir, packageJson.name);

cpSync(path.join(extensionRoot, "src"), path.join(extensionStageDir, "src"), { recursive: true });
writeFileSync(
  path.join(extensionStageDir, "package.json"),
  Buffer.from(readTextWithoutBom(path.join(extensionRoot, "package.json")), "utf8")
);

if (existsSync(sessionReadmePath)) {
  writeFileSync(
    path.join(extensionStageDir, "README.md"),
    Buffer.from(readTextWithoutBom(sessionReadmePath), "utf8")
  );
} else {
  writeFileSync(
    path.join(extensionStageDir, "README.md"),
    Buffer.from("\uFEFF# Markdown WYSIWYG Editor\r\n\r\nGenerated package.\r\n", "utf8")
  );
}

writeFileSync(
  path.join(stagingDir, "extension.vsixmanifest"),
  Buffer.from(
    buildVsixManifestXml({
      name: packageJson.name,
      displayName: packageJson.displayName,
      description: packageJson.description,
      version: packageJson.version,
      publisher: packageJson.publisher,
      engines: packageJson.engines
    }),
    "utf8"
  )
);

writeFileSync(
  path.join(rootRelsDir, ".rels"),
  Buffer.from(buildRootRelationshipsXml(), "utf8")
);

const stagedFiles = [
  "_rels/.rels",
  "extension.vsixmanifest",
  ...listRelativeFiles(extensionStageDir).map((filePath) => `extension/${filePath}`)
];

writeFileSync(
  path.join(stagingDir, "[Content_Types].xml"),
  Buffer.from(buildContentTypesXml(stagedFiles), "utf8")
);

const packageFileName = `${packageJson.name}-${packageJson.version}.vsix`;
const packageOutputPath = path.join(outputDir, packageFileName);
const temporaryZipPath = path.join(outputDir, `${packageJson.name}-${packageJson.version}.zip`);
rmSync(packageOutputPath, { force: true });
rmSync(temporaryZipPath, { force: true });

const tarResult = spawnSync(
  "tar",
  ["-a", "-cf", temporaryZipPath, "[Content_Types].xml", "extension.vsixmanifest", "_rels", "extension"],
  {
    cwd: stagingDir,
    encoding: "utf8"
  }
);

if (tarResult.status !== 0) {
  console.error(tarResult.stdout);
  console.error(tarResult.stderr);
  process.exit(tarResult.status || 1);
}

cpSync(temporaryZipPath, packageOutputPath);
rmSync(temporaryZipPath, { force: true });
rmSync(stagingDir, { recursive: true, force: true });

console.log(`VSIX package created: ${packageOutputPath}`);
