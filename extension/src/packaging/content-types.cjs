/**
 * 根据文件扩展名生成 VSIX 所需的 [Content_Types].xml。
 * @param {string[]} filePaths
 * @returns {string}
 */
function buildContentTypesXml(filePaths) {
  const defaults = new Map([
    ["rels", "application/vnd.openxmlformats-package.relationships+xml"],
    ["vsixmanifest", "text/xml"],
    ["json", "text/xml"],
    ["md", "text/markdown"],
    ["txt", "text/plain"],
    ["js", "application/javascript"],
    ["cjs", "application/javascript"],
    ["css", "text/css"],
    ["png", "image/png"],
    ["jpg", "image/jpeg"],
    ["jpeg", "image/jpeg"],
    ["svg", "image/svg+xml"]
  ]);

  for (const filePath of filePaths) {
    const extension = String(filePath.split(".").pop() || "").toLowerCase();
    if (!extension || defaults.has(extension)) {
      continue;
    }

    defaults.set(extension, "application/octet-stream");
  }

  const defaultEntries = Array.from(defaults.entries())
    .map(
      ([extension, contentType]) =>
        `  <Default Extension="${extension}" ContentType="${contentType}" />`
    )
    .join("\n");

  return [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">",
    defaultEntries,
    "</Types>"
  ].join("\n");
}

module.exports = {
  buildContentTypesXml
};
