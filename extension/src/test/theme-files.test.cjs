const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");

/**
 * 读取主题相关文件并移除 BOM。
 * @param {string[]} segments
 * @returns {string}
 */
function readProjectFile(segments) {
  const filePath = path.resolve(__dirname, "..", ...segments);
  return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
}

test("主样式表切换到 nord one-dark 主题变量文件", () => {
  const stylesCss = readProjectFile(["webview", "styles.css"]);

  assert.match(stylesCss, /@import url\('\.\/themes\/nord-one-dark\.css'\);/);
});

test("nord one-dark 主题文件同时定义 Nord 背景与 One Dark 彩色强调", () => {
  const themeCss = readProjectFile(["webview", "themes", "nord-one-dark.css"]);

  assert.match(themeCss, /--nord0:/);
  assert.match(themeCss, /--nord3:/);
  assert.match(themeCss, /--pastel-rose:/);
  assert.match(themeCss, /--pastel-lilac:/);
  assert.match(themeCss, /--od-red:/);
  assert.match(themeCss, /--od-blue:/);
  assert.match(themeCss, /--h1-color:/);
  assert.match(themeCss, /--h6-color:/);
});
