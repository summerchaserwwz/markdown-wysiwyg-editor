const path = require("node:path");

/**
 * @typedef {Object} MarkdownBlock
 * @property {string} id
 * @property {string} type
 * @property {string} raw
 */

/**
 * 判断某一行是否为空白行。
 * @param {string} line
 * @returns {boolean}
 */
function isBlankLine(line) {
  return /^\s*$/.test(line);
}

/**
 * 判断某一行是否是代码围栏起始。
 * @param {string} line
 * @returns {boolean}
 */
function isCodeFence(line) {
  return /^```/.test(line);
}

/**
 * 判断某一行是否是标题。
 * @param {string} line
 * @returns {boolean}
 */
function isHeading(line) {
  return /^#{1,6}\s+/.test(line);
}

/**
 * 判断某一行是否是引用。
 * @param {string} line
 * @returns {boolean}
 */
function isBlockquote(line) {
  return /^>\s?/.test(line);
}

/**
 * 判断某一行是否是列表项。
 * @param {string} line
 * @returns {boolean}
 */
function isListItem(line) {
  return /^\s*(?:[-+*]|\d+\.)\s+/.test(line);
}

/**
 * 判断某一行是否是分割线。
 * @param {string} line
 * @returns {boolean}
 */
function isHorizontalRule(line) {
  return /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line);
}

/**
 * 判断某一行是否可能是表格行。
 * 这里按 GFM 常见写法处理，不覆盖所有边界场景。
 * @param {string} line
 * @returns {boolean}
 */
function isTableRow(line) {
  return /\|/.test(line);
}

/**
 * 判断某一行是否是 GFM 表格对齐分隔行。
 * @param {string} line
 * @returns {boolean}
 */
function isTableDivider(line) {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

/**
 * 为 HTML 文本做转义，避免用户内容直接注入节点结构。
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * 生成稳定块 ID，便于前端按块编辑与更新。
 * @param {number} index
 * @returns {string}
 */
function buildBlockId(index) {
  return `block-${index + 1}`;
}

/**
 * 拆分表格行中的单元格。
 * 当前实现不处理转义竖线，优先覆盖常见笔记和文档用法。
 * @param {string} line
 * @returns {string[]}
 */
function splitTableRow(line) {
  const normalized = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  if (!normalized.length) {
    return [];
  }

  return normalized.split("|").map((cell) => cell.trim());
}

/**
 * 解析列表块，支持将缩进行续行合并到上一条列表项中。
 * 当前实现不处理多层嵌套列表，但可以覆盖常见的“列表项 + 说明段”写法。
 * @param {string} raw
 * @returns {{ ordered: boolean, items: Array<{ checked: boolean | null, lines: string[] }> }}
 */
function parseListBlock(raw) {
  const lines = raw.split("\n").filter((line) => line.trim().length > 0);
  /** @type {Array<{ checked: boolean | null, lines: string[] }>} */
  const items = [];

  for (const line of lines) {
    const markerMatch = line.match(/^\s*(?:[-+*]|\d+\.)\s+(.*)$/);

    if (markerMatch) {
      const content = markerMatch[1];
      const taskMatch = content.match(/^\[([ xX])\]\s+(.*)$/);

      items.push({
        checked: taskMatch ? /[xX]/.test(taskMatch[1]) : null,
        lines: [taskMatch ? taskMatch[2] : content]
      });
      continue;
    }

    if (items.length > 0) {
      items[items.length - 1].lines.push(line.trim());
    }
  }

  return {
    ordered: /^\s*\d+\.\s+/.test(lines[0] || ""),
    items
  };
}

/**
 * 将 Markdown 解析为块级结构。
 * 这里不追求完整 CommonMark，而是优先覆盖 Obsidian/VS Code 日常编辑的高频块类型。
 * @param {string} markdown
 * @returns {MarkdownBlock[]}
 */
function parseMarkdownToBlocks(markdown) {
  const normalized = (markdown || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  /** @type {MarkdownBlock[]} */
  const blocks = [];
  let index = 0;
  let blockIndex = 0;

  while (index < lines.length) {
    if (isBlankLine(lines[index])) {
      index += 1;
      continue;
    }

    if (isCodeFence(lines[index])) {
      const buffer = [lines[index]];
      index += 1;

      while (index < lines.length) {
        buffer.push(lines[index]);
        if (isCodeFence(lines[index])) {
          index += 1;
          break;
        }
        index += 1;
      }

      blocks.push({ id: buildBlockId(blockIndex), type: "code", raw: buffer.join("\n") });
      blockIndex += 1;
      continue;
    }

    if (
      index + 1 < lines.length &&
      isTableRow(lines[index]) &&
      isTableDivider(lines[index + 1])
    ) {
      const buffer = [lines[index], lines[index + 1]];
      index += 2;

      while (index < lines.length && isTableRow(lines[index]) && !isBlankLine(lines[index])) {
        buffer.push(lines[index]);
        index += 1;
      }

      blocks.push({
        id: buildBlockId(blockIndex),
        type: "table",
        raw: buffer.join("\n")
      });
      blockIndex += 1;
      continue;
    }

    if (isHorizontalRule(lines[index])) {
      blocks.push({
        id: buildBlockId(blockIndex),
        type: "hr",
        raw: lines[index].trim()
      });
      blockIndex += 1;
      index += 1;
      continue;
    }

    if (isHeading(lines[index])) {
      blocks.push({
        id: buildBlockId(blockIndex),
        type: "heading",
        raw: lines[index]
      });
      blockIndex += 1;
      index += 1;
      continue;
    }

    if (isBlockquote(lines[index])) {
      const buffer = [];

      while (index < lines.length && isBlockquote(lines[index])) {
        buffer.push(lines[index]);
        index += 1;
      }

      blocks.push({
        id: buildBlockId(blockIndex),
        type: "blockquote",
        raw: buffer.join("\n")
      });
      blockIndex += 1;
      continue;
    }

    if (isListItem(lines[index])) {
      const buffer = [];

      while (index < lines.length && (isListItem(lines[index]) || /^\s{2,}\S/.test(lines[index]))) {
        buffer.push(lines[index]);
        index += 1;
      }

      blocks.push({
        id: buildBlockId(blockIndex),
        type: "list",
        raw: buffer.join("\n")
      });
      blockIndex += 1;
      continue;
    }

    const buffer = [];
    while (
      index < lines.length &&
      !isBlankLine(lines[index]) &&
      !isHeading(lines[index]) &&
      !isBlockquote(lines[index]) &&
      !isListItem(lines[index]) &&
      !isCodeFence(lines[index])
    ) {
      buffer.push(lines[index]);
      index += 1;
    }

    blocks.push({
      id: buildBlockId(blockIndex),
      type: "paragraph",
      raw: buffer.join("\n")
    });
    blockIndex += 1;
  }

  return blocks;
}

/**
 * 将块数组重新拼回 Markdown 文本。
 * @param {MarkdownBlock[]} blocks
 * @returns {string}
 */
function composeMarkdownFromBlocks(blocks) {
  return blocks
    .map((block) => String(block.raw || "").replace(/\r\n?/g, "\n").trimEnd())
    .filter((block) => block.length > 0)
    .join("\n\n");
}

/**
 * 保护代码片段不被后续的行内渲染误处理。
 * @param {string} text
 * @returns {{ text: string, tokens: string[] }}
 */
function protectCodeSpans(text) {
  /** @type {string[]} */
  const tokens = [];
  const protectedText = text.replace(/`([^`]+)`/g, (_, code) => {
    const token = `%%CODETOKEN${tokens.length}%%`;
    tokens.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  return { text: protectedText, tokens };
}

/**
 * 使用占位符保护已转换的 HTML 片段，避免后续规则再次处理。
 * @param {string} text
 * @param {RegExp} pattern
 * @param {(match: string, ...groups: string[]) => string} renderer
 * @param {string} prefix
 * @returns {{ text: string, tokens: string[] }}
 */
function protectRenderedTokens(text, pattern, renderer, prefix) {
  /** @type {string[]} */
  const tokens = [];
  const nextText = text.replace(pattern, (...args) => {
    const groups = args.slice(1, -2);
    const token = `%%${prefix}${tokens.length}%%`;
    tokens.push(renderer(args[0], ...groups));
    return token;
  });

  return {
    text: nextText,
    tokens
  };
}

/**
 * 恢复之前占位的 HTML 片段。
 * @param {string} text
 * @param {string[]} tokens
 * @param {string} prefix
 * @returns {string}
 */
function restoreRenderedTokens(text, tokens, prefix) {
  const pattern = new RegExp(`%%${prefix}(\\d+)%%`, "g");
  return text.replace(pattern, (_, index) => tokens[Number(index)] ?? "");
}

/**
 * 恢复之前占位的代码片段。
 * @param {string} text
 * @param {string[]} tokens
 * @returns {string}
 */
function restoreCodeSpans(text, tokens) {
  return text.replace(/%%CODETOKEN(\d+)%%/g, (_, index) => tokens[Number(index)] ?? "");
}

/**
 * 渲染图片节点，支持标准 Markdown 图片与 Obsidian 嵌入图片。
 * @param {string} reference
 * @param {string} altText
 * @param {"markdown-image" | "obsidian-embed"} syntax
 * @param {{ resolveAssetUrl?: (reference: string, syntax: string) => string | null }} options
 * @returns {string}
 */
function renderImageHtml(reference, altText, syntax, options) {
  const normalizedReference =
    syntax === "obsidian-embed"
      ? String(reference || "").split("|")[0].split("#")[0].trim()
      : String(reference || "").trim();
  const resolvedSource =
    typeof options.resolveAssetUrl === "function"
      ? options.resolveAssetUrl(normalizedReference, syntax)
      : null;
  const fallbackSource = /^(?:https?:|data:|file:|[A-Za-z]:[\\/]|\\\\)/.test(normalizedReference)
    ? normalizedReference
    : "";
  const imageSource = resolvedSource || fallbackSource;
  const derivedAlt = altText || path.basename(normalizedReference).replace(/\.[^.]+$/, "");

  if (!imageSource) {
    return `<span class="image-embed-placeholder">未找到图片：${escapeHtml(normalizedReference)}</span>`;
  }

  return `<img src="${escapeHtml(imageSource)}" alt="${escapeHtml(derivedAlt)}" loading="lazy" data-source-reference="${escapeHtml(normalizedReference)}" data-source-syntax="${escapeHtml(syntax)}" />`;
}

/**
 * 渲染常见行内 Markdown。
 * @param {string} source
 * @param {{ resolveAssetUrl?: (reference: string, syntax: string) => string | null }} [options]
 * @returns {string}
 */
function renderInlineMarkdown(source, options = {}) {
  const escaped = escapeHtml(source);
  const protectedCode = protectCodeSpans(escaped);
  const protectedObsidianEmbeds = protectRenderedTokens(
    protectedCode.text,
    /!\[\[([^\]]+)\]\]/g,
    (_, reference) => renderImageHtml(reference, "", "obsidian-embed", options),
    "OBSIDIANIMAGE"
  );
  const protectedImages = protectRenderedTokens(
    protectedObsidianEmbeds.text,
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, url) => renderImageHtml(url, alt, "markdown-image", options),
    "IMAGE"
  );
  const protectedLinks = protectRenderedTokens(
    protectedImages.text,
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, text, url) =>
      `<a href="${url}" target="_blank" rel="noreferrer noopener">${text}</a>`,
    "LINK"
  );
  const protectedEmails = protectRenderedTokens(
    protectedLinks.text,
    /(^|[\s(>])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})(?=$|[\s),.!?，。；：])/g,
    (match, prefix, email) =>
      `${prefix}<a href="mailto:${email}" target="_blank" rel="noreferrer noopener">${email}</a>`,
    "EMAIL"
  );
  const protectedAutoLinks = protectRenderedTokens(
    protectedEmails.text,
    /(^|[\s(>])((?:https?:\/\/|www\.)[^\s<]+)(?=$|[\s),!?，。；：])/g,
    (match, prefix, url) => {
      const normalizedUrl = /^https?:\/\//.test(url) ? url : `https://${url}`;
      return `${prefix}<a href="${normalizedUrl}" target="_blank" rel="noreferrer noopener">${url}</a>`;
    },
    "AUTOLINK"
  );
  let html = protectedAutoLinks.text;

  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/_([^_]+)_/g, "<em>$1</em>");
  html = html.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  html = html.replace(/==([^=]+)==/g, "<mark>$1</mark>");

  html = restoreRenderedTokens(html, protectedAutoLinks.tokens, "AUTOLINK");
  html = restoreRenderedTokens(html, protectedEmails.tokens, "EMAIL");
  html = restoreRenderedTokens(html, protectedLinks.tokens, "LINK");
  html = restoreRenderedTokens(html, protectedImages.tokens, "IMAGE");
  html = restoreRenderedTokens(html, protectedObsidianEmbeds.tokens, "OBSIDIANIMAGE");
  return restoreCodeSpans(html, protectedCode.tokens);
}

