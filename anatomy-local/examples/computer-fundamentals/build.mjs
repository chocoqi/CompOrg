import { readFileSync } from "node:fs";
import { figureSvg, pageHtml } from "../../kit/iso-kit.mjs";
import { kitScript, turnScript } from "../../scripts/inline-kit.mjs";
import { writeFigure } from "../../scripts/write-figure.mjs";
import { chapter, chapters, software, system, inside, performance } from "./chapters.mjs";
import { hardware } from "./hardware.mjs";
import { loadSsdAsset } from "./ssd-asset.mjs";
import { lesson } from "./model.mjs";

const labels = [
  ["cpu", "CPU"], ["control", "Control unit"], ["alu", "ALU"], ["registers", "Registers"],
  ["memory", "Main memory"], ["address", "Address bus"], ["data", "Data bus"], ["control-bus", "Control bus"],
];
const nameOf = (id) => labels.find(([key]) => key === id)[1];

const part = (id, artwork) =>
  `<g class="component ${id}" data-component="${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${nameOf(id)}">${artwork}</g>`;
const units = {
  control: '<rect x="-33" y="-27" width="66" height="55" rx="3"/><text y="-7">Decode</text><text y="13">Sequence</text>',
  alu: '<path class="symbol-boundary" d="M-34-24H-9L0-14 9-24H34L22 22H-22Z"/><text y="8">ADD</text>',
  registers: '<rect x="-42" y="-32" width="84" height="64" rx="3"/><path d="M-42-11h84M-42 11h84M0-32v64"/><text x="-21" y="-17">PC</text><text x="21" y="-17">IR</text><text x="-21" y="5">MAR</text><text x="21" y="5">MDR</text><text x="-21" y="26">R1</text><text x="21" y="26">R2</text>',
};
const chip = (id, x) => part(id, `<g class="unit-symbol" transform="translate(${x} 151)">${units[id]}</g><text x="${x}" y="200">${nameOf(id)}</text>`);
const lane = (id, y) => part(id, `
  <path class="lane-hit" d="M340 ${y}H535"/>
  <path class="lane-wire" d="M340 ${y}H535"/>
  <text class="lane-label" x="437" y="${y - 12}">${nameOf(id)}</text>
  <text class="lane-arrow" data-lane-arrow="${id}" x="437" y="${y + 17}"></text>
  <circle class="packet" cx="340" cy="${y}" r="6"/>`);

const svg = figureSvg({
  width: 780, height: 255,
  label: "CPU and main memory connected by three buses. Select a component to learn about it.",
  body: `
    <rect class="cpu-outline" x="24" y="29" width="316" height="200" rx="14"/>
    <rect class="memory-outline" x="535" y="29" width="220" height="212" rx="14"/>
    ${part("cpu", '<rect class="cpu-tab" x="39" y="43" width="65" height="31" rx="6"/><text x="71" y="64">CPU</text>')}
    <path class="functional-link" d="M83 122V98H281V117M182 98v27"/>
    <path class="functional-link values-link" d="M215 151h23m-6-4 6 4-6 4 M215 161h23m-17-4-6 4 6 4"/>
    ${chip("control", 83)}${chip("alu", 182)}${chip("registers", 281)}
    ${lane("address", 99)}${lane("data", 141)}${lane("control-bus", 183)}
    ${part("memory", `<g class="unit-symbol"><rect x="565" y="75" width="160" height="116" rx="4"/>
      <path d="M565 104h160M565 132h160M565 160h160M622 75v116"/>
      <text x="593" y="94">Address</text><text x="673" y="94">Word</text>
      ${[16, 17, 18].map((address, position) => `<text x="593" y="${123 + position * 28}">${address}</text><text x="673" y="${123 + position * 28}" data-diagram-word="${address}"></text>`).join("")}
      </g><text x="645" y="213">Main memory</text><text class="small-label" x="645" y="232">Three data locations shown</text>`)}
  `,
}).replace('role="img"', 'role="group"');

const registerRows = [
  ["PC", "Program counter"], ["MAR", "Memory address register"], ["MDR", "Memory data register"],
  ["IR", "Instruction register"], ["R1", "General-purpose register"], ["R2", "General-purpose register"],
].map(([key, label]) => `<tr><th scope="row"><code>${key}</code><small>${label}</small></th><td data-register="${key}">—</td></tr>`).join("");
const memoryRows = [0, 1, 2, 3, 4, 16, 17, 18].map(address =>
  `<tr data-address="${address}"><th scope="row"><code>${address}</code></th><td data-word>—</td><td>${address < 5 ? "Instruction" : address === 18 ? "Result" : "Operand"}</td></tr>`).join("");
const style = readFileSync(new URL("lesson.css", import.meta.url), "utf8");
const runtime = ["datapath.js", "live.js", "expansion.js", "geometry.js", "hardware-surfaces.js", "ssd-render.js", "inspect.js"]
  .map((file) => readFileSync(new URL(file, import.meta.url), "utf8")).join("\n");
