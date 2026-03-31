const vscode = require("vscode");
const { buildWebviewHtml } = require("./webview-html.cjs");
const { applyBlockEdit, applyDocumentEdit, createPreviewModel } = require("./document-model.cjs");
const { buildImageSourceMap, collectLocalResourceRoots } = require("./resource-resolver.cjs");

const VIEW_TYPE = "mdWysiwyg.editor";

/**
 * Markdown 自定义编辑器提供者。
 * 负责文档与 Webview 之间的状态同步，不在这里承担渲染细节。
 */
class MarkdownEditorProvider {
  /**
   * @param {vscode.ExtensionContext} context
   */
  constructor(context) {
    this.context = context;
  }

  /**
   * 构建并挂载自定义编辑器。
   * @param {vscode.TextDocument} document
   * @param {vscode.WebviewPanel} webviewPanel
   * @returns {Promise<void>}
   */
  async resolveCustomTextEditor(document, webviewPanel) {
    const webviewRoot = vscode.Uri.joinPath(this.context.extensionUri, "src", "webview");
    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: collectLocalResourceRoots(webviewRoot, document)
    };

    const styleUri = webviewPanel.webview.asWebviewUri(
      vscode.Uri.joinPath(webviewRoot, "styles.css")
    );
    const scriptUri = webviewPanel.webview.asWebviewUri(
      vscode.Uri.joinPath(webviewRoot, "main.js")
    );

    webviewPanel.webview.html = buildWebviewHtml({
      cspSource: webviewPanel.webview.cspSource,
      styleUri: styleUri.toString(),
      scriptUri: scriptUri.toString(),
      initialMarkdown: document.getText(),
      documentUri: document.uri.toString()
    });

    let renderSequence = 0;
    const postDocumentModel = async () => {
      const currentSequence = ++renderSequence;
      const markdown = document.getText();
      const imageSourceMap = await buildImageSourceMap({
        markdown,
        document,
        webview: webviewPanel.webview
      });
      const model = createPreviewModel(markdown, {
        resolveAssetUrl(reference, syntax) {
          return imageSourceMap.get(`${syntax}:${reference}`) || null;
        }
      });

      if (currentSequence !== renderSequence) {
        return;
      }

      webviewPanel.webview.postMessage({
        type: "document:update",
        documentUri: document.uri.toString(),
        markdown: model.markdown,
        blocks: model.blocks
      });
    };

    const changeDocumentSubscription = vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.toString() !== document.uri.toString()) {
        return;
      }

      postDocumentModel();
    });

    const messageSubscription = webviewPanel.webview.onDidReceiveMessage(async (message) => {
      if (!message || typeof message.type !== "string") {
        return;
      }

      if (message.type === "ready") {
        await postDocumentModel();
        return;
      }

      if (message.type === "block:apply") {
        await this.applyBlockEdit(document, message);
        return;
      }

      if (message.type === "document:apply") {
        await this.applyDocumentEdit(document, message);
      }
    });

    webviewPanel.onDidDispose(() => {
      changeDocumentSubscription.dispose();
      messageSubscription.dispose();
    });
  }

  /**
   * 将单块修改映射回整篇 Markdown 文档。
   * @param {vscode.TextDocument} document
   * @param {{ blockId?: string, raw?: string }} message
   * @returns {Promise<void>}
   */
  async applyBlockEdit(document, message) {
    if (typeof message.blockId !== "string" || typeof message.raw !== "string") {
      return;
    }

    const currentText = document.getText();
    const nextText = applyBlockEdit(
      currentText,
      message.blockId,
      message.raw.replace(/\r\n?/g, "\n")
    );

    if (nextText === currentText) {
      return;
    }

    const fullRange = new vscode.Range(
      document.positionAt(0),
      document.positionAt(currentText.length)
    );
    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, fullRange, nextText);
    await vscode.workspace.applyEdit(edit);
  }

  /**
   * 将 Raw 模式下的整篇 Markdown 回写到文档。
   * @param {vscode.TextDocument} document
   * @param {{ markdown?: string }} message
   * @returns {Promise<void>}
   */
  async applyDocumentEdit(document, message) {
    if (typeof message.markdown !== "string") {
      return;
    }

    const currentText = document.getText();
    const nextText = applyDocumentEdit(currentText, message.markdown);

    if (nextText === currentText) {
      return;
    }

    const fullRange = new vscode.Range(
      document.positionAt(0),
      document.positionAt(currentText.length)
    );
    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, fullRange, nextText);
    await vscode.workspace.applyEdit(edit);
  }
}

module.exports = {
  MarkdownEditorProvider,
  VIEW_TYPE
};
