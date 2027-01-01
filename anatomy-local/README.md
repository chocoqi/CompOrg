# Anatomy local

Open any page in `output/` directly in a browser. The dial indicator is an interactive SVG, the ripple tank adds WebGL, and the turning dial demonstrates live 3D projection. Each of the seven figures has a light and dark page. Each file contains the code, styles, and artwork it needs.

## Build a figure

From this folder, use an existing Node.js 24 installation. The Node permission model confines reads to this folder and writes to its output directory. Keep `output` present when rebuilding.

```powershell
$root = (Get-Location).Path
node --permission "--allow-fs-read=$root" "--allow-fs-write=$root\output" examples/dial-indicator/build.mjs --light
```

For the dark version, omit `--light`. The other entry points are the `build.mjs` files in `examples/`.

To author a new figure, use the corresponding example as a template. Put the model, style, and interaction code next to its builder. Use `kit/iso-kit.mjs` for SVG and the page shell, `kit/gl.mjs` for shader layers, and `kit/turn-build.mjs` with `kit/turn.mjs` for moving 3D geometry. Use `scripts/inline-kit.mjs` to embed the browser runtime and `writeFigure` to save the page with its Content Security Policy. Treat model and page source as trusted code.

The policy authorizes the generated module by hash, permits inline styles and data images, and blocks outbound connections and remote resources. It does not control browser extensions, browser background activity, or a deliberately modified HTML file. WebGL effects depend on browser and GPU support.

Based on Anatomy commit `1482e8469b0a9e0d8cc18ea2740a01423d29ae80`. See [LICENSE](LICENSE).
