const { existsSync, readdirSync, readFileSync, statSync, writeFileSync } = require("node:fs");
const path = require("node:path");

const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);

/**
 * 将文本标准化为 UTF-8 BOM + CRLF，避免 Windows 下批处理脚本出现编码或换行兼容问题。
 * @param {string} filePath
 */
function ensureUtf8BomWithCrlf(filePath) {
  const originalBuffer = readFileSync(filePath);
  const normalizedText = originalBuffer
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .replace(/\r?\n/g, "\r\n");
  const normalizedBuffer = Buffer.concat([UTF8_BOM, Buffer.from(normalizedText, "utf8")]);

  if (!originalBuffer.equals(normalizedBuffer)) {
    writeFileSync(filePath, normalizedBuffer);
  }
}

/**
 * 修复 output 目录中安装脚本的编码，确保一键安装脚本在 Win10 上可直接分发。
 * @param {string} outputDir
 * @returns {string[]}
 */
function ensureOutputInstallers(outputDir) {
  if (!existsSync(outputDir)) {
    return [];
  }

  /** @type {string[]} */
  const normalizedFiles = [];

  for (const entry of readdirSync(outputDir)) {
    const fullPath = path.join(outputDir, entry);
    const stat = statSync(fullPath);

    if (!stat.isFile() || path.extname(entry).toLowerCase() !== ".cmd") {
      continue;
    }

    ensureUtf8BomWithCrlf(fullPath);
    normalizedFiles.push(fullPath);
  }

  return normalizedFiles;
}

if (require.main === module) {
  const extensionRoot = path.resolve(__dirname, "..");
  const sessionRoot = path.resolve(extensionRoot, "..");
  const outputDir = path.join(sessionRoot, "output");
  const normalizedFiles = ensureOutputInstallers(outputDir);

  if (normalizedFiles.length === 0) {
    console.log(`No installer scripts found in: ${outputDir}`);
  } else {
    console.log(`Normalized installer scripts: ${normalizedFiles.join(", ")}`);
  }
}

module.exports = {
  ensureOutputInstallers,
  ensureUtf8BomWithCrlf
};
