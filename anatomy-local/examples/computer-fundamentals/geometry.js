// Partition in object space so polygons that cross a face plane draw on
// the correct side of it from every angle. A face centroid cannot do this.
const surfaceFaces = [
  [2, [4, 5, 6, 7]], [1, [0, 1, 5, 4]], [0, [1, 2, 6, 5]],
  [1, [2, 3, 7, 6]], [0, [3, 0, 4, 7]], [2, [3, 2, 1, 0]],
];
const planeEpsilon = 1e-7;
function packageSurfaces(model, offset) {
  return model.parts.flatMap((part, index) => part.shapes ? componentSurfaces(part,index,offset(index))
    : part.boxes.flatMap(([x, y, base, width, length, height]) => {
    const { material } = part;
    const z = base + offset(index);
    const vertices = [z, z + height].flatMap(level =>
      [[x, y, level], [x + width, y, level], [x + width, y + length, level], [x, y + length, level]]);
    return surfaceFaces.map(([axis, corners], side) => {
      const points = corners.map(corner => vertices[corner]);
      return { axis, plane: points[0][axis], index, material, side, points };
    });
  }));
}

function surfaceTree(faces) {
  if (!faces.length) return null;
  const planes = [0, 1, 2].map(axis => [...new Set(faces.filter(face => face.axis === axis).map(face => face.plane))].sort((a, b) => a - b));
  const axis = planes.reduce((best, list, axis) => list.length > planes[best].length ? axis : best, 0);
  const splitByAxis = planes[axis].length > 0;
  const normal = splitByAxis ? null : faces[Math.floor(faces.length / 2)].normal;
  const plane = splitByAxis ? planes[axis][Math.floor(planes[axis].length / 2)]
    : faces[Math.floor(faces.length / 2)].points[0].reduce((sum,value,i)=>sum+value*normal[i],0);
  const low = [], high = [], on = [];
  for (const face of faces) {
    const points = face.points;
    const distance = points.map(point => (splitByAxis ? point[axis] : point.reduce((sum,value,i)=>sum+value*normal[i],0)) - plane);
    const hasLow = distance.some(value => value < -planeEpsilon);
    const hasHigh = distance.some(value => value > planeEpsilon);
    if (!hasLow || !hasHigh) {
      (hasLow ? low : hasHigh ? high : on).push(face);
      continue;
    }
    const lower = [], higher = [];
    for (let index = 0; index < points.length; index++) {
      const next = (index + 1) % points.length;
      const a = distance[index], b = distance[next];
      if (a <= planeEpsilon) lower.push(points[index]);
      if (a >= -planeEpsilon) higher.push(points[index]);
      if (a < -planeEpsilon && b > planeEpsilon || a > planeEpsilon && b < -planeEpsilon) {
        const amount = a / (a - b);
        const cut = points[index].map((coordinate, dim) => coordinate + (points[next][dim] - coordinate) * amount);
        lower.push(cut);
        higher.push(cut);
      }
    }
    low.push({ ...face, points: lower });
    high.push({ ...face, points: higher });
  }
  return { axis, normal, on, low: surfaceTree(low), high: surfaceTree(high) };
}

function orderedSurfaces(tree, viewer, output = []) {
  if (!tree) return output;
  const depth = tree.normal
    ? tree.normal.reduce((sum, value, i) => sum + value * viewer[i], 0)
    : viewer[tree.axis];
  const fromHigh = depth >= 0;
  orderedSurfaces(fromHigh ? tree.low : tree.high, viewer, output);
  output.push(...tree.on);
  orderedSurfaces(fromHigh ? tree.high : tree.low, viewer, output);
  return output;
}

function exteriorProjection(face, project) {
  const points = face.points.map(project);
  const area = points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    return sum + x * ny - y * nx;
  }, 0);
  return area > planeEpsilon ? points : null;
}
