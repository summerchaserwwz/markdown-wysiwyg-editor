const vscode = require("vscode");
const {
  MarkdownEditorProvider,
  VIEW_TYPE
} = require("./editor/markdown-editor-provider.cjs");

/**
 * 扩展激活入口。
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(
      VIEW_TYPE,
      new MarkdownEditorProvider(context),
      {
        supportsMultipleEditorsPerDocument: false,
        webviewOptions: {
          retainContextWhenHidden: true
        }
      }
    )
  );
}

/**
 * 当前扩展没有额外的清理逻辑，保留空函数便于后续扩展。
 */
function deactivate() {}

module.exports = {
  activate,
  deactivate
};
