const { readFileSync, readdirSync, statSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

/**
 * 递归收集指定扩展名的文件。
 * @param {string} rootDir
 * @param {string[]} extensions
 * @returns {string[]}
 */
function collectFiles(rootDir, extensions) {
  /** @type {string[]} */
  const results = [];

  for (const entry of readdirSync(rootDir)) {
    const fullPath = path.join(rootDir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      results.push(...collectFiles(fullPath, extensions));
      continue;
    }

    if (extensions.includes(path.extname(fullPath))) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * 使用 Node 原生解析器做语法检查，避免依赖额外构建工具。
 * @param {string} filePath
 */
function assertSyntaxValid(filePath) {
  const source = readFileSync(filePath, "utf8");
  new vm.Script(source, { filename: filePath });
}

const projectRoot = path.resolve(__dirname, "..");
const files = collectFiles(path.join(projectRoot, "src"), [".js", ".cjs"]);

for (const file of files) {
  assertSyntaxValid(file);
}

console.log(`Syntax check passed for ${files.length} files.`);
