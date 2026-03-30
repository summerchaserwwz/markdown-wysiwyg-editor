/**
 * 创建连续 Live Preview 的初始状态。
 * @param {{
 *   documentUri: string,
 *   blocks: Array<{ id: string, type: string, raw: string, html: string }>
 * }} model
 * @returns {{
 *   documentUri: string,
 *   blocks: Array<{ id: string, type: string, raw: string, html: string }>,
 *   editingBlockId: string | null,
 *   draftRaw: string,
 *   isDirty: boolean,
 *   pendingApply: boolean
 * }}
 */
function createLivePreviewState(model) {
  return {
    documentUri: model.documentUri || "",
    blocks: Array.isArray(model.blocks) ? model.blocks : [],
    editingBlockId: null,
    draftRaw: "",
    isDirty: false,
    pendingApply: false
  };
}

/**
 * 进入某个块的连续编辑状态。
 * @param {ReturnType<typeof createLivePreviewState>} state
 * @param {string} blockId
 * @returns {ReturnType<typeof createLivePreviewState>}
 */
function beginContinuousEditing(state, blockId) {
  const targetBlock = state.blocks.find((block) => block.id === blockId);
  if (!targetBlock) {
    return state;
  }

  return {
    ...state,
    editingBlockId: blockId,
    draftRaw: targetBlock.raw,
    isDirty: false,
    pendingApply: false
  };
}

/**
 * 更新当前编辑块的草稿。
 * @param {ReturnType<typeof createLivePreviewState>} state
 * @param {string} draftRaw
 * @returns {ReturnType<typeof createLivePreviewState>}
 */
function updateContinuousDraft(state, draftRaw) {
  return {
    ...state,
    draftRaw,
    isDirty: state.editingBlockId !== null && draftRaw !== "",
    pendingApply: false
  };
}

/**
 * 标记当前草稿已进入应用阶段。
 * @param {ReturnType<typeof createLivePreviewState>} state
 * @returns {ReturnType<typeof createLivePreviewState>}
 */
function markContinuousApplyPending(state) {
  return {
    ...state,
    pendingApply: true
  };
}

/**
 * 接收宿主发回的最新文档块。
 * 若当前处于保存完成回流阶段，则清空编辑态。
 * @param {ReturnType<typeof createLivePreviewState>} state
 * @param {{
 *   documentUri: string,
 *   blocks: Array<{ id: string, type: string, raw: string, html: string }>
 * }} model
 * @returns {ReturnType<typeof createLivePreviewState>}
 */
function receiveDocumentUpdate(state, model) {
  const nextState = {
    ...state,
    documentUri: model.documentUri || state.documentUri,
    blocks: Array.isArray(model.blocks) ? model.blocks : state.blocks
  };

  if (!state.pendingApply) {
    return nextState;
  }

  return {
    ...nextState,
    editingBlockId: null,
    draftRaw: "",
    isDirty: false,
    pendingApply: false
  };
}

module.exports = {
  beginContinuousEditing,
  createLivePreviewState,
  markContinuousApplyPending,
  receiveDocumentUpdate,
  updateContinuousDraft
};
