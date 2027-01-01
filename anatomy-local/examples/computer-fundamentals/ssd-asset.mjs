import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const epsilon = 1e-6;
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
function split(vertices, distances) {
  const low = [], high = [];
  for (const [i, vertex] of vertices.entries()) {
    const next = (i + 1) % vertices.length;
    const a = distances[i], b = distances[next];
    if (a <= epsilon) low.push(vertex);
    if (a >= -epsilon) high.push(vertex);
    if ((a < -epsilon && b > epsilon) || (a > epsilon && b < -epsilon)) {
      const point = vertex.map((value, dimension) => value + (vertices[next][dimension] - value) * a / (a - b));
      low.push(point);
      high.push(point);
    }
  }
  return [low, high];
}

function surfaceNormal([a, b, c]) {
  const u = b.map((value, i) => value - a[i]);
  const v = c.map((value, i) => value - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  return length > epsilon ? n.map(value => value / length) : null;
}

function meshTree(faces) {
  if (!faces.length) return null;
  // A coplanar group makes a good partition for this mostly flat assembly.
  const partition = faces[Math.floor(faces.length / 2)];
  const normal = partition.normal;
  const plane = dot(normal, partition.vertices[0]);
  const low = [], high = [], on = [];
  for (const face of faces) {
    const distances = face.vertices.map(vertex => dot(normal, vertex) - plane);
    const below = distances.some(value => value < -epsilon);
    const above = distances.some(value => value > epsilon);
    if (!(below && above)) {
      (below ? low : above ? high : on).push(face);
      continue;
    }
    const [a, b] = split(face.vertices, distances);
    low.push({ ...face, vertices: a });
    high.push({ ...face, vertices: b });
  }
  return {
    normal,
    on: on.map(({ vertices, part, texture }) => ({ vertices, index: part, texture })),
    low: meshTree(low),
    high: meshTree(high),
  };
}

export function loadSsdAsset() {
  const glb = readFileSync(new URL("assets/polydavid-m2.glb", import.meta.url));
  const expected = "a4c44ed4a715091d26b0c8a6672f146445ec657fa4d6e4eccc4ac55d12872037";
  if (createHash("sha256").update(glb).digest("hex") !== expected) throw new Error("The pinned PolyDavid SSD asset has changed");
  const jsonLength = glb.readUInt32LE(12);
  const model = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength));
  const binary = glb.subarray(28 + jsonLength);
  const buffer = (index) => {
    const view = model.bufferViews[index];
    return binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  };
  const read = (index, width, integer = false) => {
    const accessor = model.accessors[index];
    const bytes = buffer(accessor.bufferView);
    const stride = model.bufferViews[accessor.bufferView].byteStride ?? width * 4;
    return Array.from({ length: accessor.count }, (_, row) => Array.from({ length: width }, (_, col) => {
      const offset = (accessor.byteOffset ?? 0) + stride * row + 4 * col;
      return integer ? bytes.readUInt32LE(offset) : bytes.readFloatLE(offset);
    }));
  };
  const textures = model.images.map(({ bufferView, mimeType }) =>
    `data:${mimeType};base64,${buffer(bufferView).toString("base64")}`);
  const faces = [];
  for (const mesh of model.meshes) {
    for (const primitive of mesh.primitives) {
      const texture = model.materials[primitive.material].pbrMetallicRoughness.baseColorTexture.index;
      const uv = read(primitive.attributes.TEXCOORD_0, 2);
      // Express the source mesh's local coordinates in the inspector's Z-up frame.
      const points = read(primitive.attributes.POSITION, 3).map(([x, y, z], i) => [z * 18.65, -x * 18.65, -y * 18.65, ...uv[i]]);
      const indices = read(primitive.indices, 1, true).flat();
      for (let index = 0; index < indices.length; index += 3) {
        const vertices = indices.slice(index, index + 3).map(i => points[i]);
        const normal = surfaceNormal(vertices);
        if (!normal) continue;
        const [contacts, rest] = split(vertices, vertices.map(vertex => vertex[3] - .105));
        const [board, mount] = split(rest, rest.map(vertex => vertex[3] - .895));
        const cover = texture === 1 && vertices.some(vertex => vertex[2] > .1);
        for (const [polygon, part] of [[contacts, 1], [board, cover ? 3 : 0], [mount, 2]]) {
          if (polygon.length >= 3) faces.push({ vertices: polygon, part, texture, normal });
        }
      }
    }
  }
  const bounds = faces.reduce((max, face) => Math.max(max, ...face.vertices.map(point => Math.hypot(...point.slice(0, 3)))), 0);
  const limits = [0, 1, 2].map(axis => {
    const coords = faces.flatMap(face => face.vertices.map(point => point[axis]));
    return [Math.min(...coords), Math.max(...coords)];
  });
  return { textures, tree: meshTree(faces), bounds, limits };
}
