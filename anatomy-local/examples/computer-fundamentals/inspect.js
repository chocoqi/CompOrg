const hardwareSvg = get("hardware-svg");
const hardwareButtons = [...document.querySelectorAll("[data-hardware]")];
const partList = get("hardware-parts");
const defaultCamera = { yaw: -12, tilt: 34, zoom: 1, x: 0, y: 0 };
const camera = { ...defaultCamera };
const surfaceCache = new Map();
const inspectionBounds = new Map();
const inspectionExtents = new Map();
let device = "ram";
let selectedPart = 0;
let logicalView = false;
let lidLifted = false;
let drag;
let suppressClick = false;
let inspectorVisible = typeof IntersectionObserver === "undefined";

function renderHardware() {
  if (!inspectorVisible) return;
  const model = HARDWARE[device];
  const lifted = device === "cpu" && lidLifted;
  const cacheKey = lifted ? "cpu-lifted" : device;
  if (device !== "ssd" && !surfaceCache.has(cacheKey)) {
    const surfaces = packageSurfaces(model, index => lifted && index === 1 ? 13 : 0);
    surfaceCache.set(cacheKey, surfaceTree(surfaces));
    inspectionBounds.set(cacheKey, surfaces.reduce((radius, face) =>
      Math.max(radius, ...face.points.map(point => Math.hypot(...point))), 0));
    inspectionExtents.set(cacheKey, [0, 1, 2].map(axis => surfaces.reduce(([min,max],face) =>
      [Math.min(min,...face.points.map(p=>p[axis])), Math.max(max,...face.points.map(p=>p[axis]))], [Infinity,-Infinity])));
  }
  const rotation = TURN.rotation([0, 0, 1], camera.yaw);
  const rotate = ([x, y, z]) => [rotation[0] * x + rotation[1] * y, rotation[3] * x + rotation[4] * y, z];
  const bounds = device === "ssd" ? SSD_ASSET.bounds : inspectionBounds.get(cacheKey);
  const fitted = Math.min(model.scale, 177 / (Math.sqrt(1.6) * bounds));
  const projection = { origin: [310 + camera.x, 195 + camera.y], scale: fitted, elevation: camera.tilt };
  const zoom = device === "ssd" ? Math.min(camera.zoom, ssdZoomLimit(SSD_ASSET, projection, rotate))
    : Math.min(camera.zoom, centeredHardwareZoom(inspectionExtents.get(cacheKey), projection, rotate));
  projection.scale *= zoom;
  const project = point => iso(rotate(point), projection);
  const viewer = [[1,0,0], [0,1,0], [0,0,1]].map(axis => depthOf(rotate(axis), projection));
  if (device === "ssd") {
    const frame = texturedSsdMarkup(SSD_ASSET, viewer, project, selectedPart);
    const existing = hardwareSvg.querySelector("[data-ssd-frame]");
    if (existing) existing.innerHTML = frame;
    else hardwareSvg.innerHTML = ssdTextureDefinitions(SSD_ASSET) + `<g data-ssd-frame>${frame}</g>`;
    return;
  }
  hardwareSvg.innerHTML = inspectionMarkup(surfaceCache.get(cacheKey), viewer, project, selectedPart);
}

