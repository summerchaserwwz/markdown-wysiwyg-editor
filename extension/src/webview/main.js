const vscode = acquireVsCodeApi();
const persistedViewState = typeof vscode.getState === "function" ? vscode.getState() || {} : {};

/**
 * Webview 端状态。
 * 这里同时维护连续预览模式和 Raw 模式的视图状态，避免在切换时丢失上下文。
 */
const state = {
  documentUri: "",
  markdown: "",
  blocks: [],
  viewMode: persistedViewState.viewMode === "raw" ? "raw" : "preview",
  editingBlockId: null,
  activeOutlineBlockId: String(persistedViewState.activeOutlineBlockId || ""),
  draftRaw: "",
  isDirty: false,
  rawDraft: "",
  rawDirty: false,
  outlineCollapsed: Boolean(persistedViewState.outlineCollapsed),
  pendingApplyType: null,
  pendingViewMode: null,
  pendingJumpBlockId: null,
  pendingFocusRawEditor: false,
  queuedRemoteModel: null,
  statusText: "内容已保持最新状态。"
};

const appElement = document.getElementById("app");
const bootstrapElement = document.getElementById("bootstrap");

if (bootstrapElement?.textContent) {
  try {
    const bootstrap = JSON.parse(bootstrapElement.textContent);
    state.documentUri = String(bootstrap.documentUri || "");
    state.markdown = String(bootstrap.initialMarkdown || "");
    state.rawDraft = state.markdown;
  } catch (error) {
    console.error("Failed to parse bootstrap payload.", error);
  }
}

/**
 * @param {Event} event
 * @returns {Element | null}
 */
function getEventElement(event) {
  return event.target instanceof Element ? event.target : null;
}

/**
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
 * @param {string|null} blockId
 * @returns {{ id: string, type: string, raw: string, html: string }|undefined}
 */
function findBlock(blockId) {
  return state.blocks.find((block) => block.id === blockId);
}

/**
 * @returns {HTMLElement | null}
 */
function getStatusElement() {
  return appElement?.querySelector(".status-text") ?? null;
}

/**
 * @returns {HTMLElement | null}
 */
function getContentElement() {
  return appElement?.querySelector(".workspace-content") ?? null;
}

/**
 * @returns {HTMLTextAreaElement | null}
 */
function getRawEditorElement() {
  const element = appElement?.querySelector(".raw-editor-textarea");
  return element instanceof HTMLTextAreaElement ? element : null;
}

/**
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
 * 将当前界面的折叠状态持久化到 Webview state。
 */
function persistViewState() {
  if (typeof vscode.setState !== "function") {
    return;
  }

  vscode.setState({
    activeOutlineBlockId: state.activeOutlineBlockId,
    outlineCollapsed: state.outlineCollapsed,
    viewMode: state.viewMode
  });
}

/**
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
 * 同步大纲当前高亮项。
 */
function syncOutlineActiveState() {
  for (const element of appElement?.querySelectorAll(".outline-item") || []) {
    const isActive = element.getAttribute("data-outline-target") === state.activeOutlineBlockId;
    element.classList.toggle("is-active", isActive);
  }
}

/**
 * 将内联 DOM 片段重新序列化为 Markdown。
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
 * 渲染连续预览块列表。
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
 * @returns {string}
 */
function renderMainPaneMarkup() {
  if (state.viewMode === "raw") {
    return `
      <section class="raw-editor-shell">
        <div class="raw-editor-toolbar">
          <div>
            <p class="raw-editor-eyebrow">Raw Markdown</p>
            <h2 class="raw-editor-title">源码视图</h2>
          </div>
          <p class="raw-editor-hint">Ctrl+S 保存，Esc 撤销本次 Raw 修改</p>
        </div>
        <textarea
          class="raw-editor-textarea"
          data-role="raw-editor"
          spellcheck="false"
        >${escapeHtml(state.rawDraft)}</textarea>
      </section>
    `;
  }

  return `<section class="workspace-content"></section>`;
}

/**
 * @returns {string}
 */
function getViewToggleLabel() {
  return state.viewMode === "raw" ? "切到渲染" : "切到 Raw";
}