/**
 * 渲染列表项中的多行内容。
 * 第一行保持紧凑，续行单独包装，便于样式层做更自然的段落节奏。
 * @param {string[]} lines
 * @param {{ resolveAssetUrl?: (reference: string, syntax: string) => string | null }} [options]
 * @returns {string}
 */
function renderListItemLines(lines, options = {}) {
  return lines
    .map((line, index) => {
      const className =
        index === 0
          ? "list-item-content"
          : "list-item-content list-item-content--continuation";

      if (index === 0) {
        return `<span class="${className}">${renderInlineMarkdown(line, options)}</span>`;
      }

      return `<br /><span class="${className}">${renderInlineMarkdown(line, options)}</span>`;
    })
    .join("");
}

/**
 * 根据块类型渲染预览 HTML。
 * @param {MarkdownBlock} block
 * @param {{ resolveAssetUrl?: (reference: string, syntax: string) => string | null }} [options]
 * @returns {string}
 */
function renderBlockToHtml(block, options = {}) {
  const safeType = escapeHtml(block.type);
  let bodyHtml = "";

  if (block.type === "heading") {
    const [, marks, content] = block.raw.match(/^(#{1,6})\s+(.*)$/) ?? ["", "#", block.raw];
    const level = Math.min(marks.length, 6);
    bodyHtml = `<h${level}>${renderInlineMarkdown(content, options)}</h${level}>`;
  } else if (block.type === "blockquote") {
    const lines = block.raw.split("\n").map((line) => line.replace(/^>\s?/, ""));
    bodyHtml = `<blockquote><p>${lines
      .map((line) => renderInlineMarkdown(line, options))
      .join("<br />")}</p></blockquote>`;
  } else if (block.type === "table") {
    const rows = block.raw.split("\n");
    const headerCells = splitTableRow(rows[0]);
    const bodyRows = rows.slice(2);
    const headerHtml = headerCells
      .map((cell) => `<th>${renderInlineMarkdown(cell, options)}</th>`)
      .join("");
    const bodyHtmlRows = bodyRows
      .map((row) => {
        const cells = splitTableRow(row);
        return `<tr>${cells
          .map((cell) => `<td>${renderInlineMarkdown(cell, options)}</td>`)
          .join("")}</tr>`;
      })
      .join("");
    bodyHtml = `<table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtmlRows}</tbody></table>`;
  } else if (block.type === "hr") {
    bodyHtml = "<hr />";
  } else if (block.type === "list") {
    const parsedList = parseListBlock(block.raw);
    const items = parsedList.items;
    const isOrdered = parsedList.ordered;
    const tagName = isOrdered ? "ol" : "ul";
    const itemHtml = items
      .map((item) => {
        const contentHtml = renderListItemLines(item.lines, options);

        if (item.checked !== null) {
          const checked = item.checked ? " checked" : "";
          return `<li class="task-list-item"><input type="checkbox" disabled${checked} /><span class="task-list-copy" data-role="list-item-content">${contentHtml}</span></li>`;
        }

        return `<li><span class="list-item-copy" data-role="list-item-content">${contentHtml}</span></li>`;
      })
      .join("");
    bodyHtml = `<${tagName}>${itemHtml}</${tagName}>`;
  } else if (block.type === "code") {
    const codeLines = block.raw.split("\n");
    const language = codeLines[0].replace(/^```/, "").trim();
    const code = codeLines
      .slice(1, codeLines[codeLines.length - 1] === "```" ? -1 : undefined)
      .join("\n");
    const languageClass = language ? ` class="language-${escapeHtml(language)}"` : "";
    bodyHtml = `<pre><code${languageClass}>${escapeHtml(code)}</code></pre>`;
  } else {
    bodyHtml = `<p>${block.raw
      .split("\n")
      .map((line) => renderInlineMarkdown(line, options))
      .join("<br />")}</p>`;
  }

  return `<article class="md-block md-block--${safeType}">${bodyHtml}</article>`;
}

module.exports = {
  composeMarkdownFromBlocks,
  parseMarkdownToBlocks,
  renderBlockToHtml
};
