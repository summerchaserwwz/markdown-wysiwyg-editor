const test = require("node:test");
const assert = require("node:assert/strict");

const { buildWebviewHtml } = require("../editor/webview-html.cjs");

test("buildWebviewHtml 生成包含资源地址和初始数据的页面", () => {
  const html = buildWebviewHtml({
    cspSource: "https://vscode-webview.example",
    styleUri: "vscode-resource:/extension/styles.css",
    scriptUri: "vscode-resource:/extension/main.js",
    initialMarkdown: "# 标题",
    documentUri: "file:///demo.md"
  });

  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /https:\/\/vscode-webview\.example/);
  assert.match(html, /vscode-resource:\/extension\/styles\.css/);
  assert.match(html, /vscode-resource:\/extension\/main\.js/);
  assert.match(html, /id="app"/);
  assert.match(html, /id="bootstrap"/);
  assert.match(html, /"documentUri":"file:\/\/\/demo\.md"/);
});
