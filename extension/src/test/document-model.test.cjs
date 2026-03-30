const test = require("node:test");
const assert = require("node:assert/strict");

const {
  applyBlockEdit,
  createPreviewModel
} = require("../editor/document-model.cjs");

test("createPreviewModel 为每个块生成预览 HTML", () => {
  const model = createPreviewModel("# 标题\n\n正文");

  assert.equal(model.blocks.length, 2);
  assert.equal(model.blocks[0].type, "heading");
  assert.match(model.blocks[0].html, /<h1>标题<\/h1>/);
  assert.equal(model.blocks[1].type, "paragraph");
  assert.match(model.blocks[1].html, /<p>正文<\/p>/);
});

test("applyBlockEdit 只替换目标块并返回新的整篇 Markdown", () => {
  const markdown = "# 标题\n\n正文";
  const model = createPreviewModel(markdown);
  const paragraphBlock = model.blocks.find((block) => block.type === "paragraph");

  assert.ok(paragraphBlock, "测试前提失败：缺少段落块");

  const nextMarkdown = applyBlockEdit(markdown, paragraphBlock.id, "更新后的正文");

  assert.equal(nextMarkdown, "# 标题\n\n更新后的正文");
});

test("applyBlockEdit 找不到块时保留原文", () => {
  const markdown = "# 标题\n\n正文";

  assert.equal(applyBlockEdit(markdown, "missing-block", "不会生效"), markdown);
});
