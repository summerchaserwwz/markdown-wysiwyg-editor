/**
 * 生成 VSIX 根关系文件 `_rels/.rels`。
 * @returns {string}
 */
function buildRootRelationshipsXml() {
  return [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">",
    "  <Relationship",
    "    Id=\"RManifest\"",
    "    Type=\"http://schemas.microsoft.com/developer/vsx-schema/2011\"",
    "    Target=\"extension.vsixmanifest\" />",
    "</Relationships>"
  ].join("\n");
}

module.exports = {
  buildRootRelationshipsXml
};
