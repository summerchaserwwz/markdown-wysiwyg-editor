const test = require("node:test");
const assert = require("node:assert/strict");

const {
  composeMarkdownFromBlocks,
  parseMarkdownToBlocks,
  renderBlockToHtml
} = require("../shared/markdown-blocks.cjs");

test("parseMarkdownToBlocks 按块识别常见 Markdown 结构", () => {
  const markdown = [
    "# 标题",
    "",
    "第一段第一行",
    "第一段第二行",
    "",
    "- 列表一",
    "- [x] 列表二",
    "",
    "> 引用一",
    "> 引用二",
    "",
    "```js",
    "console.log('hi');",
    "```"
  ].join("\n");

  const blocks = parseMarkdownToBlocks(markdown);

  assert.deepEqual(
    blocks.map((block) => block.type),
    ["heading", "paragraph", "list", "blockquote", "code"]
  );
  assert.equal(blocks[0].raw, "# 标题");
  assert.equal(blocks[1].raw, "第一段第一行\n第一段第二行");
  assert.equal(blocks[4].raw, "```js\nconsole.log('hi');\n```");
});

test("composeMarkdownFromBlocks 能稳定还原块内容", () => {
  const blocks = [
    { id: "a", type: "heading", raw: "# 标题" },
    { id: "b", type: "paragraph", raw: "正文" },
    { id: "c", type: "list", raw: "- 一\n- 二" }
  ];

  assert.equal(composeMarkdownFromBlocks(blocks), "# 标题\n\n正文\n\n- 一\n- 二");
});

test("renderBlockToHtml 输出可用于预览的安全 HTML", () => {
  const html = renderBlockToHtml({
    id: "demo",
    type: "paragraph",
    raw: "这是 **加粗**、`代码` 和 [链接](https://example.com)。"
  });

  assert.match(html, /<p/);
  assert.match(html, /<strong>加粗<\/strong>/);
  assert.match(html, /<code>代码<\/code>/);
  assert.match(html, /<a[^>]+href="https:\/\/example\.com"/);
});

test("parseMarkdownToBlocks 识别表格与分割线", () => {
  const markdown = [
    "| 列A | 列B |",
    "| --- | --- |",
    "| 1 | 2 |",
    "",
    "---"
  ].join("\n");

  const blocks = parseMarkdownToBlocks(markdown);

  assert.deepEqual(
    blocks.map((block) => block.type),
    ["table", "hr"]
  );
  assert.equal(blocks[0].raw, "| 列A | 列B |\n| --- | --- |\n| 1 | 2 |");
  assert.equal(blocks[1].raw, "---");
});

test("renderBlockToHtml 渲染表格、分割线、高亮和自动链接", () => {
  const tableHtml = renderBlockToHtml({
    id: "table-demo",
    type: "table",
    raw: "| 名称 | 链接 |\n| --- | --- |\n| 官网 | https://example.com |"
  });

  const paragraphHtml = renderBlockToHtml({
    id: "paragraph-demo",
    type: "paragraph",
    raw: "这是 ==重点==，访问 https://example.com 或发送邮件到 hello@example.com。"
  });

  const hrHtml = renderBlockToHtml({
    id: "hr-demo",
    type: "hr",
    raw: "---"
  });

  assert.match(tableHtml, /<table>/);
  assert.match(tableHtml, /<thead>/);
  assert.match(tableHtml, /<tbody>/);
  assert.match(tableHtml, /<td><a[^>]+href="https:\/\/example\.com"/);
  assert.match(paragraphHtml, /<mark>重点<\/mark>/);
  assert.match(paragraphHtml, /<a[^>]+href="https:\/\/example\.com"/);
  assert.match(paragraphHtml, /<a[^>]+href="mailto:hello@example\.com"/);
  assert.match(hrHtml, /<hr/);
});

test("renderBlockToHtml 将列表续行合并到同一列表项中", () => {
  const listHtml = renderBlockToHtml({
    id: "list-demo",
    type: "list",
    raw: "1. 第一条结论\n   这是第一条的补充说明\n2. 第二条结论"
  });

  const listItemCount = (listHtml.match(/<li/g) || []).length;

  assert.equal(listItemCount, 2);
  assert.match(listHtml, /第一条结论/);
  assert.match(listHtml, /这是第一条的补充说明/);
  assert.match(listHtml, /list-item-content--continuation/);
});

test("renderBlockToHtml 支持 Obsidian 图片嵌入并使用资源解析回调", () => {
  const imageHtml = renderBlockToHtml(
    {
      id: "image-demo",
      type: "paragraph",
      raw: "![[Pasted image 20260316153611.png]]"
    },
    {
      resolveAssetUrl(reference, syntax) {
        assert.equal(reference, "Pasted image 20260316153611.png");
        assert.equal(syntax, "obsidian-embed");
        return "vscode-webview-resource://vault/Pasted%20image%2020260316153611.png";
      }
    }
  );

  assert.match(imageHtml, /<img[^>]+src="vscode-webview-resource:\/\/vault\/Pasted%20image%2020260316153611\.png"/);
  assert.match(imageHtml, /alt="Pasted image 20260316153611"/);
});
