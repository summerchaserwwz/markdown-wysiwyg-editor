/**
 * 将 JSON 文本安全嵌入 script 标签中。
 * 这里只转义会影响标签边界的字符，不转义引号，便于前端直接读取 JSON。
 * @param {string} value
 * @returns {string}
 */
function escapeJsonForScriptTag(value) {
  return value.replace(/&/g, "\\u0026").replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

/**
 * 生成 Webview 基础页面。
 * 该页面只负责承载容器和初始数据，具体编辑交互由 webview/main.js 接管。
 * @param {{
 *   cspSource: string;
 *   styleUri: string;
 *   scriptUri: string;
 *   initialMarkdown: string;
 *   documentUri: string;
 * }} options
 * @returns {string}
 */
function buildWebviewHtml(options) {
  const bootstrapJson = escapeJsonForScriptTag(
    JSON.stringify({
      documentUri: options.documentUri,
      initialMarkdown: options.initialMarkdown
    })
  );

  return [
    "<!DOCTYPE html>",
    "<html lang=\"zh-CN\">",
    "<head>",
    "  <meta charset=\"UTF-8\" />",
    "  <meta",
    "    http-equiv=\"Content-Security-Policy\"",
    `    content=\"default-src 'none'; img-src ${options.cspSource} https: data:; style-src ${options.cspSource} 'unsafe-inline'; script-src ${options.cspSource}; font-src ${options.cspSource};\"`,
    "  />",
    "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />",
    "  <title>Markdown WYSIWYG Editor</title>",
    `  <link rel=\"stylesheet\" href=\"${options.styleUri}\" />`,
    "</head>",
    "<body>",
    "  <div id=\"app\"></div>",
    `  <script id=\"bootstrap\" type=\"application/json\">${bootstrapJson}</script>`,
    `  <script type=\"module\" src=\"${options.scriptUri}\"></script>`,
    "</body>",
    "</html>"
  ].join("\n");
}

module.exports = {
  buildWebviewHtml
};
