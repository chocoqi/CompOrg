function textureTransform(vertices, screen) {
  const [origin, xAxis] = vertices;
  for (let third = 2; third < vertices.length; third++) {
    const yAxis = vertices[third];
    const du = xAxis[3] - origin[3], dv = xAxis[4] - origin[4];
    const eu = yAxis[3] - origin[3], ev = yAxis[4] - origin[4];
    const determinant = du * ev - eu * dv;
    if (Math.abs(determinant) < 1e-10) continue;
    const matrix = [0, 1].map(axis => {
      const x = screen[1][axis] - screen[0][axis];
      const y = screen[third][axis] - screen[0][axis];
      const a = (x * ev - y * dv) / determinant;
      const b = (du * y - eu * x) / determinant;
      return [a, b, screen[0][axis] - a * origin[3] - b * origin[4]];
    });
    return [matrix[0][0], matrix[1][0], matrix[0][1], matrix[1][1], matrix[0][2], matrix[1][2]].map(value => +value.toFixed(5)).join(" ");
  }
  return "";
}

function ssdTextureDefinitions(asset) {
  return "<defs>" + asset.textures.map((data, index) =>
    `<image id="ssd-texture-${index}" href="${data}" width="1" height="1" preserveAspectRatio="none"/>`).join("") + "</defs>";
}

function ssdZoomLimit(asset, projection, rotate) {
  const [x, y, z] = asset.limits;
  const points = x.flatMap(a => y.flatMap(b => z.map(c =>
    iso(rotate([a, b, c]), { ...projection, origin: [0, 0] }))));
  return Math.min(1.65,
    294 / Math.max(...points.map(([x]) => Math.abs(x))),
    181 / Math.max(...points.map(([, y]) => Math.abs(y))));
}

function texturedSsdMarkup(asset, viewer, project, selected) {
  const patterns = [];
  const rendered = [];
  for (const face of orderedSurfaces(asset.tree, viewer)) {
    const screen = exteriorProjection({ points: face.vertices }, project);
    if (!screen) continue;
    const id = `ssd-fill-${rendered.length}`;
    const transform = textureTransform(face.vertices, screen);
    if (transform) {
      patterns.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="matrix(${transform})"><use href="#ssd-texture-${face.texture}"/></pattern>`);
    }
    const contour = pathOf(screen, true);
    const fill = transform ? `url(#${id})` : "#343735";
    rendered.push(`<path data-part-index="${face.index}" d="${contour}" fill="${fill}" stroke="${fill}" stroke-width=".2"/>`
      + (face.index === selected ? `<path d="${contour}" fill="#3d84e8" fill-opacity=".24" pointer-events="none"/>` : ""));
  }
  return `<defs>${patterns.join("")}</defs>${rendered.join("")}`;
}
