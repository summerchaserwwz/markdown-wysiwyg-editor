const vscode = acquireVsCodeApi();
const persistedViewState = typeof vscode.getState === "function" ? vscode.getState() || {} : {};

/**
 * Webview 端状态。
 * 整页文档渲染由宿主提供块结构，前端负责连续编辑和自动回写。
 */
const state = {
  documentUri: "",
  blocks: [],
  editingBlockId: null,
  activeOutlineBlockId: String(persistedViewState.activeOutlineBlockId || ""),
  draftRaw: "",
  isDirty: false,
  outlineCollapsed: Boolean(persistedViewState.outlineCollapsed),
  pendingApply: false,
  queuedRemoteModel: null,
  statusText: "单击任意文本即可直接编辑，离开当前位置后自动保存到 Markdown。"
};

const appElement = document.getElementById("app");
const bootstrapElement = document.getElementById("bootstrap");

if (bootstrapElement?.textContent) {
  try {
    const bootstrap = JSON.parse(bootstrapElement.textContent);
    state.documentUri = String(bootstrap.documentUri || "");
  } catch (error) {
    console.error("Failed to parse bootstrap payload.", error);
  }
}

/**
 * 根据 URI 提取文件名，避免在 Webview 里展示过长路径。
 * @param {string} documentUri
 * @returns {string}
 */
