import { mainboard, memoryModule, processor } from "./reconstructed-hardware.mjs";

export const hardware = {
  ram: memoryModule,
  cpu: processor,
  ssd: {
    product: "M.2 SSD (Free)",
    source: "https://sketchfab.com/3d-models/m2-ssd-free-9965ed46375b49ee9b6f13c072fb51b4",
    creator: "PolyDavid",
    license: "CC BY 4.0",
    spec: "Generic M.2 educational model · commercial model identity unverified",
    scale: 3.9,
    logic: ["Persistent block storage", "The SSD stores program files without power. The operating system asks its controller to read blocks and makes executable instructions available in RAM. The CPU fetches the instructions from memory."],
    parts: [
      { label: "M.2 board", description: "The printed circuit board routes power and signals between the M.2 connector and components on the drive." },
      { label: "Edge connector", description: "Gold fingers connect the drive to the motherboard socket. The off-center notch keys the connector." },
      { label: "Mounting end", description: "The semicircular cutout at the opposite end secures the module to the motherboard standoff." },
      { label: "Component-side label", description: "The label covers part of the component side. The model does not verify which underlying package is the controller, flash, or cache." },
    ],
  },
  board: mainboard,
};