/**
 * 渲染整个页面骨架。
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
          <div class="workspace-action-group">
            <button
              type="button"
              class="workspace-action-button"
              data-action="toggle-view-mode"
              aria-pressed="${state.viewMode === "raw" ? "true" : "false"}"
            >
              ${getViewToggleLabel()}
            </button>
            <button
              type="button"
              class="workspace-action-button"
              data-action="toggle-outline"
              aria-expanded="${state.outlineCollapsed ? "false" : "true"}"
            >
              ${state.outlineCollapsed ? "展开大纲" : "收起大纲"}
            </button>
          </div>
          <p class="status-text">${escapeHtml(state.statusText)}</p>
        </div>
      </header>
      <div class="workspace-layout">
        <main class="workspace-main">
          ${renderMainPaneMarkup()}
        </main>
        <aside class="outline-sidebar" aria-label="侧边大纲">
          <div class="outline-panel">
            <div class="outline-panel-header">
              <span>文档大纲</span>
              <button
                type="button"
                class="workspace-action-button workspace-action-button--panel"
                data-action="toggle-outline"
                aria-expanded="${state.outlineCollapsed ? "false" : "true"}"
              >
                ${state.outlineCollapsed ? "展开" : "收起"}
              </button>
            </div>
            <div class="outline-panel-body">
              ${renderOutlineMarkup()}
            </div>
            <div class="outline-collapsed-handle">
              <button
                type="button"
                class="outline-rail-button"
                data-action="toggle-outline"
                aria-expanded="${state.outlineCollapsed ? "false" : "true"}"
              >
                大纲
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  if (state.viewMode === "preview") {
    renderBlocks();
  }

  syncOutlineActiveState();
  runPostRenderEffects();
}

/**
 * 处理渲染完成后的聚焦和跳转效果。
 */
function runPostRenderEffects() {
  if (state.viewMode === "raw" && state.pendingFocusRawEditor) {
    state.pendingFocusRawEditor = false;
    const rawEditor = getRawEditorElement();
    if (rawEditor) {
      rawEditor.focus();
      rawEditor.selectionStart = rawEditor.value.length;
      rawEditor.selectionEnd = rawEditor.value.length;
    }
  }

  if (state.viewMode === "preview" && state.pendingJumpBlockId) {
    const blockId = state.pendingJumpBlockId;
    state.pendingJumpBlockId = null;
    window.requestAnimationFrame(() => {
      scrollToPreviewBlock(blockId);
    });
  }
}

/**
 * 清空预览模式下的编辑态，防止切视图后残留脏状态。
 */
function clearPreviewEditingState() {
  state.editingBlockId = null;
  state.draftRaw = "";
  state.isDirty = false;

  for (const blockElement of appElement?.querySelectorAll(".preview-block.is-editing") || []) {
    blockElement.classList.remove("is-editing");
  }
}

/**
 * 让 Raw 编辑器回到已保存状态。
 */
function clearRawEditingState() {
  state.rawDraft = state.markdown;
  state.rawDirty = false;
}

/**
 * @param {string} blockId
 */
