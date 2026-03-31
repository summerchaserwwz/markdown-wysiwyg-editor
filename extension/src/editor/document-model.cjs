const {
  composeMarkdownFromBlocks,
  parseMarkdownToBlocks,
  renderBlockToHtml
} = require("../shared/markdown-blocks.cjs");

/**
 * 创建发送给 Webview 的预览模型。
 * @param {string} markdown
 * @param {{ resolveAssetUrl?: (reference: string, syntax: string) => string | null }} [renderOptions]
 * @returns {{ markdown: string, blocks: Array<{ id: string, type: string, raw: string, html: string }> }}
 */
function createPreviewModel(markdown, renderOptions = {}) {
  const blocks = parseMarkdownToBlocks(markdown).map((block) => ({
    ...block,
    html: renderBlockToHtml(block, renderOptions)
  }));

  return {
    markdown: markdown || "",
    blocks
  };
}

/**
 * 仅替换某一个块的原始 Markdown，并返回新的整篇文档。
 * @param {string} markdown
 * @param {string} blockId
 * @param {string} raw
 * @returns {string}
 */
function applyBlockEdit(markdown, blockId, raw) {
  const blocks = parseMarkdownToBlocks(markdown);
  const nextBlocks = blocks.map((block) =>
    block.id === blockId
      ? {
          ...block,
          raw
        }
      : block
  );

  const changed = nextBlocks.some((block, index) => block.raw !== blocks[index].raw);

  if (!changed) {
    return markdown;
  }

  return composeMarkdownFromBlocks(nextBlocks);
}

/**
 * 用整篇 Raw Markdown 替换当前文档内容。
 * @param {string} markdown
 * @param {string} nextMarkdown
 * @returns {string}
 */
function applyDocumentEdit(markdown, nextMarkdown) {
  const normalizedNextMarkdown = String(nextMarkdown || "").replace(/\r\n?/g, "\n");

  if (normalizedNextMarkdown === markdown) {
    return markdown;
  }

  return normalizedNextMarkdown;
}

module.exports = {
  applyDocumentEdit,
  applyBlockEdit,
  createPreviewModel
};
