const program = [
  { op: "LOAD", reg: "R1", address: 16, text: "LOAD R1, [16]" },
  { op: "LOAD", reg: "R2", address: 17, text: "LOAD R2, [17]" },
  { op: "ADD", text: "ADD R1, R2" },
  { op: "STORE", reg: "R1", address: 18, text: "STORE R1, [18]" },
  { op: "HALT", text: "HALT" },
];

export function lesson() {
  const memory = Object.fromEntries(program.map((instruction, address) => [address, instruction.text]));
  Object.assign(memory, { 16: 7, 17: 5, 18: 0 });
  const registers = { PC: 0, MAR: null, MDR: null, IR: null, R1: 0, R2: 0 };
  const description = {
    LOAD: (i) => `Read memory address ${i.address} into ${i.reg}.`,
    ADD: () => "Add R1 and R2, then put the sum in R1.",
    STORE: (i) => `Write ${i.reg} to memory address ${i.address}.`,
    HALT: () => "Stop after this instruction.",
  };
  const steps = [];
  function record(phase, title, detail, { components = [], bus = {}, address = null } = {}) {
    const previous = steps.at(-1)?.registers ?? registers;
    const changed = Object.keys(registers).filter((key) => registers[key] !== previous[key]);
    steps.push({ phase, title, detail, components, bus, address, changed, registers: { ...registers }, memory: { ...memory }, instruction });
  }
  let instruction = null;
  record("Ready", "Start at address 0", "The program and its data are in the same main memory. Next step starts fetching the first instruction.");
  for (const [pc, i] of program.entries()) {
    instruction = pc;
    registers.MAR = registers.PC;
    record("Fetch", "Request the instruction", `Copy PC into MAR. The CPU sends address ${pc} and asserts Read.`,
      { components: ["control", "registers", "memory"], bus: { address: pc, control: "Read" }, address: pc });
    registers.MDR = memory[pc];
    record("Fetch", "Receive the instruction word", "Memory sends the word at MAR back on the data bus. The CPU captures it in MDR.",
      { components: ["memory", "registers"], bus: { data: registers.MDR, inbound: true }, address: pc });
    registers.IR = registers.MDR;
    registers.PC++;
    record("Fetch", "Latch the instruction", `Copy MDR into IR and advance PC to ${registers.PC}, the next sequential address.`,
      { components: ["control", "registers"] });
    record("Decode", `Decode ${i.op}`, `The control unit interprets IR. ${description[i.op](i)}`,
      { components: ["control", "registers"] });

    if (i.op === "LOAD") {
      registers.MAR = i.address;
      record("Execute", "Request the operand", `Copy address ${i.address} from the instruction into MAR and assert Read again. This time the word is an operand.`,
        { components: ["control", "registers", "memory"], bus: { address: i.address, control: "Read" }, address: i.address });
      registers.MDR = memory[i.address];
      record("Execute", "Receive the operand", `Memory returns ${registers.MDR} on the data bus and the CPU captures it in MDR.`,
        { components: ["memory", "registers"], bus: { data: registers.MDR, inbound: true }, address: i.address });
      registers[i.reg] = registers.MDR;
      record("Execute", `Load ${i.reg}`, `Copy ${registers.MDR} from MDR into ${i.reg} inside the CPU.`, { components: ["registers"] });
    } else if (i.op === "ADD") {
      const { R1, R2 } = registers;
      registers.R1 = R1 + R2;
      record("Execute", "Add in the ALU", `The ALU adds ${R1} + ${R2}. The CPU writes ${registers.R1} back into R1. No main-memory bus transfer is needed.`,
        { components: ["alu", "registers"] });
    } else if (i.op === "STORE") {
      registers.MAR = i.address;
      registers.MDR = registers[i.reg];
      record("Execute", "Prepare the write", `Copy destination ${i.address} into MAR and the value ${registers.MDR} from ${i.reg} into MDR.`,
        { components: ["control", "registers"] });
      memory[i.address] = registers.MDR;
      record("Execute", "Write the result to memory", `The CPU presents address ${i.address} and value ${registers.MDR} on the buses and asserts Write. Memory stores the value at that address.`,
        { components: ["control", "registers", "memory"], bus: { address: i.address, control: "Write", data: registers.MDR }, address: i.address });
    } else {
      record("Execute", "Halt", `The control unit stops. Memory address 18 now holds ${memory[18]}.`, { components: ["control"] });
    }
  }
  return steps.map((step, index) => ({
    ...step,
    transfers: datapath(step, steps[index - 1]),
    next: steps[index + 1]?.title ?? "Execution is complete.",
  }));
}

function datapath(step, previous) {
  const r = step.registers;
  const link = (from, to, value, kind, after = 0) => ({ from, to, value, kind, after });
  switch (step.title) {
    case "Request the instruction":
      return [link("PC", "MAR", r.MAR, "address"), link("MAR", "Memory", r.MAR, "address", 1), link("Control", "Memory", "Read", "control", 1)];
    case "Receive the instruction word":
      return [link("Memory", "MDR", r.MDR, "instruction")];
    case "Latch the instruction":
      return [link("MDR", "IR", r.IR, "instruction"), link("PC", "PC", r.PC, "address")];
    case "Request the operand":
      return [link("IR", "MAR", r.MAR, "address"), link("MAR", "Memory", r.MAR, "address", 1), link("Control", "Memory", "Read", "control", 1)];
    case "Receive the operand":
      return [link("Memory", "MDR", r.MDR, "data")];
    case "Load R1":
    case "Load R2":
      return [link("MDR", step.title.slice(-2), r.MDR, "data")];
    case "Add in the ALU":
      return [link("R1", "ALU", previous.registers.R1, "data"), link("R2", "ALU", r.R2, "data"), link("ALU", "R1", r.R1, "data", 1)];
    case "Prepare the write":
      return [link("IR", "MAR", r.MAR, "address"), link("R1", "MDR", r.MDR, "data")];
    case "Write the result to memory":
      return [link("MAR", "Memory", step.address, "address"), link("MDR", "Memory", r.MDR, "data"), link("Control", "Memory", "Write", "control")];
    case "Halt":
      return [link("IR", "Control", r.IR, "instruction")];
    default:
      return step.phase === "Decode" ? [link("IR", "Control", r.IR, "instruction")] : [];
  }
}