function beginEditing(blockId) {
  if (state.pendingApplyType) {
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
 * @param {HTMLTextAreaElement} textarea
 */
function syncRawDraftFromTextarea(textarea) {
  state.rawDraft = String(textarea.value || "").replace(/\r\n?/g, "\n");
  state.rawDirty = state.rawDraft !== state.markdown;
}

/**
 * @param {"preview"|"raw"|null} [nextViewMode]
 */
function flushCurrentDraft(nextViewMode = null) {
  if (!state.editingBlockId || !state.isDirty || state.pendingApplyType) {
    return;
  }

  state.pendingApplyType = "block";
  state.pendingViewMode = nextViewMode;
  setStatusText(
    nextViewMode === "raw"
      ? "正在保存当前块，并切换到 Raw 视图..."
      : "正在自动回写 Markdown 文档..."
  );
  vscode.postMessage({
    type: "block:apply",
    blockId: state.editingBlockId,
    raw: state.draftRaw
  });
}

/**
 * @param {"preview"|"raw"|null} [nextViewMode]
 */
function flushRawDraft(nextViewMode = null) {
  if (state.pendingApplyType) {
    return;
  }

  const nextMarkdown = String(state.rawDraft || "").replace(/\r\n?/g, "\n");

  if (nextMarkdown === state.markdown) {
    clearRawEditingState();

    if (nextViewMode && nextViewMode !== state.viewMode) {
      state.viewMode = nextViewMode;
      if (nextViewMode === "raw") {
        state.pendingFocusRawEditor = true;
      }
      persistViewState();
      renderShell();
      setStatusText(
        nextViewMode === "preview" ? "已切换到渲染版，可直接原位编辑。" : "已切换到 Raw Markdown 视图。"
      );
    }
    return;
  }

  state.pendingApplyType = "document";
  state.pendingViewMode = nextViewMode;
  setStatusText(
    nextViewMode === "preview"
      ? "正在保存 Raw Markdown，并切回渲染版..."
      : "正在保存 Raw Markdown..."
  );
  vscode.postMessage({
    type: "document:apply",
    markdown: nextMarkdown
  });
}

/**
 * @param {"preview"|"raw"} nextViewMode
 */
function requestViewMode(nextViewMode) {
  if (state.pendingApplyType) {
    state.pendingViewMode = nextViewMode;
    setStatusText(
      state.pendingApplyType === "document"
        ? `正在保存 Raw Markdown，稍后切到${nextViewMode === "raw" ? " Raw" : "渲染"}视图...`
        : `正在保存当前块，稍后切到${nextViewMode === "raw" ? " Raw" : "渲染"}视图...`
    );
    return;
  }

  if (nextViewMode === state.viewMode) {
    return;
  }

  if (nextViewMode === "raw") {
    const editingBlockElement = state.editingBlockId
      ? appElement?.querySelector(`.preview-block[data-block-id="${state.editingBlockId}"]`)
      : null;

    if (editingBlockElement instanceof HTMLElement) {
      syncDraftFromBlock(editingBlockElement);
      if (state.isDirty) {
        flushCurrentDraft("raw");
        return;
      }
    }

    clearPreviewEditingState();
    state.viewMode = "raw";
    clearRawEditingState();
    state.pendingFocusRawEditor = true;
    persistViewState();
    renderShell();
    setStatusText("已切换到 Raw Markdown 视图。");
    return;
  }

  const rawEditor = getRawEditorElement();
  if (rawEditor) {
    syncRawDraftFromTextarea(rawEditor);
  }

  if (state.rawDirty) {
    flushRawDraft("preview");
    return;
  }

  clearRawEditingState();
  state.viewMode = "preview";
  persistViewState();
  renderShell();
  setStatusText("已切换到渲染版，可继续原位编辑。");
}

/**
 * @param {{ documentUri: string, markdown?: string, blocks: Array<{ id: string, type: string, raw: string, html: string }> }} model
 */
function applyRemoteModel(model) {
  state.documentUri = model.documentUri || state.documentUri;
  state.markdown = typeof model.markdown === "string" ? model.markdown : state.markdown;
  state.blocks = Array.isArray(model.blocks) ? model.blocks : [];

  if (!state.rawDirty) {
    state.rawDraft = state.markdown;
  }

  renderShell();
}

/**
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
 * @param {string} blockId
 */
function scrollToPreviewBlock(blockId) {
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

/**
 * @param {string} blockId
 */
function jumpToBlock(blockId) {
  if (state.viewMode === "raw") {
    state.pendingJumpBlockId = blockId;
    requestViewMode("preview");
    return;
  }

  scrollToPreviewBlock(blockId);
}

/**
 * 完成本地保存请求后的状态清理。
 * @returns {"block"|"document"|null}
 */
function completePendingApply() {
  const applyType = state.pendingApplyType;
  const nextViewMode = state.pendingViewMode;

  state.pendingApplyType = null;
  state.pendingViewMode = null;
  clearPreviewEditingState();

  if (applyType === "document") {
    clearRawEditingState();
  }

  if (nextViewMode && nextViewMode !== state.viewMode) {
    state.viewMode = nextViewMode;

    if (nextViewMode === "raw") {
      clearRawEditingState();
      state.pendingFocusRawEditor = true;
    }

    persistViewState();
    renderShell();
    return applyType;
  }

  if (applyType === "document" && state.viewMode === "raw") {
    renderShell();
  }

  return applyType;
}

appElement?.addEventListener("click", (event) => {
  const target = getEventElement(event);
  if (!target) {
    return;
  }

  const actionElement = target.closest("[data-action]");
  if (actionElement instanceof HTMLElement) {
    const action = actionElement.dataset.action || "";

    if (action === "toggle-outline") {
      event.preventDefault();
      state.outlineCollapsed = !state.outlineCollapsed;
      persistViewState();
      renderShell();
      return;
    }

    if (action === "toggle-view-mode") {
      event.preventDefault();
      requestViewMode(state.viewMode === "raw" ? "preview" : "raw");
      return;
    }
  }

  const outlineTarget = target.closest("[data-outline-target]");
  if (outlineTarget instanceof HTMLElement) {
    event.preventDefault();
    jumpToBlock(outlineTarget.dataset.outlineTarget || "");
    return;
  }

  const linkElement = target.closest("a");
  if (linkElement) {
    event.preventDefault();
  }
});

appElement?.addEventListener("focusin", (event) => {
  const target = getEventElement(event);
  if (!target) {
    return;
  }

  if (target.classList.contains("raw-editor-textarea")) {
    setStatusText("正在编辑 Raw Markdown，离开编辑框后会自动保存。");
    return;
  }

  const blockElement = target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  beginEditing(blockElement.dataset.blockId || "");
  blockElement.classList.add("is-editing");
});

appElement?.addEventListener("input", (event) => {
  const target = getEventElement(event);
  if (!target) {
    return;
  }

  if (target.classList.contains("raw-editor-textarea")) {
    const rawEditor = getRawEditorElement();
    if (!rawEditor) {
      return;
    }

    syncRawDraftFromTextarea(rawEditor);
    setStatusText("Raw Markdown 已修改，离开编辑框后会自动保存。");
    return;
  }

  const blockElement = target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  syncDraftFromBlock(blockElement);
  setStatusText("检测到变更，离开当前块后会自动保存。");
});

appElement?.addEventListener("keydown", (event) => {
  const target = getEventElement(event);
  if (!target) {
    return;
  }

  if (target.classList.contains("raw-editor-textarea")) {
    const rawEditor = getRawEditorElement();
    if (!rawEditor) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      rawEditor.value = state.markdown;
      clearRawEditingState();
      setStatusText("已撤销 Raw 模式中的未保存修改。");
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      syncRawDraftFromTextarea(rawEditor);
      flushRawDraft();
    }
    return;
  }

  const blockElement = target.closest(".preview-block[data-block-id]");
  if (!(blockElement instanceof HTMLElement)) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    revertBlockToRemote(blockElement.dataset.blockId || "");
    clearPreviewEditingState();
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
  const target = getEventElement(event);
  if (!target) {
    return;
  }

  if (target.classList.contains("raw-editor-textarea")) {
    window.setTimeout(() => {
      const rawEditor = getRawEditorElement();
      if (!rawEditor || rawEditor === document.activeElement) {
        return;
      }

      syncRawDraftFromTextarea(rawEditor);

      if (state.rawDirty) {
        flushRawDraft();
        return;
      }

      setStatusText("Raw Markdown 已保持最新状态。");
    }, 0);
    return;
  }

  const blockElement = target.closest(".preview-block[data-block-id]");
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

    clearPreviewEditingState();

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

  const rawEditor = getRawEditorElement();
  const hasActiveEditSession =
    (state.viewMode === "preview" && state.editingBlockId) ||
    (state.viewMode === "raw" && (state.rawDirty || rawEditor === document.activeElement));

  if (hasActiveEditSession && !state.pendingApplyType) {
    state.queuedRemoteModel = message;
    setStatusText("检测到外部更新，将在当前修改保存后自动刷新。");
    return;
  }

  applyRemoteModel(message);

  if (state.pendingApplyType) {
    const applyType = completePendingApply();

    if (state.queuedRemoteModel) {
      const queuedModel = state.queuedRemoteModel;
      state.queuedRemoteModel = null;
      applyRemoteModel(queuedModel);
      setStatusText("已同步你的修改，并应用后续外部更新。");
      return;
    }

    setStatusText(applyType === "document" ? "Raw Markdown 已保存。" : "已自动同步到 Markdown 文档。");
    return;
  }

  setStatusText("已接收最新文档内容。");
});

renderShell();
vscode.postMessage({ type: "ready" });
