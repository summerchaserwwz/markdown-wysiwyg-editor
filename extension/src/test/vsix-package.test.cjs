const test = require("node:test");
const assert = require("node:assert/strict");

const { buildContentTypesXml } = require("../packaging/content-types.cjs");
const { buildRootRelationshipsXml } = require("../packaging/root-rels.cjs");
const { buildVsixManifestXml } = require("../packaging/vsix-manifest.cjs");

test("buildVsixManifestXml 生成适用于 VS Code 扩展的 VSIX manifest", () => {
  const xml = buildVsixManifestXml({
    name: "vscode-markdown-wysiwyg-editor",
    displayName: "Markdown WYSIWYG Editor",
    description: "Open Markdown files in a single-pane editable preview.",
    version: "0.0.1",
    publisher: "codex-local",
    engines: { vscode: "^1.100.0" }
  });

  assert.match(xml, /<Identity Language="en-US" Id="vscode-markdown-wysiwyg-editor" Version="0.0.1" Publisher="codex-local"/);
  assert.match(xml, /<DisplayName>Markdown WYSIWYG Editor<\/DisplayName>/);
  assert.match(xml, /Microsoft\.VisualStudio\.Code\.Engine/);
  assert.match(xml, /<InstallationTarget Id="Microsoft\.VisualStudio\.Code"/);
  assert.match(xml, /Path="extension\/package\.json"/);
});

test("buildContentTypesXml 为 VSIX 根文件和扩展资源声明内容类型", () => {
  const xml = buildContentTypesXml(["extension/package.json", "extension/README.md", "extension/src/webview/main.js"]);

  assert.match(xml, /Extension="rels"/);
  assert.match(xml, /Extension="vsixmanifest"/);
  assert.match(xml, /Extension="json"/);
  assert.match(xml, /Extension="md"/);
  assert.match(xml, /Extension="js"/);
});

test("buildRootRelationshipsXml 将根关系指向 extension.vsixmanifest", () => {
  const xml = buildRootRelationshipsXml();

  assert.match(xml, /Relationship/);
  assert.match(xml, /Target="extension\.vsixmanifest"/);
});
