const { escapeXml } = require("./xml-utils.cjs");

/**
 * 生成 VS Code 扩展所需的 VSIX manifest。
 * @param {{
 *   name: string,
 *   displayName: string,
 *   description: string,
 *   version: string,
 *   publisher: string,
 *   engines: { vscode: string }
 * }} manifest
 * @returns {string}
 */
function buildVsixManifestXml(manifest) {
  return [
    "<?xml version=\"1.0\" encoding=\"utf-8\"?>",
    "<PackageManifest Version=\"2.0.0\" xmlns=\"http://schemas.microsoft.com/developer/vsx-schema/2011\" xmlns:d=\"http://schemas.microsoft.com/developer/vsx-schema-design/2011\">",
    "  <Metadata>",
    `    <Identity Language="en-US" Id="${escapeXml(manifest.name)}" Version="${escapeXml(
      manifest.version
    )}" Publisher="${escapeXml(manifest.publisher)}" />`,
    `    <DisplayName>${escapeXml(manifest.displayName)}</DisplayName>`,
    `    <Description xml:space="preserve">${escapeXml(manifest.description)}</Description>`,
    "    <Categories>Other</Categories>",
    "    <GalleryFlags>Public</GalleryFlags>",
    "    <Properties>",
    `      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${escapeXml(
      manifest.engines?.vscode || "*"
    )}" />`,
    "      <Property Id=\"Microsoft.VisualStudio.Code.ExtensionDependencies\" Value=\"\" />",
    "      <Property Id=\"Microsoft.VisualStudio.Code.ExtensionPack\" Value=\"\" />",
    "      <Property Id=\"Microsoft.VisualStudio.Code.LocalizedLanguages\" Value=\"\" />",
    "    </Properties>",
    "  </Metadata>",
    "  <Installation>",
    "    <InstallationTarget Id=\"Microsoft.VisualStudio.Code\" />",
    "  </Installation>",
    "  <Dependencies />",
    "  <Assets>",
    "    <Asset Type=\"Microsoft.VisualStudio.Code.Manifest\" Path=\"extension/package.json\" Addressable=\"true\" />",
    "    <Asset Type=\"Microsoft.VisualStudio.Services.Content.Details\" Path=\"extension/README.md\" Addressable=\"true\" />",
    "  </Assets>",
    "</PackageManifest>"
  ].join("\n");
}

module.exports = {
  buildVsixManifestXml
};
