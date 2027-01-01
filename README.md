# CompOrg

An interactive computer organization textbook featuring realistic 3D hardware models and architectural visualizations.

## Run Section 1 offline

From the repository root, use an existing Node.js 24 installation in PowerShell:

```powershell
Set-Location anatomy-local
New-Item -ItemType Directory -Path output -Force | Out-Null
$root = (Get-Location).Path
node --permission "--allow-fs-read=$root" "--allow-fs-write=$root\output" examples/computer-fundamentals/build.mjs
```

Open `anatomy-local/output/computer-fundamentals.html` in a browser. The build uses local source and assets and produces a self-contained HTML file. See [Anatomy Local](anatomy-local/README.md) for the rendering toolkit and [SSD model attribution](anatomy-local/examples/computer-fundamentals/assets/ATTRIBUTION.md) for asset credits.
