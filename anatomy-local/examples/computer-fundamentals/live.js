const concepts = {
  cpu: ["CPU", "The central processing unit runs instructions. Its control unit directs operations, its registers hold working values, and its ALU performs arithmetic and logic."],
  control: ["Control unit", "Interprets the instruction in IR and coordinates register transfers, ALU operations, and memory Read and Write signals."],
  alu: ["Arithmetic logic unit", "Performs arithmetic and logic on values supplied by the CPU. In this program it adds R1 and R2 and the CPU writes the sum back to R1."],
  registers: ["Registers", "Small storage locations inside the CPU. PC holds the next instruction address, MAR holds the current memory address, MDR buffers a memory word, and IR holds the current instruction. R1 and R2 hold working values."],
  memory: ["Main memory", "A Von Neumann computer stores instructions and data in the same address space. An address identifies a location. The word stored there is a separate value. For example, address 16 contains the number 7."],
  address: ["Address bus", "Carries the location selected by the CPU to memory. In this model the address comes from MAR, whether the operation fetches an instruction or accesses data."],
  data: ["Data bus", "Carries a word from memory to the CPU on a read and from the CPU to memory on a write. An instruction word and an operand use this same path."],
  "control-bus": ["Control bus", "Carries signals that coordinate transfers. The CPU asserts Read or Write in this example. Real systems may also use other signals, such as a response indicating that memory is ready."],
};

const get = (id) => document.getElementById(id);
const partButtons = [...document.querySelectorAll("[data-component]")];
const registerCells = [...document.querySelectorAll("[data-register]")];
const memoryRows = [...document.querySelectorAll("[data-address]")];
const play = get("play");
const pause = get("pause");
const next = get("next");
const speed = get("speed");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const last = STEPS.length - 1;
const readStart = STEPS.findIndex(step => step.title === "Request the operand" && step.address === 16) - 1;
const writeStart = STEPS.findIndex(step => step.title === "Prepare the write") - 1;
const traces = { full: [0, last], read: [readStart, readStart + 3], write: [writeStart, writeStart + 2] };
const tracePositions = { full: 0, read: readStart, write: writeStart };
let trace = "full";
let index = 0;
let playing = false;
let timer;

function selectPart(id) {
  const [title, description] = concepts[id];
  get("part-title").textContent = title;
  get("part-description").textContent = description;
  for (const part of partButtons) {
    part.setAttribute("aria-pressed", String(part.dataset.component === id));
  }
}

for (const part of partButtons) {
  const activate = () => selectPart(part.dataset.component);
  part.addEventListener("click", activate);
  part.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    activate();
  });
}

function paintBus(id, value, direction) {
  const wire = partButtons.find((part) => part.dataset.component === id);
  const active = value !== undefined;
  wire.classList.toggle("active", active);
  wire.querySelector("[data-lane-arrow]").textContent = active ? direction === "in" ? "← CPU" : "Memory →" : "";
  const packet = wire.querySelector(".packet");
  packet.classList.toggle("instruction-packet", id === "data" && typeof value === "string");
  for (const animation of packet.getAnimations()) animation.cancel();
  if (!active) return;
  const from = direction === "in" ? 195 : 0;
  const to = direction === "in" ? 0 : 195;
  packet.style.transform = `translateX(${reduced.matches ? 97.5 : to}px)`;
  if (!reduced.matches) {
    packet.animate([
      { transform: `translateX(${from}px)` },
      { transform: `translateX(${to}px)` },
    ], { duration: 650 / Number(speed.value), easing: "ease-in-out" });
  }
}

function render() {
  const step = STEPS[index];
  const previous = STEPS[Math.max(0, index - 1)];
  const [start, end] = traces[trace];
  get("step-title").textContent = step.title;
  get("step-detail").textContent = step.detail;
  get("progress").textContent = `Step ${index - start} of ${end - start}`;
  play.disabled = playing || index === end;
  pause.disabled = !playing;
  next.disabled = index === end;
  get("step-status").setAttribute("aria-live", playing ? "off" : "polite");
  for (const phase of document.querySelectorAll("[data-phase]")) {
    if (phase.dataset.phase === step.phase) phase.setAttribute("aria-current", "step");
    else phase.removeAttribute("aria-current");
  }

  for (const part of partButtons) part.classList.toggle("active", step.components.includes(part.dataset.component));
  const { address, control, data, inbound } = step.bus;
  get("signal-address").textContent = address === undefined ? "Idle" : `${address} · CPU → memory`;
  get("signal-data").textContent = data === undefined ? "Idle" : `${data} · ${inbound ? "memory → CPU" : "CPU → memory"}`;
  get("signal-control").textContent = control === undefined ? "Idle" : `${control} · CPU → memory`;
  paintBus("address", address, "out");
  paintBus("data", data, inbound ? "in" : "out");
  paintBus("control-bus", control, "out");

  for (const cell of registerCells) {
    const key = cell.dataset.register;
    cell.textContent = step.registers[key] ?? "—";
    cell.classList.toggle("changed", step.changed.includes(key));
  }
  for (const row of memoryRows) {
    const address = Number(row.dataset.address);
    row.querySelector("[data-word]").textContent = step.memory[address];
    row.classList.toggle("current-instruction", address === step.instruction);
    row.classList.toggle("accessed", address === step.address);
    row.classList.toggle("changed", step.memory[address] !== previous.memory[address]);
    const header = row.querySelector("th");
    if (address === step.instruction) header.setAttribute("aria-current", "step");
    else header.removeAttribute("aria-current");
  }
  for (const cell of document.querySelectorAll("[data-diagram-word]")) {
    const address = Number(cell.dataset.diagramWord);
    cell.textContent = step.memory[address];
    cell.classList.toggle("selected-word", address === step.address);
  }
  paintDatapath(step);
}

function schedule() {
  clearTimeout(timer);
  if (playing) timer = setTimeout(advance, 1550 / Number(speed.value));
}

function advance() {
  const end = traces[trace][1];
  index = Math.min(index + 1, end);
  if (index === end) playing = false;
  render();
  schedule();
}

play.addEventListener("click", () => {
  playing = true;
  if (index === traces[trace][0]) {
    advance();
  } else {
    for (const packet of document.querySelectorAll(".packet")) {
      for (const animation of packet.getAnimations()) animation.play();
    }
    if (currentMoves.length && dataStarted === undefined) animateDatapath(performance.now());
    play.disabled = true;
    pause.disabled = false;
    get("step-status").setAttribute("aria-live", "off");
    schedule();
  }
  pause.focus();
});
pause.addEventListener("click", () => {
  playing = false;
  clearTimeout(timer);
  pauseDatapath();
  for (const packet of document.querySelectorAll(".packet")) {
    for (const animation of packet.getAnimations()) animation.pause();
  }
  play.disabled = false;
  pause.disabled = true;
  get("step-status").setAttribute("aria-live", "polite");
  play.focus();
});
next.addEventListener("click", () => {
  playing = false;
  advance();
});
get("reset").addEventListener("click", () => {
  playing = false;
  index = traces[trace][0];
  schedule();
  render();
});
const traceButtons = [...document.querySelectorAll("[data-trace]")];
for (const button of traceButtons) button.addEventListener("click", () => {
  if (trace === button.dataset.trace) return;
  tracePositions[trace] = index;
  trace = button.dataset.trace;
  index = tracePositions[trace];
  playing = false;
  schedule();
  for (const choice of traceButtons) choice.setAttribute("aria-pressed", String(choice === button));
  render();
});
speed.addEventListener("change", schedule);
reduced.addEventListener("change", render);
selectPart("cpu");
render();
