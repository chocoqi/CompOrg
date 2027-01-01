const subsectionLinks = [...document.querySelectorAll(".subsections a")];
function markSubsection(target = location.hash || "#software") {
  const current = subsectionLinks.find((link) => link.hash === target) ?? subsectionLinks[0];
  for (const link of subsectionLinks) {
    if (link === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", () => markSubsection());
const chapterSections = [...document.querySelectorAll(".chapter")];
let navigationFrame;
window.addEventListener("scroll", () => {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => {
    navigationFrame = undefined;
    const current = chapterSections.findLast((section) => section.getBoundingClientRect().top <= 90) ?? chapterSections[0];
    markSubsection(`#${current.id}`);
  });
}, { passive: true });
markSubsection();

const programLayers = [
  ["High-level source", "a = 7\nb = 5\nresult = a + b", "A high-level language expresses intent. For the trace, assume a and b already occupy addresses 16 and 17, and result belongs at 18."],
  ["Assembly", Object.entries(STEPS[0].memory).filter(([address]) => Number(address) < 5).map(([address, word]) => `${address}   ${word}`).join("\n"), "A compiler targets an instruction set. Assembly uses readable mnemonics and operands for those instructions. This teaching program uses two loads, an add, a store, and a halt."],
  ["Machine words", "0001 01 00 00010000\n0001 10 00 00010001\n0010 01 10 00000000\n0011 01 00 00010010\n1111 00 00 00000000", "An assembler encodes mnemonics as bits. This illustrative 16-bit format uses a 4-bit opcode, two 2-bit register fields, and an 8-bit address. The simulator displays mnemonics in place of these words."],
  ["Hardware execution", "LOAD  [16] → R1   7\nLOAD  [17] → R2   5\nADD   R1 + R2    12\nSTORE R1 → [18]  12\nHALT", "The CPU fetches each encoded word from memory. Its control unit decodes the opcode and directs transfers and arithmetic. This is how software becomes hardware activity."],
];
const layerButtons = [...document.querySelectorAll("[data-layer]")];
function selectLayer(index) {
  const [title, code, detail] = programLayers[index];
  get("layer-title").textContent = title;
  get("layer-code").textContent = code;
  get("layer-detail").textContent = detail;
  for (const button of layerButtons) button.setAttribute("aria-pressed", String(Number(button.dataset.layer) === index));
}
for (const button of layerButtons) button.addEventListener("click", () => selectLayer(Number(button.dataset.layer)));
selectLayer(0);

const architectureButtons = [...document.querySelectorAll("[data-architecture]")];
const systemRoutes = ["system-load", "system-fetch", "system-data", "system-io"];
let architecture = "von";
let launchStep = 0;
let launchFrame;
function paintLaunch() {
  const harvard = architecture === "harvard";
  get("system-separate").toggleAttribute("hidden", !harvard);
  get("system-data").toggleAttribute("hidden", !harvard);
  get("system-memory").textContent = harvard ? "Instruction memory" : "Shared main memory";
  get("architecture-detail").textContent = harvard
    ? "Harvard separates instruction and data memories and their paths. The diagram shows a teaching system with separately provisioned instruction and data memory."
    : "Von Neumann uses one main address space and a shared path for instructions and data in this model.";
  const sequence = [
    ["", "The executable is stored on the SSD. A launch request starts loading it."],
    ["system-load", harvard ? "In this teaching example, a loader places the executable into instruction memory. Data is provisioned separately." : "The operating system arranges for program instructions and initial data to be loaded or mapped into main memory. This example shows a load from SSD."],
    ["system-fetch", "Execution begins at the entry address. The CPU fetches the first instruction from memory."],
    [harvard ? "system-data" : "system-fetch", "A LOAD instruction reads an operand from the data address. The operand moves from memory to the CPU."],
    ["system-io", "If a program needs input, the CPU can read an input controller. Output goes the other way. This arithmetic example only stores its result in memory."],
  ];
  const [route, detail] = sequence[launchStep];
  for (const name of systemRoutes) get(name).classList.toggle("active", name === route);
  get("launch-detail").textContent = detail;
  get("launch").disabled = launchStep === sequence.length - 1;
  const marker = get("system-packet");
  marker.toggleAttribute("hidden", !route);
  cancelAnimationFrame(launchFrame);
  if (route) {
    const path = get(route);
    const start = performance.now();
    const frame = (time) => {
      const share = reduced.matches ? 0.5 : Math.min(1, (time - start) / 750);
      const point = path.getPointAtLength(share * path.getTotalLength());
      marker.setAttribute("cx", point.x);
      marker.setAttribute("cy", point.y);
      if (share < 1 && !reduced.matches) launchFrame = requestAnimationFrame(frame);
    };
    frame(start);
  }
}
for (const button of architectureButtons) {
  button.addEventListener("click", () => {
    architecture = button.dataset.architecture;
    launchStep = 0;
    for (const choice of architectureButtons) choice.setAttribute("aria-pressed", String(choice === button));
    paintLaunch();
  });
}
architectureButtons[0].setAttribute("aria-pressed", "true");
architectureButtons[1].setAttribute("aria-pressed", "false");
get("launch").addEventListener("click", () => { launchStep++; paintLaunch(); });
get("launch-reset").addEventListener("click", () => { launchStep = 0; paintLaunch(); });
paintLaunch();

function timingSummary() {
  const values = ["a", "b"].map((cpu) => ["count", "cpi", "ghz"].map((key) => get(`${key}-${cpu}`).valueAsNumber));
  const valid = values.every(([count, cpi, ghz]) => Number.isSafeInteger(count) && count > 0 && cpi > 0 && ghz > 0);
  const times = values.map(([count, cpi, ghz]) => count * cpi / ghz / 1e9);
  if (!valid || !times.every(Number.isFinite)) {
    get("performance-result").textContent = "Enter positive finite values and a whole instruction count.";
    return;
  }
  const [a, b] = times;
  const format = (value) => Number(value.toPrecision(4)).toString();
  const compare = Math.abs(a - b) <= Math.max(a, b) * 1e-12 ? "Equal modeled times." : `CPU ${a < b ? "A" : "B"} finishes first.`;
  get("performance-result").textContent = `CPU A: ${format(a)} s · CPU B: ${format(b)} s. ${compare}`;
}
for (const input of document.querySelectorAll(".calculator input")) input.addEventListener("input", timingSummary);
timingSummary();

const clockRate = get("clock-rate");
let clockEdge = 0;
function paintClock() {
  const ghz = Number(clockRate.value);
  const cycleWidth = 216 / ghz;
  let outline = "M24 76V25";
  for (let cycle = 0; cycle < ghz * 2; cycle++) {
    outline += `H${24 + (cycle + 0.5) * cycleWidth}V76H${24 + (cycle + 1) * cycleWidth}`;
    if (cycle + 1 < ghz * 2) outline += "V25";
  }
  get("waveform").setAttribute("d", outline);
  for (const end of ["x1", "x2"]) get("clock-cursor").setAttribute(end, 24 + clockEdge * cycleWidth);
  get("clock-detail").textContent = `${ghz} GHz · period ${(1 / ghz).toFixed(3)} ns · edge at ${(clockEdge / ghz).toFixed(3)} ns`;
}
clockRate.addEventListener("input", () => { clockEdge = 0; paintClock(); });
get("clock-step").addEventListener("click", () => { clockEdge = (clockEdge + 1) % (Number(clockRate.value) * 2); paintClock(); });
paintClock();