const title = "Section 1: Computer System Fundamentals";
const execution = chapter(3, `
<section class="architecture" aria-labelledby="architecture-title">
  <div class="section-heading">
    <h2 id="architecture-title">Von Neumann architecture</h2>
    <p>Simplified logical model. Select a component or bus to inspect its role.</p>
  </div>
  <div class="simulator">
    <div class="toolbar trace-switch" role="group" aria-label="Execution trace">
      <button type="button" data-trace="full" aria-pressed="true">Full program</button>
      <button type="button" data-trace="read" aria-pressed="false">Read memory</button>
      <button type="button" data-trace="write" aria-pressed="false">Write memory</button>
    </div>
    <div class="toolbar" role="group" aria-label="Execution controls">
      <button id="play" class="primary" type="button">Play</button>
      <button id="pause" type="button" disabled>Pause</button>
      <button id="next" type="button">Next step</button>
      <button id="reset" type="button">Reset</button>
      <div class="speed-control">
        <label for="speed">Speed</label>
        <select id="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
      </div>
      <span id="progress" class="progress"></span>
    </div>
    <div class="toolbar diagram-switch" role="group" aria-label="Execution diagram">
      <button id="show-buses" type="button" aria-controls="bus-diagram" aria-pressed="true">System buses</button>
      <button id="show-datapath" type="button" aria-controls="cpu-diagram" aria-pressed="false">CPU datapath</button>
    </div>
    <div id="bus-diagram" class="schematic">${svg}</div>
    <div id="cpu-diagram" class="datapath" hidden>
      <svg id="datapath-svg" viewBox="0 0 580 260" role="img" aria-label="Functional view of the active register and memory paths"></svg>
      <div class="pad"><p id="datapath-idle">No transfer is active.</p>
        <ul id="datapath-values" aria-label="Values on active paths"></ul>
      </div>
    </div>
    <ul class="bus-status" aria-label="Current bus signals">
      <li class="address"><b>Address</b><span id="signal-address">Idle</span></li>
      <li class="data"><b>Data</b><span id="signal-data">Idle</span></li>
      <li class="control-bus"><b>Control</b><span id="signal-control">Idle</span></li>
    </ul>
  </div>
  <div class="inspector" aria-live="polite">
    <h3 id="part-title">CPU</h3><p id="part-description"></p>
  </div>
  <p class="model-note">The CPU initiates these transfers. The address selects a word, the control signal requests Read or Write, and the data bus carries the word in the appropriate direction. Real systems use a memory controller and may use separate links, channels and request queues.</p>
</section>
<div class="lesson-grid">
  <section class="panel execution" aria-labelledby="cycle-title">
    <h2 id="cycle-title">Fetch–decode–execute cycle</h2>
    <ol class="phases"><li data-phase="Fetch">Fetch</li><li data-phase="Decode">Decode</li><li data-phase="Execute">Execute</li></ol>
    <div id="step-status" aria-live="polite" aria-atomic="true"><h3 id="step-title"></h3><p id="step-detail"></p></div>
    <p id="step-next" class="model-note"></p>
    <p class="model-note">This teaching CPU uses one word per address. Each step shows the values after one modeled action. Real CPUs may overlap these actions or use different timing.</p>
  </section>
  <div class="lesson-state">
    <section class="panel">
      <h2 id="register-title">CPU registers</h2>
      <table aria-labelledby="register-title"><thead><tr><th scope="col">Register</th><th scope="col">Value</th></tr></thead><tbody>${registerRows}</tbody></table>
    </section>
    <section class="panel">
      <h2 id="memory-title">Main memory</h2>
      <table aria-labelledby="memory-title"><thead><tr><th scope="col">Address</th><th scope="col">Word</th><th scope="col">Use</th></tr></thead><tbody>${memoryRows}</tbody></table>
      <p class="model-note">Brackets mean “the word at this address.” Only the addresses used in this lesson are shown.</p>
    </section>
  </div>
</div>`);

const body = `<style>${style}</style>
<header class="lesson-header">
  <p class="lesson-section">Computer Organization · Section 1</p>
  <h1>Computer System Fundamentals</h1>
  <p>Follow a Von Neumann computer as it loads 7 and 5 from memory, adds them in the CPU, and stores the result.</p>
  <p class="lesson-overview">A computer works as a system. Storage supplies programs, main memory holds instructions and working data, and the CPU transforms that data. Input and output connect the system to its surroundings. <a href="#system">See how the components connect.</a></p>
</header>
<nav class="subsections" aria-label="Section 1 subsections">
  ${chapters.map(([id, label], index) => `<a href="#${id}"><span>1.${index + 1}</span> ${label}</a>`).join("")}
</nav>
${software}${system}${inside}${execution}${performance}`;

writeFigure("computer-fundamentals.html", pageHtml({
  title, theme: "light", width: 1200, body,
  script: `${kitScript()}\n${turnScript()}\nconst STEPS = ${JSON.stringify(lesson())};
const HARDWARE = ${JSON.stringify(hardware)};
const SSD_ASSET = ${JSON.stringify(loadSsdAsset())};
${runtime}`,
}));
