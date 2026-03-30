const test = require("node:test");
const assert = require("node:assert/strict");

const {
  beginContinuousEditing,
  createLivePreviewState,
  receiveDocumentUpdate,
  updateContinuousDraft
} = require("../webview/live-preview-state.cjs");

test("beginContinuousEditing 用目标块内容填充草稿", () => {
  const state = createLivePreviewState({
    documentUri: "file:///demo.md",
    blocks: [
      { id: "block-1", type: "heading", raw: "# 标题", html: "<h1>标题</h1>" },
      { id: "block-2", type: "paragraph", raw: "正文", html: "<p>正文</p>" }
    ]
  });

  const nextState = beginContinuousEditing(state, "block-2");

  assert.equal(nextState.editingBlockId, "block-2");
  assert.equal(nextState.draftRaw, "正文");
  assert.equal(nextState.isDirty, false);
});

test("updateContinuousDraft 标记草稿为脏并准备自动保存", () => {
  const state = beginContinuousEditing(
    createLivePreviewState({
      documentUri: "file:///demo.md",
      blocks: [{ id: "block-2", type: "paragraph", raw: "正文", html: "<p>正文</p>" }]
    }),
    "block-2"
  );

  const nextState = updateContinuousDraft(state, "更新后的正文");

  assert.equal(nextState.draftRaw, "更新后的正文");
  assert.equal(nextState.isDirty, true);
  assert.equal(nextState.pendingApply, false);
});

test("receiveDocumentUpdate 在保存完成后清空编辑态并接收新块内容", () => {
  const savingState = {
    ...beginContinuousEditing(
      createLivePreviewState({
        documentUri: "file:///demo.md",
        blocks: [{ id: "block-2", type: "paragraph", raw: "正文", html: "<p>正文</p>" }]
      }),
      "block-2"
    ),
    draftRaw: "更新后的正文",
    isDirty: true,
    pendingApply: true
  };

  const nextState = receiveDocumentUpdate(savingState, {
    documentUri: "file:///demo.md",
    blocks: [{ id: "block-2", type: "paragraph", raw: "更新后的正文", html: "<p>更新后的正文</p>" }]
  });

  assert.equal(nextState.editingBlockId, null);
  assert.equal(nextState.pendingApply, false);
  assert.equal(nextState.isDirty, false);
  assert.equal(nextState.blocks[0].raw, "更新后的正文");
});
