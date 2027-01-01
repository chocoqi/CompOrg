export const chapters = [
  ["software", "From software to hardware"], ["system", "System architecture"],
  ["cpu", "Inside the CPU"], ["execution", "Instruction execution"],
  ["performance", "Clock and performance"],
];

export function chapter(index, content) {
  const [id, title] = chapters[index];
  const link = (position, direction) => {
    const [target, label] = chapters[position];
    return `<a class="${position > index ? "next-chapter" : "previous-chapter"}" href="#${target}">${direction} ${label}</a>`;
  };
  return `<section id="${id}" class="chapter" aria-labelledby="${id}-heading">
    <header><span class="lesson-section">1.${index + 1}</span><h2 id="${id}-heading">${title}</h2></header>
    ${content}
    <nav class="chapter-links" aria-label="Adjacent subsections">
      ${index > 0 ? link(index - 1, "←") : ""}
      ${index < chapters.length - 1 ? link(index + 1, "→") : ""}
    </nav></section>`;
}

export const software = chapter(0, `
  <p><strong>Architecture</strong> is the programmer-visible contract, including instructions and registers. <strong>Organization</strong> is how the hardware implements that contract, including datapaths, caches, and timing. Two CPUs can implement the same instruction set with different organizations.</p>
  <div class="workbench">
    <div class="toolbar" role="group" aria-label="Program representation">
      <button type="button" data-layer="0">High-level source</button><button type="button" data-layer="1">Assembly</button>
      <button type="button" data-layer="2">Machine words</button><button type="button" data-layer="3">Hardware</button>
    </div>
    <div class="split pad"><pre id="layer-code" aria-label="Program representation"></pre><div><h3 id="layer-title"></h3><p id="layer-detail"></p><a href="#execution">Trace this program in the CPU →</a></div></div>
  </div>
`);

export const system = chapter(1, `
  <p>In a stored-program computer, instructions live in memory and can be fetched by the CPU. Switch architectures to see which paths the CPU uses.</p>
  <div class="workbench">
    <div class="toolbar" role="group" aria-label="Architecture and launch">
      <button type="button" data-architecture="von">Von Neumann</button><button type="button" data-architecture="harvard">Harvard</button>
      <button id="launch" type="button">Next launch step</button><button id="launch-reset" type="button">Reset launch</button>
    </div>
    <div class="system-view">
      <svg viewBox="0 0 680 230" role="img" aria-label="Communication paths between storage, memory, CPU, and input and output">
        <path id="system-load" class="system-wire" d="M130 75H260"/><path id="system-fetch" class="system-wire" d="M422 75H548"/>
        <path id="system-data" class="system-wire" d="M422 147H500V100H548"/><path id="system-io" class="system-wire" d="M340 202H600V112"/>
        <g class="system-node"><rect x="12" y="46" width="118" height="58" rx="6"/><text x="71" y="79">SSD</text></g>
        <g class="system-node"><rect x="260" y="46" width="162" height="58" rx="6"/><text id="system-memory" x="341" y="79">Shared main memory</text></g>
        <g id="system-separate" class="system-node" hidden><rect x="260" y="119" width="162" height="56" rx="6"/><text x="341" y="151">Data memory</text></g>
        <g class="system-node"><rect x="548" y="46" width="118" height="66" rx="6"/><text x="607" y="83">CPU</text></g>
        <g class="system-node"><rect x="193" y="181" width="147" height="40" rx="6"/><text x="267" y="205">I/O controllers</text></g>
        <circle id="system-packet" r="5" hidden/>
      </svg>
    </div>
    <div class="pad"><p id="architecture-detail"></p><p id="launch-detail" aria-live="polite"></p></div>
  </div>
  <p>The <strong>address bus</strong> identifies the selected location, the <strong>data bus</strong> carries words, and the <strong>control bus</strong> carries signals such as Read and Write. I/O controllers connect peripherals like keyboards and displays through system interconnects.</p>
  <h3>Inspect physical hardware</h3>
  <p>The models show where components sit and what they connect to. The logical views show the same components’ roles in this program.</p>
  <div class="workbench">
    <div class="toolbar" role="group" aria-label="Hardware inspection">
      <button type="button" data-hardware="ram">RAM</button><button type="button" data-hardware="cpu">CPU</button><button type="button" data-hardware="ssd">SSD</button>
      <button type="button" data-hardware="board">Motherboard and I/O</button><button type="button" id="hardware-mode">Logical view</button>
    </div>
    <div class="split">
      <div class="pad hardware-notes">
        <h4 id="hardware-product"></h4><p id="hardware-spec" class="model-note"></p>
        <p class="model-note"><span id="hardware-credit">Simplified educational reconstruction. The manufacturer did not supply this model.</span> <a id="hardware-source" target="_blank" rel="noopener noreferrer">Manufacturer reference ↗</a></p>
        <div id="camera-tools" class="camera-tools" role="group" aria-label="Camera">
          <button type="button" data-camera="left" aria-label="Rotate left">←</button><button type="button" data-camera="right" aria-label="Rotate right">→</button>
          <button type="button" data-camera="out" aria-label="Zoom out">−</button><button type="button" data-camera="in" aria-label="Zoom in">+</button>
          <button type="button" data-camera="pan-left" aria-label="Pan left">Pan ←</button><button type="button" data-camera="pan-right" aria-label="Pan right">Pan →</button>
          <button type="button" data-camera="reset">Reset camera</button>
          <label>Angle <select id="hardware-angle"><option value="custom" disabled>Custom</option><option value="iso" selected>Isometric</option><option value="front">Front</option><option value="rear">Back</option><option value="left">Left</option><option value="right">Right</option><option value="top">Top</option><option value="bottom">Bottom</option></select></label>
        </div>
        <button type="button" id="hardware-exploded" hidden>Lift heat spreader</button>
        <p id="camera-hint" class="model-note">Drag to rotate. Shift-drag pans. With the model focused, arrow keys rotate, Shift + arrows pan, and + or − zoom.</p>
        <div id="hardware-parts" class="camera-tools" aria-label="Select a hardware part"></div>
        <h4 id="hardware-title"></h4><p id="hardware-description" aria-live="polite"></p><a id="hardware-link" href="#execution">See it in the execution trace →</a>
      </div>
      <div class="hardware-stage"><svg id="hardware-svg" viewBox="0 0 620 390" role="group" aria-label="Selectable orthographic 3D hardware parts" tabindex="0"></svg><div id="hardware-logic" class="pad" hidden></div></div>
    </div>
  </div>
`);