function getDocumentLabel(documentUri) {
  if (!documentUri) {
    return "Markdown 文档";
  }

  const normalized = documentUri.replace(/[?#].*$/, "");
  const segments = normalized.split(/[\\/]/);
  const rawLabel = segments[segments.length - 1] || "Markdown 文档";

  try {
    return decodeURIComponent(rawLabel).replace(/\.md$/i, "");
  } catch (error) {
    return rawLabel.replace(/\.md$/i, "");
  }
}

/**
 * 转义文本，避免拼装壳层 HTML 时注入不受控内容。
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
 * 归一化纯文本内容，避免 contenteditable 带入多余空白。
 * @param {string} value
 * @returns {string}
 */
function normalizePlainText(value) {
  return String(value || "")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

/**
 * 获取指定块。
 * @param {string|null} blockId
 * @returns {{ id: string, type: string, raw: string, html: string }|undefined}
 */
function findBlock(blockId) {
  return state.blocks.find((block) => block.id === blockId);
}

/**
 * 获取界面中的状态文案节点。
 * @returns {HTMLElement | null}
 */
function getStatusElement() {
  return appElement?.querySelector(".status-text") ?? null;
}

/**
 * 更新顶部状态文案，但不强制重绘整个页面。
 * @param {string} text
 */
function setStatusText(text) {
  state.statusText = text;
  const statusElement = getStatusElement();
  if (statusElement) {
    statusElement.textContent = text;
  }
}

/**
 * 获取文档内容区域。
 * @returns {HTMLElement | null}
 */
function getContentElement() {
  return appElement?.querySelector(".workspace-content") ?? null;
}

/**
 * 将当前界面的折叠状态持久化到 Webview state。
 */
function persistViewState() {
  if (typeof vscode.setState !== "function") {
    return;
  }

  vscode.setState({
    activeOutlineBlockId: state.activeOutlineBlockId,
    outlineCollapsed: state.outlineCollapsed
  });
}

/**
 * 提取标题列表，供侧边大纲使用。
 * @returns {Array<{ id: string, level: number, label: string }>}
 */
function getOutlineItems() {
  return state.blocks
    .filter((block) => block.type === "heading")
    .map((block) => {
      const match = block.raw.match(/^(#{1,6})\s+(.*)$/);
      const level = match ? match[1].length : 1;
      const label = normalizePlainText(stripInlineMarkdown(match ? match[2] : block.raw)) || "未命名标题";

      return {
        id: block.id,
        level,
        label
      };
    });
}

/**
 * 移除标题文案里的常见 Markdown 标记，得到更干净的大纲文本。
 * @param {string} source
 * @returns {string}
 */
function stripInlineMarkdown(source) {
  return String(source || "")
    .replace(/!\[\[([^\]]+)\]\]/g, "$1")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/==([^=]+)==/g, "$1");
}

/**
 * 渲染侧边大纲 HTML。
 * @returns {string}
 */
function renderOutlineMarkup() {
  const outlineItems = getOutlineItems();

  if (outlineItems.length === 0) {
    return `<div class="outline-empty">当前文档还没有标题，写下 # 标题 后这里会自动出现大纲。</div>`;
  }

  return `
    <nav class="outline-nav" aria-label="文档大纲">
      ${outlineItems
        .map((item) => {
          const isActive = item.id === state.activeOutlineBlockId;
          return `
            <button
              type="button"
              class="outline-item outline-item--level-${item.level}${isActive ? " is-active" : ""}"
              data-action="jump-outline"
              data-outline-target="${escapeHtml(item.id)}"
            >
              <span class="outline-item-bullet"></span>
              <span class="outline-item-label">${escapeHtml(item.label)}</span>
            </button>
          `;
        })
        .join("")}
    </nav>
  `;
}

/**
 * 同步大纲当前选中态，不触发整页重绘。
 */
function syncOutlineActiveState() {
  for (const element of appElement?.querySelectorAll(".outline-item") || []) {
    const isActive = element.getAttribute("data-outline-target") === state.activeOutlineBlockId;
    element.classList.toggle("is-active", isActive);
  }
}

/**
 * 将内联 DOM 片段重新序列化为 Markdown。
 * 只覆盖当前扩展已经支持的常见行内语法。
 * @param {Node} node
 * @param {{ inCode?: boolean }} [options]
 * @returns {string}
 */
function serializeInlineNode(node, options = {}) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || "";
  }

  if (!(node instanceof HTMLElement)) {
    return "";
  }

  if (node.tagName === "BR") {
    return "\n";
  }

  if (node.tagName === "INPUT") {
    return "";
  }

  if (node.tagName === "IMG") {
    const alt = node.getAttribute("alt") || "";
    const sourceReference = node.getAttribute("data-source-reference") || node.getAttribute("src") || "";
    const sourceSyntax = node.getAttribute("data-source-syntax") || "markdown-image";

    if (sourceSyntax === "obsidian-embed") {
      return `![[${sourceReference}]]`;
    }

    return `![${alt}](${sourceReference})`;
  }

  const children = Array.from(node.childNodes)
    .map((childNode) => serializeInlineNode(childNode, options))
    .join("");

  if (options.inCode) {
    return children;
  }

  switch (node.tagName) {
    case "STRONG":
    case "B":
      return `**${children}**`;
    case "EM":
    case "I":
      return `*${children}*`;
    case "DEL":
      return `~~${children}~~`;
    case "CODE":
      return `\`${children}\``;
    case "A":
      return `[${children}](${node.getAttribute("href") || ""})`;
    default:
      return children;
  }
}

/**
 * 读取块中可编辑根节点的 Markdown 内容。
 * @param {HTMLElement} blockElement
 * @returns {string}
 */
function serializeBlockElement(blockElement) {
  const blockType = blockElement.dataset.blockType || "paragraph";
  const editableRoot =
    blockElement.querySelector("[data-role='editable-root']") || blockElement.firstElementChild;

  if (!(editableRoot instanceof HTMLElement)) {
    return "";
  }

  if (blockType === "heading") {
    const level = Number(editableRoot.tagName.replace("H", "")) || 1;
    return `${"#".repeat(Math.min(Math.max(level, 1), 6))} ${normalizePlainText(
      serializeInlineNode(editableRoot)
    )}`;
  }

  if (blockType === "blockquote") {
    return normalizePlainText(serializeInlineNode(editableRoot))
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
  }

  if (blockType === "list") {
    const listItems = Array.from(editableRoot.querySelectorAll(":scope > li"));
    const ordered = editableRoot.tagName === "OL";

    return listItems
      .map((item, index) => {
        const checkbox = item.querySelector("input[type='checkbox']");
        const contentTarget =
          item.querySelector("[data-role='list-item-content']") || item.querySelector("span") || item;
        const text = normalizePlainText(serializeInlineNode(contentTarget));

        if (checkbox) {
          return `- [${checkbox.checked ? "x" : " "}] ${text}`;
        }

        return ordered ? `${index + 1}. ${text}` : `- ${text}`;
      })
      .join("\n");
  }

  if (blockType === "code") {
    const codeElement = editableRoot.tagName === "CODE" ? editableRoot : editableRoot.querySelector("code");
    const languageClass = codeElement?.className.match(/language-([\w-]+)/);
    const language = languageClass ? languageClass[1] : "";
    const codeText = normalizePlainText(codeElement?.textContent || editableRoot.textContent || "");
    return `\`\`\`${language}\n${codeText}\n\`\`\``;
  }

  return normalizePlainText(serializeInlineNode(editableRoot));
}

/**
 * 根据块类型将根节点设置为可直接编辑。
 * @param {HTMLElement} wrapper
 * @param {{ type: string }} block
 */
function applyEditableRoot(wrapper, block) {
  const defaultRoot = wrapper.firstElementChild instanceof HTMLElement ? wrapper.firstElementChild : wrapper;
  let editableRoot = defaultRoot;

  if (block.type === "heading") {
    editableRoot = wrapper.querySelector("h1, h2, h3, h4, h5, h6") || defaultRoot;
  } else if (block.type === "paragraph") {
    editableRoot = wrapper.querySelector("p") || defaultRoot;
  } else if (block.type === "blockquote") {
    editableRoot = wrapper.querySelector("blockquote") || defaultRoot;
  } else if (block.type === "list") {
    editableRoot = wrapper.querySelector("ul, ol") || defaultRoot;
  } else if (block.type === "table") {
    editableRoot = wrapper.querySelector("table") || defaultRoot;
  }

  if (block.type === "code") {
    editableRoot = wrapper.querySelector("code") || defaultRoot;
  }

  editableRoot.dataset.role = "editable-root";
  editableRoot.setAttribute("contenteditable", "true");
  editableRoot.setAttribute("spellcheck", "false");

  if (block.type === "code") {
    editableRoot.classList.add("editable-code-root");
  }
}

/**
 * 渲染单个块。
 * @param {{ id: string, type: string, raw: string, html: string }} block
 * @returns {HTMLElement}
 */
function renderBlock(block) {
  const wrapper = document.createElement("section");
  wrapper.className = "preview-block";
  wrapper.dataset.blockId = block.id;
  wrapper.dataset.blockType = block.type;
  wrapper.innerHTML = block.html;
  applyEditableRoot(wrapper, block);
  return wrapper;
}

/**
 * 刷新文档块区域。
 */
function renderBlocks() {
  const contentElement = getContentElement();
  if (!contentElement) {
    return;
  }

  contentElement.innerHTML = "";

  if (!state.blocks.length) {
    const emptyState = document.createElement("section");
    emptyState.className = "empty-state";
    emptyState.innerHTML = `
      <h2>文档为空</h2>
      <p>当前 Markdown 没有可渲染内容，先写入一点内容再回来即可。</p>
    `;
    contentElement.append(emptyState);
    return;
  }

  for (const block of state.blocks) {
    contentElement.append(renderBlock(block));
  }
}

/**
 * 渲染整个界面壳层。
 */
function renderShell() {
  if (!appElement) {
    return;
  }

  appElement.innerHTML = `
    <div class="workspace-shell${state.outlineCollapsed ? " is-outline-collapsed" : ""}">
      <header class="workspace-header">
        <div>
          <p class="eyebrow">Markdown Continuous Live Preview</p>
          <h1>${escapeHtml(getDocumentLabel(state.documentUri))}</h1>
        </div>
        <div class="workspace-header-actions">
          <button
            type="button"
            class="outline-toggle"
            data-action="toggle-outline"
            aria-expanded="${state.outlineCollapsed ? "false" : "true"}"
          >
            ${state.outlineCollapsed ? "展开大纲" : "收起大纲"}
          </button>
          <p class="status-text">${escapeHtml(state.statusText)}</p>
        </div>
      </header>
      <div class="workspace-layout">
        <main class="workspace-main">
          <section class="workspace-content"></section>
        </main>
        <aside class="outline-sidebar" aria-label="侧边大纲">
          <div class="outline-panel">
            <div class="outline-panel-header">
              <span>文档大纲</span>
              <button
                type="button"
                class="outline-toggle outline-toggle--panel"
                data-action="toggle-outline"
                aria-expanded="${state.outlineCollapsed ? "false" : "true"}"
              >
                ${state.outlineCollapsed ? "展开" : "收起"}
              </button>
            </div>
            <div class="outline-panel-body">
              ${renderOutlineMarkup()}
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  renderBlocks();
}

/**
 * 在用户开始编辑某个块时更新状态。
 * @param {string} blockId
 */
function beginEditing(blockId) {
  if (state.pendingApply) {
    return;
  }

  const block = findBlock(blockId);
  if (!block) {
    return;
  }

  state.editingBlockId = blockId;
  if (block.type === "heading") {
    state.activeOutlineBlockId = blockId;
    persistViewState();
    syncOutlineActiveState();
  }
  state.draftRaw = block.raw;
  state.isDirty = false;
  setStatusText("正在原位编辑，离开当前块后会自动保存。");
}

/**
 * 根据当前块 DOM 更新草稿状态。
 * @param {HTMLElement} blockElement
 */
function syncDraftFromBlock(blockElement) {
  const blockId = blockElement.dataset.blockId || "";
  const originalBlock = findBlock(blockId);
  if (!originalBlock) {
    return;
  }

  state.editingBlockId = blockId;
  state.draftRaw = serializeBlockElement(blockElement);
  state.isDirty = state.draftRaw !== originalBlock.raw;
}

/**
 * 请求宿主回写当前编辑块。
 */
function flushCurrentDraft() {
  if (!state.editingBlockId || !state.isDirty || state.pendingApply) {
    return;
  }

  state.pendingApply = true;
  setStatusText("正在自动回写 Markdown 文档...");
  vscode.postMessage({
    type: "block:apply",
    blockId: state.editingBlockId,
    raw: state.draftRaw
  });
}

/**
 * 应用宿主发来的最新模型。
 * @param {{ documentUri: string, blocks: Array<{ id: string, type: string, raw: string, html: string }> }} model
 */
function applyRemoteModel(model) {
  state.documentUri = model.documentUri || state.documentUri;
  state.blocks = Array.isArray(model.blocks) ? model.blocks : [];
  renderShell();
}

/**
 * 将当前块重置回最近一次宿主确认的内容。
 * @param {string} blockId
 */
function revertBlockToRemote(blockId) {
  const block = findBlock(blockId);
  if (!block) {
    return;
  }

  const blockElement = appElement?.querySelector(`[data-block-id="${blockId}"]`);
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  blockElement.innerHTML = block.html;
  applyEditableRoot(blockElement, block);
}

/**
 * 跳转到指定块，并同步大纲选中状态。
 * @param {string} blockId
 */
function jumpToBlock(blockId) {
  const blockElement = appElement?.querySelector(`.preview-block[data-block-id="${blockId}"]`);
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  state.activeOutlineBlockId = blockId;
  persistViewState();
  blockElement.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  syncOutlineActiveState();
}

appElement?.addEventListener("click", (event) => {
  const actionElement = event.target.closest("[data-action='toggle-outline']");
  if (actionElement) {
    event.preventDefault();
    state.outlineCollapsed = !state.outlineCollapsed;
    persistViewState();
    renderShell();
    return;
  }

  const outlineTarget = event.target.closest("[data-outline-target]");
  if (outlineTarget instanceof HTMLElement) {
    event.preventDefault();
    jumpToBlock(outlineTarget.dataset.outlineTarget || "");
    return;
  }

  const linkElement = event.target.closest("a");
  if (linkElement) {
    event.preventDefault();
  }
});

appElement?.addEventListener("focusin", (event) => {
  const blockElement = event.target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  beginEditing(blockElement.dataset.blockId || "");
  blockElement.classList.add("is-editing");
});

appElement?.addEventListener("input", (event) => {
  const blockElement = event.target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  syncDraftFromBlock(blockElement);
  setStatusText("检测到变更，离开当前块后会自动保存。");
});

appElement?.addEventListener("keydown", (event) => {
  const blockElement = event.target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    revertBlockToRemote(blockElement.dataset.blockId || "");
    state.editingBlockId = null;
    state.draftRaw = "";
    state.isDirty = false;
    blockElement.classList.remove("is-editing");
    setStatusText("已撤销当前块的未保存修改。");
    return;
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    syncDraftFromBlock(blockElement);
    flushCurrentDraft();
  }
});

appElement?.addEventListener("focusout", (event) => {
  const blockElement = event.target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  window.setTimeout(() => {
    if (blockElement.contains(document.activeElement)) {
      return;
    }

    blockElement.classList.remove("is-editing");
    syncDraftFromBlock(blockElement);

    if (state.isDirty) {
      flushCurrentDraft();
      return;
    }

    state.editingBlockId = null;
    state.draftRaw = "";
    state.isDirty = false;

    if (state.queuedRemoteModel) {
      const queuedModel = state.queuedRemoteModel;
      state.queuedRemoteModel = null;
      applyRemoteModel(queuedModel);
      setStatusText("已应用外部更新。");
      return;
    }

    setStatusText("内容已保持最新状态。");
  }, 0);
});

window.addEventListener("message", (event) => {
  const message = event.data;
  if (!message || message.type !== "document:update") {
    return;
  }

  if (state.editingBlockId && !state.pendingApply) {
    state.queuedRemoteModel = message;
    setStatusText("检测到外部更新，将在你离开当前块后自动刷新。");
    return;
  }

  applyRemoteModel(message);

  if (state.pendingApply) {
    state.pendingApply = false;
    state.editingBlockId = null;
    state.draftRaw = "";
    state.isDirty = false;

    if (state.queuedRemoteModel) {
      const queuedModel = state.queuedRemoteModel;
      state.queuedRemoteModel = null;
      applyRemoteModel(queuedModel);
      setStatusText("已同步你的修改，并应用后续外部更新。");
      return;
    }

    setStatusText("已自动同步到 Markdown 文档。");
    return;
  }

  setStatusText("已接收最新文档内容。");
});

renderShell();
vscode.postMessage({ type: "ready" });
