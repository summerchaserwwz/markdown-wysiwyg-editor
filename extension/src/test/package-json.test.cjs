const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");

/**
 * 读取扩展 package.json，避免在多个测试中重复样板代码。
 * @returns {Record<string, unknown>}
 */
function readExtensionPackageJson() {
  const packageJsonPath = path.resolve(__dirname, "../../package.json");
  const packageJsonText = readFileSync(packageJsonPath, "utf8").replace(/^\uFEFF/, "");
  return JSON.parse(packageJsonText);
}

test("package.json 默认接管 Markdown 文件打开方式", () => {
  const packageJson = readExtensionPackageJson();
  const customEditors = packageJson.contributes?.customEditors ?? [];
  const markdownEditor = customEditors.find(
    (editor) => editor.viewType === "mdWysiwyg.editor"
  );

  assert.ok(markdownEditor, "缺少 Markdown 自定义编辑器声明");
  assert.equal(markdownEditor.priority, "default");
  assert.deepEqual(markdownEditor.selector, [{ filenamePattern: "*.md" }]);
});

test("package.json 使用可分发版本号并保留打包脚本", () => {
  const packageJson = readExtensionPackageJson();

  assert.equal(packageJson.version, "0.1.1");
  assert.equal(packageJson.scripts?.package, "node scripts/package-vsix.cjs");
});