export const inside = chapter(2, `
  <p>The CPU’s internal datapath connects registers and the ALU. These are functional units on the processor die. The control unit selects sources and destinations and enables actions such as latching a register or starting a memory read.</p>
  <dl class="definitions">
    <div><dt>PC → MAR</dt><dd>The program counter supplies the address to fetch. MAR holds the address for the current memory access.</dd></div>
    <div><dt>Memory → MDR → IR</dt><dd>MDR buffers the returned word. IR holds the instruction while the control unit decodes it. Operand reads update MDR without overwriting IR.</dd></div>
    <div><dt>R1, R2 → ALU → R1</dt><dd>General-purpose registers supply operands. The ALU computes a sum which the CPU writes back to R1.</dd></div>
    <div><dt>R1 → MDR → Memory</dt><dd>For a store, MDR holds the data while MAR identifies where to write it.</dd></div>
  </dl>
  <p><a href="#execution">Follow these transfers in the live CPU datapath →</a></p>
`);

export const performance = chapter(4, `
  <p>A clock provides a repeating timing signal. One cycle spans two consecutive rising edges. Frequency counts cycles per second. An instruction may take several cycles, and overlapping instructions can raise throughput.</p>
  <div class="workbench split">
    <div class="pad">
      <h3>Clock waveform</h3><label for="clock-rate">Frequency</label> <input id="clock-rate" type="range" min="1" max="5" value="2" step="0.5">
      <svg id="clock-svg" viewBox="0 0 480 115" role="img" aria-label="Square waveform over two nanoseconds"><path d="M24 88H456" class="axis"/><path id="waveform"/><line id="clock-cursor" x1="24" x2="24" y1="12" y2="88"/><text x="24" y="108">0 ns</text><text x="423" y="108">2 ns</text></svg>
      <p id="clock-detail"></p><button id="clock-step" type="button">Mark next rising edge</button>
    </div>
    <div class="pad">
      <h3>Execution time calculator</h3><p><code>Time = instruction count × CPI ÷ frequency</code></p>
      <div class="calculator">
        <span></span><strong>CPU A</strong><strong>CPU B</strong>
        <label for="count-a">Instructions</label><input id="count-a" aria-label="CPU A instructions" type="number" min="1" value="1000000000"><input id="count-b" aria-label="CPU B instructions" type="number" min="1" value="1000000000">
        <label for="cpi-a">Average CPI</label><input id="cpi-a" aria-label="CPU A average CPI" type="number" min="0.01" step="0.1" value="1"><input id="cpi-b" aria-label="CPU B average CPI" type="number" min="0.01" step="0.1" value="2">
        <label for="ghz-a">Clock (GHz)</label><input id="ghz-a" aria-label="CPU A frequency in GHz" type="number" min="0.01" step="0.1" value="2"><input id="ghz-b" aria-label="CPU B frequency in GHz" type="number" min="0.01" step="0.1" value="3">
      </div>
      <p id="performance-result" aria-live="polite"></p>
    </div>
  </div>
  <p><strong>Latency</strong> is the time from start to finish for one task. <strong>Throughput</strong> is completed work per unit time. Overlapping jobs can increase throughput without shortening one job’s latency. Compare CPU A and CPU B to see how CPI can outweigh a faster clock.</p>
`);