function selectHardwarePart(index) {
  selectedPart = index;
  const part = HARDWARE[device].parts[index];
  get("hardware-title").textContent = part.label;
  get("hardware-description").textContent = part.description;
  for (const [position, button] of Array.from(partList.children).entries()) {
    button.setAttribute("aria-pressed", String(position === index));
  }
  renderHardware();
}
function showHardware() {
  const model = HARDWARE[device];
  get("hardware-product").textContent = model.product;
  get("hardware-spec").textContent = model.spec;
  get("hardware-source").href = model.source;
  get("hardware-source").textContent = model.creator ? "Original asset ↗" : "Manufacturer reference ↗";
  get("hardware-credit").textContent = model.creator
    ? `By ${model.creator} · ${model.license} · Generic educational model. Adapted for this viewer.`
    : "Simplified educational reconstruction. The manufacturer did not supply this model.";
  get("hardware-exploded").hidden = device !== "cpu" || logicalView;
  get("hardware-exploded").setAttribute("aria-pressed", String(lidLifted));
  for (const button of hardwareButtons) button.setAttribute("aria-pressed", String(button.dataset.hardware === device));
  hardwareSvg.toggleAttribute("hidden", logicalView);
  get("hardware-logic").toggleAttribute("hidden", !logicalView);
  get("hardware-mode").textContent = logicalView ? "Physical view" : "Logical view";
  get("camera-tools").toggleAttribute("hidden", logicalView);
  get("camera-hint").toggleAttribute("hidden", logicalView);
  partList.toggleAttribute("hidden", logicalView);
  get("hardware-link").href = device === "cpu" ? "#cpu" : "#execution";
  if (logicalView) {
    get("hardware-logic").textContent = model.logic[1];
    get("hardware-title").textContent = model.logic[0];
    get("hardware-description").textContent = "Continue to the simulator to trace the same components while the program runs.";
    return;
  }
  partList.replaceChildren(...model.parts.map((part, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = part.label;
    button.addEventListener("click", () => selectHardwarePart(index));
    return button;
  }));
  selectHardwarePart(selectedPart);
}
for (const button of hardwareButtons) button.addEventListener("click", () => {
  device = button.dataset.hardware;
  lidLifted = false;
  selectedPart = 0;
  Object.assign(camera, defaultCamera);
  get("hardware-angle").value = "iso";
  showHardware();
});
get("hardware-mode").addEventListener("click", () => {
  logicalView = !logicalView;
  showHardware();
});
get("hardware-exploded").addEventListener("click", () => {
  lidLifted = !lidLifted;
  get("hardware-exploded").setAttribute("aria-pressed", String(lidLifted));
  selectHardwarePart(1);
  if (lidLifted) get("hardware-description").textContent = "The lid is raised to show how it sits on the substrate. Use the logical CPU view for the functional units beneath it. This exploded view omits the physical die layout.";
});
function moveCamera(action) {
  if (action === "left") camera.yaw -= 15;
  if (action === "right") camera.yaw += 15;
  if (action === "up") camera.tilt = Math.min(90, camera.tilt + 8);
  if (action === "down") camera.tilt = Math.max(-90, camera.tilt - 8);
  if (action === "pan-left") camera.x -= 20;
  if (action === "pan-right") camera.x += 20;
  if (action === "pan-up") camera.y -= 20;
  if (action === "pan-down") camera.y += 20;
  if (action === "in") camera.zoom = Math.min(1.65, camera.zoom * 1.18);
  if (action === "out") camera.zoom = Math.max(.55, camera.zoom / 1.18);
  if (action === "reset") {
    Object.assign(camera, defaultCamera);
    get("hardware-angle").value = "iso";
  } else if (["left", "right", "up", "down"].includes(action)) {
    get("hardware-angle").value = "custom";
  }
  renderHardware();
}
get("hardware-angle").addEventListener("change", (event) => {
  const preset = { front: [-45, 12], rear: [135, 12], left: [-135, 12], right: [45, 12], top: [-45, 90], bottom: [-45, -90], iso: [-12, 34] };
  Object.assign(camera, defaultCamera);
  [camera.yaw, camera.tilt] = preset[event.target.value];
  renderHardware();
});
for (const button of document.querySelectorAll("[data-camera]")) {
  button.addEventListener("click", () => moveCamera(button.dataset.camera));
}
hardwareSvg.addEventListener("keydown", (event) => {
  const action = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", "+": "in", "-": "out", Home: "reset" }[event.key];
  if (!action) return;
  event.preventDefault();
  moveCamera(event.shiftKey && event.key.startsWith("Arrow") ? `pan-${action}` : action);
});
hardwareSvg.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || drag) return;
  suppressClick = false;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: camera.yaw, tilt: camera.tilt, pan: event.shiftKey, panX: camera.x, panY: camera.y };
});
hardwareSvg.addEventListener("pointermove", (event) => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!suppressClick && Math.hypot(dx, dy) < 4) return;
  if (!suppressClick) hardwareSvg.setPointerCapture(event.pointerId);
  suppressClick = true;
  if (drag.pan) {
    const unit = 620 / hardwareSvg.getBoundingClientRect().width;
    camera.x = drag.panX + dx * unit;
    camera.y = drag.panY + dy * unit;
  } else {
    get("hardware-angle").value = "custom";
    camera.yaw = drag.yaw + dx * .65;
    camera.tilt = Math.min(90, Math.max(-90, drag.tilt - dy * .45));
  }
  renderHardware();
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"]) {
  hardwareSvg.addEventListener(type, (event) => {
    if (type === "pointerleave" && suppressClick) return;
    if (drag?.id === event.pointerId) drag = undefined;
  });
}
hardwareSvg.addEventListener("click", (event) => {
  if (suppressClick) return;
  const part = event.target.closest("[data-part-index]");
  if (part) selectHardwarePart(Number(part.dataset.partIndex));
});
showHardware();
if (!inspectorVisible) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    inspectorVisible = true;
    observer.disconnect();
    if (!logicalView) renderHardware();
  }, { rootMargin: "240px" });
  observer.observe(document.querySelector(".hardware-stage"));
}
