const vscode = require("vscode");
const { existsSync } = require("node:fs");
const path = require("node:path");

/**
 * 提取 Markdown 中出现的图片引用。
 * 支持标准 Markdown 图片与 Obsidian 的 ![[...]] 嵌入写法。
 * @param {string} markdown
 * @returns {Array<{ syntax: "markdown-image" | "obsidian-embed", reference: string }>}
 */
function collectImageReferences(markdown) {
  const source = String(markdown || "");
  const references = new Map();
  const markdownImagePattern = /!\[[^\]]*\]\(([^)]+)\)/g;
  const obsidianEmbedPattern = /!\[\[([^\]]+)\]\]/g;
  let match = null;

  while ((match = markdownImagePattern.exec(source)) !== null) {
    const reference = String(match[1] || "").trim();
    if (reference) {
      references.set(`markdown-image:${reference}`, {
        syntax: "markdown-image",
        reference
      });
    }
  }

  while ((match = obsidianEmbedPattern.exec(source)) !== null) {
    const reference = normalizeObsidianEmbedReference(match[1]);
    if (reference) {
      references.set(`obsidian-embed:${reference}`, {
        syntax: "obsidian-embed",
        reference
      });
    }
  }

  return Array.from(references.values());
}

/**
 * 去掉 Obsidian 嵌入路径上的尺寸、别名和标题锚点。
 * @param {string} reference
 * @returns {string}
 */
function normalizeObsidianEmbedReference(reference) {
  return String(reference || "")
    .split("|")[0]
    .split("#")[0]
    .trim();
}

/**
 * 为 Webview 收集允许访问的本地资源根目录。
 * @param {vscode.Uri} webviewRoot
 * @param {vscode.TextDocument} document
 * @returns {vscode.Uri[]}
 */
function collectLocalResourceRoots(webviewRoot, document) {
  const uniqueRoots = new Map();
  const documentDirectory = vscode.Uri.file(path.dirname(document.uri.fsPath));

  uniqueRoots.set(webviewRoot.toString(), webviewRoot);
  uniqueRoots.set(documentDirectory.toString(), documentDirectory);

  for (const folder of vscode.workspace.workspaceFolders || []) {
    uniqueRoots.set(folder.uri.toString(), folder.uri);
  }

  return Array.from(uniqueRoots.values());
}

/**
 * 批量构建图片引用到 Webview URL 的映射。
 * @param {{
 *   markdown: string;
 *   document: vscode.TextDocument;
 *   webview: vscode.Webview;
 * }} options
 * @returns {Promise<Map<string, string>>}
 */
async function buildImageSourceMap(options) {
  const imageSourceMap = new Map();
  const references = collectImageReferences(options.markdown);

  for (const item of references) {
    const resolvedSource = await resolveImageReference({
      document: options.document,
      webview: options.webview,
      reference: item.reference
    });

    if (resolvedSource) {
      imageSourceMap.set(`${item.syntax}:${item.reference}`, resolvedSource);
    }
  }

  return imageSourceMap;
}

/**
 * 将图片引用解析成 Webview 可加载的地址。
 * 解析顺序：远程地址 -> file URI / 绝对路径 -> 文档相对路径 -> 工作区 basename 搜索。
 * @param {{
 *   document: vscode.TextDocument;
 *   webview: vscode.Webview;
 *   reference: string;
 * }} options
 * @returns {Promise<string | null>}
 */
async function resolveImageReference(options) {
  const reference = String(options.reference || "").trim();
  const documentDirectory = path.dirname(options.document.uri.fsPath);

  if (!reference) {
    return null;
  }

  if (/^(?:https?:|data:)/i.test(reference)) {
    return reference;
  }

  if (/^file:/i.test(reference)) {
    const fileUri = vscode.Uri.parse(reference);
    return existsSync(fileUri.fsPath) ? options.webview.asWebviewUri(fileUri).toString() : null;
  }

  if (/^[A-Za-z]:[\\/]/.test(reference) || /^\\\\/.test(reference)) {
    const absoluteUri = vscode.Uri.file(reference);
    return existsSync(absoluteUri.fsPath)
      ? options.webview.asWebviewUri(absoluteUri).toString()
      : null;
  }

  /** @type {vscode.Uri[]} */
  const candidateUris = [vscode.Uri.file(path.resolve(documentDirectory, reference))];

  for (const folder of vscode.workspace.workspaceFolders || []) {
    candidateUris.push(vscode.Uri.file(path.resolve(folder.uri.fsPath, reference)));
  }

  for (const candidateUri of candidateUris) {
    if (existsSync(candidateUri.fsPath)) {
      return options.webview.asWebviewUri(candidateUri).toString();
    }
  }

  const fileName = path.basename(reference);
  const workspaceFolders = vscode.workspace.workspaceFolders || [];
  if (!fileName || workspaceFolders.length === 0) {
    return null;
  }

  const matches = await vscode.workspace.findFiles(
    `**/${fileName}`,
    "**/{.git,node_modules}/**",
    50
  );
  const rankedMatches = matches
    .filter((uri) => path.basename(uri.fsPath).toLowerCase() === fileName.toLowerCase())
    .sort((leftUri, rightUri) =>
      scoreMatch(leftUri.fsPath, documentDirectory) - scoreMatch(rightUri.fsPath, documentDirectory)
    );

  if (rankedMatches.length === 0) {
    return null;
  }

  return options.webview.asWebviewUri(rankedMatches[0]).toString();
}

/**
 * 计算命中文件与当前文档目录的距离。
 * 同目录命中优先，其次倾向路径层级更浅的结果。
 * @param {string} candidatePath
 * @param {string} documentDirectory
 * @returns {number}
 */
function scoreMatch(candidatePath, documentDirectory) {
  const relativePath = path.relative(documentDirectory, candidatePath);
  const segments = relativePath.split(/[\\/]/).filter(Boolean);
  const outsideDirectoryPenalty = relativePath.startsWith("..") ? 100 : 0;

  return outsideDirectoryPenalty + segments.length;
}

module.exports = {
  buildImageSourceMap,
  collectImageReferences,
  collectLocalResourceRoots,
  normalizeObsidianEmbedReference
};
