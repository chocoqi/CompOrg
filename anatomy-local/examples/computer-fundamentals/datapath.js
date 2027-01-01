const datapathPositions = {
  PC: [75, 46], MAR: [226, 46], MDR: [226, 134], IR: [75, 134],
  Control: [350, 46], R1: [75, 224], R2: [226, 224], ALU: [350, 224], Memory: [519, 134],
};
const dataDiagram = document.getElementById("datapath-svg");
let dataFrame;
let dataElapsed = 0;
let dataStarted;
let currentMoves = [];

function paintDatapath(step) {
  cancelAnimationFrame(dataFrame);
  dataElapsed = 0;
  dataStarted = undefined;
  const moves = step.transfers;
  const active = new Set(moves.flatMap(({ from, to }) => [from, to]));
  const nodes = Object.entries(datapathPositions).map(([name, [x, y]]) =>
    `<g class="system-node ${active.has(name) ? "selected-node" : ""}"><rect x="${x - 45}" y="${y - 15}" width="90" height="30" rx="4"/><text x="${x}" y="${y + 4}">${name}</text></g>`).join("");
  dataDiagram.innerHTML = moves.map(({ from, to, kind }, index) => {
    const [x, y] = datapathPositions[from];
    const [tx, ty] = datapathPositions[to];
    const bend = 24 + index * 15;
    const route = from === to
      ? `M${x-21} ${y}C${x-50} ${y-48} ${x+50} ${y-48} ${x+21} ${y}`
      : `M${x} ${y}Q${(x + tx) / 2 + (y - ty) / 6} ${(y + ty) / 2 - bend} ${tx} ${ty}`;
    return `<path class="flow-${kind}" d="${route}"/>`;
  }).join("") + nodes + moves.map(({ kind }) =>
    `<circle r="5" class="flow-dot flow-${kind}"/><text class="flow-value flow-${kind}"></text>`).join("");
  const paths = [...dataDiagram.querySelectorAll("path")];
  const dots = [...dataDiagram.querySelectorAll("circle")];
  const values = [...dataDiagram.querySelectorAll(".flow-value")];
  currentMoves = moves.map((move, index) => {
    values[index].textContent = move.value;
    return { ...move, path: paths[index], dot: dots[index], label: values[index], lane: index };
  });
  get("datapath-values").replaceChildren(...moves.map(({ from, to, value, kind }) => {
    const item = document.createElement("li");
    item.className = `flow-${kind}`;
    item.textContent = `${from} → ${to} · ${value}`;
    return item;
  }));
  get("datapath-idle").hidden = Boolean(moves.length);
  get("step-next").textContent = index === traces[trace][1]
    ? trace === "full" ? step.next : "End of this trace. Switch to the full program to continue."
    : `Next: ${step.next}.`;
  if (currentMoves.length) animateDatapath(performance.now());
}

function animateDatapath(time) {
  if (dataDiagram.parentElement?.hidden) return;
  dataStarted ??= time;
  const elapsed = dataElapsed + time - dataStarted;
  const duration = 370 / Number(speed.value);
  let pending = false;
  for (const { path, dot, after, label, lane } of currentMoves) {
    const progress = reduced.matches ? .5 : Math.max(0, Math.min(1, elapsed / duration - after));
    const point = path.getPointAtLength(path.getTotalLength() * progress);
    dot.setAttribute("cx", point.x);
    dot.setAttribute("cy", point.y);
    label.setAttribute("x", Math.max(63, Math.min(510, point.x)));
    label.setAttribute("y", Math.max(17, point.y - 12 - (lane % 2) * 10));
    label.toggleAttribute("hidden", !reduced.matches && (progress <= .08 || progress >= .94));
    if (!reduced.matches && progress < 1) pending = true;
  }
  if (pending) dataFrame = requestAnimationFrame(animateDatapath);
}
function pauseDatapath() {
  cancelAnimationFrame(dataFrame);
  if (dataStarted !== undefined) dataElapsed += performance.now() - dataStarted;
  dataStarted = undefined;
}

for (const id of ["show-buses", "show-datapath"]) {
  document.getElementById(id).addEventListener("click", () => {
    const showDatapath = id === "show-datapath";
    get("bus-diagram").hidden = showDatapath;
    get("cpu-diagram").hidden = !showDatapath;
    get("show-buses").setAttribute("aria-pressed", String(!showDatapath));
    get("show-datapath").setAttribute("aria-pressed", String(showDatapath));
    if (showDatapath) paintDatapath(STEPS[index]);
    else pauseDatapath();
  });
}
