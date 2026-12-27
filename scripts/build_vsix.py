"""Package Persian Markdown Preview into a Marketplace-compatible .vsix file."""

from pathlib import Path
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
PKG = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))

NAME = PKG["name"]
DISPLAY_NAME = PKG["displayName"]
DESCRIPTION = PKG["description"]
VERSION = PKG["version"]
PUBLISHER = PKG["publisher"]
REPO_URL = PKG["repository"]["url"]
KEYWORDS = ",".join(PKG.get("keywords", []))
CATEGORIES = ",".join(PKG.get("categories", ["Other"]))
VSIX_PATH = ROOT / f"{NAME}-{VERSION}.vsix"

CONTENT_TYPES_XML = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json" />
  <Default Extension=".css" ContentType="text/css" />
  <Default Extension=".js" ContentType="application/javascript" />
  <Default Extension=".ttf" ContentType="font/ttf" />
  <Default Extension=".png" ContentType="image/png" />
  <Default Extension=".md" ContentType="text/markdown" />
  <Default Extension=".txt" ContentType="text/plain" />
  <Default Extension=".vsixmanifest" ContentType="text/xml" />
</Types>
"""

VSIX_MANIFEST_XML = f"""<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="{NAME}" Version="{VERSION}" Publisher="{PUBLISHER}" />
    <DisplayName>{DISPLAY_NAME}</DisplayName>
    <Description xml:space="preserve">{DESCRIPTION}</Description>
    <Tags>{KEYWORDS}</Tags>
    <Categories>{CATEGORIES}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{PKG['engines']['vscode']}" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace,web" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="{REPO_URL}" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Repository" Value="{REPO_URL}" />
      <Property Id="Microsoft.VisualStudio.Services.Links.GitHub" Value="{REPO_URL}" />
      <Property Id="Microsoft.VisualStudio.Services.Branding.Color" Value="{PKG['galleryBanner']['color']}" />
      <Property Id="Microsoft.VisualStudio.Services.Branding.Theme" Value="{PKG['galleryBanner']['theme']}" />
    </Properties>
    <License>extension/LICENSE</License>
    <Icon>extension/assets/icon.png</Icon>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/assets/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>
"""

FILES = [
    ("package.json", "extension/package.json"),
    ("README.md", "extension/README.md"),
    ("README.fa.md", "extension/README.fa.md"),
    ("CHANGELOG.md", "extension/CHANGELOG.md"),
    ("LICENSE", "extension/LICENSE"),
    ("assets/icon.png", "extension/assets/icon.png"),
    ("media/persian-markdown.css", "extension/media/persian-markdown.css"),
    ("media/persian-markdown.js", "extension/media/persian-markdown.js"),
    ("media/fonts/Vazirmatn-Regular.ttf", "extension/media/fonts/Vazirmatn-Regular.ttf"),
    ("media/fonts/Vazirmatn-Medium.ttf", "extension/media/fonts/Vazirmatn-Medium.ttf"),
    ("media/fonts/Vazirmatn-Bold.ttf", "extension/media/fonts/Vazirmatn-Bold.ttf"),
    ("media/fonts/OFL.txt", "extension/media/fonts/OFL.txt"),
]


def build() -> Path:
    with zipfile.ZipFile(VSIX_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", CONTENT_TYPES_XML)
        zf.writestr("extension.vsixmanifest", VSIX_MANIFEST_XML)
        for src_rel, dst_rel in FILES:
            src_path = ROOT / src_rel
            if not src_path.is_file():
                raise FileNotFoundError(f"Missing extension file: {src_path}")
            zf.write(src_path, dst_rel)
    print(f"Built VSIX: {VSIX_PATH} ({VSIX_PATH.stat().st_size} bytes)")
    return VSIX_PATH


if __name__ == "__main__":
    build()
