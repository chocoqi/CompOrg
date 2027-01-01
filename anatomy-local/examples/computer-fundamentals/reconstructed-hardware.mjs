// Meshes in millimetres. Reference photos inform the geometry and are not embedded.
const rect = (x, y, w, h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const clipped = (x,y,w,h,r) => [[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]];
const ring = (x,y,r,n=16) => Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).flat();
const prism = (outline,z,h,material) => ({outline,z,h,material});
const block = (x,y,z,w,d,h,material) => prism(rect(x,y,w,d),z,h,material);
const surface = (outline,z,material,bottom=false) => ({outline,z,material,bottom});
const group = (label,description,shapes) => ({label,description,shapes});
const chip = (x,y,z,w,d,h) => [
  prism(clipped(x,y,w,d,Math.min(.65,w*.08,d*.08)),z,h,"epoxy"),
  surface(rect(x+w*.18,y+d*.43,w*.44,Math.max(.13,d*.04)),z+h+.008,"chip-mark"),
  surface(ring(x+w*.18,y+d*.20,Math.min(.4,w*.06),8),z+h+.009,"chip-mark"),
];
const passive = (x,y,z,w,d,h,material="ceramic") => [
  block(x,y,z,w,d,h,material),
  block(x-.12,y-.04,z,w*.19+.12,d+.08,h*.72,"tin"),
  block(x+w*.81,y-.04,z,w*.19+.12,d+.08,h*.72,"tin"),
];
function mark(text,x,y,z,size,material="legend") {
  // Single-stroke technical lettering for the physical markings.
  const glyph = {
    A:["0134","25"], B:["014350","253"], C:["1034"], D:["01430"], E:["1034","25"], G:["103452"], H:["03","14","25"],
    I:["01","34","67"], K:["03","2574"], L:["034"], M:["03614"], N:["0314"], O:["01340"], P:["031052"], R:["031052","24"],
    S:["102543"], T:["01","67"], U:["0341"], V:["071"], W:["03741"], X:["04","13"], Y:["061","67"],
    "0":["01340"],"1":["67"],"2":["015234"],"3":["01543","25"],"4":["025","14"],"5":["102543"],"6":["1025432"],"7":["013"],
    "8":["01340","25"],"9":["250154"],"-":["25"],"+":["25","67"],".":["77"]," ":[],
  };
  const points=[[0,0],[1,0],[0,.5],[0,1],[1,1],[1,.5],[.5,0],[.5,1]];
  return [...text].flatMap((letter,i)=>(glyph[letter]??[]).flatMap(stroke=>[...stroke].slice(1).map((digit,j)=>{
    const a=points[+stroke[j]], b=points[+digit];
    return line(x+(i*1.47+a[0])*size,y+a[1]*size,x+(i*1.47+b[0])*size,y+b[1]*size,z,size*.095,material);
  })));
}
function line(x,y,tx,ty,z,width,material) {
  const length=Math.hypot(tx-x,ty-y)||1;
  const u=-(ty-y)*width/(2*length), v=(tx-x)*width/(2*length);
  return surface([[x-u,y-v],[tx-u,ty-v],[tx+u,ty+v],[x+u,y+v]],z,material);
}

const cpuOutline = [
  [-18.75,-22.5],[-7.95,-22.5],[-7.65,-21.95],[-7.05,-21.65],[-6.4,-21.95],[-6.1,-22.5],
  [9.1,-22.5],[9.4,-21.95],[10,-21.65],[10.7,-21.95],[11,-22.5],[18.75,-22.5],[18.75,22.5],
  [11,22.5],[10.7,21.95],[10,21.65],[9.4,21.95],[9.1,22.5],[-6.1,22.5],[-6.4,21.95],[-7.05,21.65],[-7.65,21.95],[-7.95,22.5],[-18.75,22.5],
];
const lidFoot = [[-12.2,-20.7],[12.2,-20.7],[15.35,-18.25],[15.5,-9.3],[17.65,-6.6],[18.15,-5.3],[18.15,5.3],[17.65,6.6],[15.5,9.3],[15.35,18.25],[12.2,20.7],[-12.2,20.7],[-15.35,18.25],[-15.5,9.3],[-17.65,6.6],[-18.15,5.3],[-18.15,-5.3],[-17.65,-6.6],[-15.5,-9.3],[-15.35,-18.25]];
const padSites = repeat(48,j=>repeat(40,i=>{
  const x=(i-19.5)*.86+(j%2?.16:0), y=(j-23.5)*.862;
  if(Math.abs(x)<7.1 && Math.abs(y)<12.8 || Math.abs(x)>15.9 && Math.abs(y)>19.4) return [];
  return [surface(clipped(x-.31,y-.34,.62,.68,.135),-.022,"pad",true)];
}));
export const processor = {
  product:"Intel Core i9-13900K",
  source:"https://www.intel.com/content/www/us/en/products/sku/230496/intel-core-i913900k-processor-36m-cache-up-to-5-80-ghz/specifications.html",
  spec:"FCLGA1700 · 45.0 × 37.5 mm · educational package reconstruction",
  scale:4.4,
  logic:["CPU datapath","The control unit decodes IR, directs register transfers and selects the ALU function. The program uses the ALU to add 7 and 5."],
  parts:[
    group("Notched package substrate","The blue-green laminate routes signals to the underside lands. Paired edge notches align it with the LGA1700 socket.",[prism(cpuOutline,0,1.06,"cpu-pcb")]),
    group("Nickel-plated heat spreader","The flared metal lid conducts heat from the silicon toward the cooler. Lift it to inspect the substrate. The die layout is omitted.",[
      prism(lidFoot,1.06,.65,"nickel"),
      {...prism(clipped(-14.65,-19.8,29.3,39.6,1.9),1.72,2.37,"nickel"), bevel:.82},
      ...repeat(14,i=>surface(rect(-12.7,-16+i*2.34,25.4,.055),4.096,"nickel-grain")),
      ...mark("CORE I9",-8.7,-7.7,4.11,1.5,"etched"), ...mark("I9-13900K",-8.7,-3.9,4.11,1.18,"etched"),
    ]),
    group("Flat gold lands","LGA socket springs touch these flat pads. The modeled pattern shows the contact field and open center. It is not an electrical land map.",padSites),
    group("Pin-one corner","The triangular mark orients the processor with the socket’s pin-one mark.",[surface([[-18.2,20.2],[-16.4,21.98],[-18.2,21.98]],1.077,"pad")]),
    group("Underside passives","The photographed center contains surface-mounted passives for the package power network. Their exact quantities and values are simplified.",[
      ...repeat(11,i=>[-5.9,-4.9,4.1,5.1].map(x=>({x,y:i*1.79-9.2}))),
      ...repeat(4,i=>[-1.65,.2,2.05].map(x=>({x,y:i*5.6-8.6,large:true}))),
    ].flatMap(({x,y,large})=>passive(x,y,-(large?.29:.19),large?1.02:.48,large?.79:.33,large?.29:.19))),
  ],
};

const dramBoard = [[-66.675,-15.66],[66.675,-15.66],[66.675,-5.4],[65.25,-5.4],[65.25,-2.1],[66.675,-2.1],[66.675,1.1],[65.25,1.1],[65.25,4.45],[66.675,4.45],[66.675,15.66],[2.65,15.66],[2.65,13.55],[1.95,12.8],[.95,12.8],[.25,13.55],[.25,15.66],[-66.675,15.66],[-66.675,4.45],[-65.2,4.45],[-65.2,1.1],[-66.675,1.1],[-66.675,-2.1],[-65.2,-2.1],[-65.2,-5.4],[-66.675,-5.4]];
const dramX=[-61,-47.2,-33.4,-19.6,9.6,23.4,37.2,51];
const fingers = repeat(144,i=>{
  const x=-64.7+i*.893+(i>=72?2.9:0);
  const r=clipped(x,13.35,.66,2.11,.12);
  return [surface(r,1.22,"pad"),surface(r,-.018,"pad",true)];
});
export const memoryModule = {
  product:"Crucial DDR5 16 GB CT16G48C40U5.M8A1",
  source:"https://www.tweaktown.com/reviews/10125/crucial-ddr5-4800-32gb-dual-channel-memory-kit/index.html",
  spec:"DDR5-4800 CL40 · 288-pin UDIMM · photographed M8A1 single-sided revision",
  scale:2.55,
  logic:["RAM address space","The memory controller maps CPU addresses to memory channels, ranks, banks, rows and columns. The lesson shows addresses 0–4 for instructions and 16–18 for data."],
  parts:[
    group("Bare DDR5 PCB","This revision has a dark, approximately 133.35 × 31.32 mm board. A thin laminate and rear test pads are modeled. Hidden routing is omitted.",[
      prism(dramBoard,0,1.2,"black-pcb"),
      ...repeat(3,i=>[surface(ring(-57+i*.85,-5.3,.26,8),-.01,"pad",true),surface(ring(54+i*.84,-5.3,.26,8),-.01,"pad",true)]),
    ]),
    group("Eight ×8 Micron DRAM packages","The photographed 1Rx8 module places all eight packages on one face. The rear does not carry a second rank.",dramX.flatMap(x=>chip(x,2.1,1.2,11.1,10.15,.91))),
    group("288 edge contacts","144 fingers per face pass power and DDR5 interface signals. The off-center key and side latch cuts are shaped into the board.",fingers),
    group("PMIC and power passives","The central PMIC and nearby inductors and capacitors regulate voltages on the module. Small passive counts are simplified.",[
      ...chip(-3.7,-8.8,1.2,4.0,4.0,.68),
      ...[-5.2,-1.75,2.3].flatMap((x,i)=>passive(x,i===2?-7.8:-3.85,1.2,2.15,2.1,.78,"inductor")),
      ...repeat(5,i=>passive(-7.6,-10.1+i*1.38,1.2,1.3,.62,.37)),
      ...repeat(4,i=>passive(-5.6+i*1.66,-11.85,1.2,.95,.58,.32)),
    ]),
    group("SPD hub","The neighboring small IC serves module identification and timing data over the sideband interface. The central placements follow the photographed M8A1 board.",chip(-8.3,-3.5,1.2,2.6,2.2,.5)),
    group("Surface pads and traces","These exposed pads and short trace segments illustrate the board’s physical routing style. They are not a signal netlist.",[
      ...dramX.flatMap(x=>repeat(5,i=>[
        surface(rect(x+1.1+i*1.86,1.2,.56,.5),1.212,"tin"),
        line(x+1.3+i*1.86,1.5,x+.55+i*1.86,-.5,1.215,.105,"trace"),
      ])),
      ...repeat(7,i=>surface(ring(-54+i*2.2,-11,.17,6),1.215,"trace")),
      surface(clipped(22,1.9,37.5,10.5,.8),3.025,"black-label"),
      surface(clipped(22,1.9,11.7,10.5,.8),3.03,"blue-label"),
      ...mark("DDR5 16GB",35.5,4.6,3.037,1.28,"legend"), ...mark("4800 CL40",35.5,7.35,3.037,1.04,"legend"),
      ...mark("16GB",23.6,5.65,3.04,1.26,"legend"),
    ]),
  ],
};

// Coordinates are taken from the manufacturer's straight-on view, using the
// PCB outline (135..657, 74..750 px) as the reference frame.
const X = x => (x-135)*234/522-117;
const Y = y => (y-74)*305/676-152.5;
const pcbZ=1.6;
const boardBox = (x,y,w,d,h,material,z=pcbZ) =>
  block(X(x),Y(y),z,w*234/522,d*305/676,h,material);
const boardPolygon = (outline,z,h,material) => prism(outline.map(([x,y])=>[X(x),Y(y)]),z,h,material);
const boardLine = (x,y,tx,ty,width,material="board-trace") => line(X(x),Y(y),X(tx),Y(ty),pcbZ+.025,width,material);
const mounting = [[290,84],[504,84],[645,92],[158,437],[503,437],[645,395],[157,713],[536,712],[645,712]];
function boardOutline() {
  const x=[-117,117], y=[-152.5,152.5];
  const holes=mounting.map(([x,y])=>[X(x),Y(y)]);
  const ys=[...new Set([...y,...holes.flatMap(([,y])=>[y-2.55,y+2.55])])].sort((a,b)=>a-b);
  // Separately tessellate the annulus so mounting holes are open from both sides.
  const sheets=ys.slice(0,-1).flatMap((top,j)=>{
    const bottom=ys[j+1];
    const active=holes.filter(([,y])=>Math.abs((top+bottom)/2-y)<2.55);
    const xs=[...x,...active.flatMap(([x])=>[x-2.55,x+2.55])].sort((a,b)=>a-b);
    return xs.slice(0,-1).flatMap((left,i)=>{
      const right=xs[i+1];
      if(active.some(([x])=>Math.abs((left+right)/2-x)<2.55))return [];
      return block(left,top,0,right-left,bottom-top,pcbZ,"black-pcb");
    });
  });
  const rims=holes.flatMap(([x,y])=>repeat(16,i=>{
    const theta=i*2*Math.PI/16, next=(i+1)*2*Math.PI/16;
    const point=(angle,r)=>[x+r*Math.cos(angle),y+r*Math.sin(angle)];
    const square=a=>point(a,2.55/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))));
    const a=point(theta,1.55), b=point(next,1.55), c=point(next,2.23), d=point(theta,2.23);
    return [
      prism([a,d,c,b],0,pcbZ,"tin"),
      prism([d,square(theta),square(next),c],0,pcbZ,"black-pcb"),
      surface([a,d,c,b],pcbZ+.009,"tin"),
      surface([a,d,c,b],-.009,"tin",true),
    ];
  }));
  return [...sheets,...rims];
}
function slot(x,y,length,vertical,metal=false) {
  const color=metal?"nickel":"slot-rail";
  const w=vertical?11:length, h=vertical?length:12;
  return [
    boardBox(x,y,w,h,2.5,"connector"),
    ...(vertical ? [boardBox(x,y,3.55,h,5.8,color),boardBox(x+w-3.55,y,3.55,h,5.8,color)]
      : [boardBox(x,y,w,3.8,5.3,color),boardBox(x,y+h-3.8,w,3.8,5.3,color)]),
    ...[0,length-8].map(at=>boardBox(x+(vertical?0:at),y+(vertical?at:0),vertical?w:8,vertical?8:h,vertical?9:6,"latch")),
    boardBox(x+(vertical?0:length*.28),y+(vertical?length*.51:0),vertical?w:3,vertical?3:h,3.3,"latch"),
    ...repeat(Math.floor((length-18)/(vertical?6:5)),i=>{
      const along=9+i*(vertical?6:5);
      if(Math.abs(along-length*(vertical?.51:.28))<4)return [];
      const px=vertical?x+4.8:x+along, py=vertical?y+along:y+5;
      return [surface(rect(X(px),Y(py),.55,.5),pcbZ+2.525,"socket-pin")];
    }),
  ];
}
function socketPort(y,length,z,h) {
  return [
    boardBox(124,y,27,2,h,"nickel",z),boardBox(124,y+length-2,27,2,h,"nickel",z),
    boardBox(124,y,26,length,1.4,"nickel",z),boardBox(124,y,26,length,1.4,"nickel",z+h-1.4),
    boardBox(148,y+2,3,length-4,h-2,"connector",z+1),
    boardBox(129,y+4,15,length-8,.8,"connector",z+h*.49),
  ];
}
const cap = (x,y,r,h) => [
  prism(ring(X(x),Y(y),r*1.10,12),pcbZ,.7,"connector"),
  prism(ring(X(x),Y(y),r,14),pcbZ+.7,h,"aluminum"),
  surface(ring(X(x),Y(y),r*.76,12),pcbZ+h+.708,"cap-top"),
  line(X(x)-r*.55,Y(y),X(x)+r*.55,Y(y),pcbZ+h+.715,.12,"etched"),
];
const header = (x,y,count,vertical=false) => [
  boardBox(x,y,vertical?8:count*4+3,vertical?count*4+3:8,2.4,"connector"),
  ...repeat(count,i=>boardBox(x+(vertical?3:i*4+3),y+(vertical?i*4+3:3),1.1,1.1,2.7,"pad",pcbZ+2.4)),
];
const power = (x,y,count,vertical) => [
  boardBox(x,y,vertical?22:count*5+5,vertical?count*5+5:22,7.5,"connector"),
  ...repeat(count,i=>repeat(2,j=>boardBox(x+(vertical?5+j*9:4+i*5),y+(vertical?4+i*5:5+j*9),3,4,.035,"socket-dark",pcbZ+7.5))),
];
const leftSink = [[124,50],[163,50],[219,94],[265,109],[299,144],[299,404],[231,404],[214,357],[124,357]];
const northSink = [[244,74],[517,74],[517,97],[478,143],[284,143],[263,119]];
const storageSink = [[196,407],[497,407],[483,453],[185,453],[185,422]];
const southSink = [[490,462],[585,462],[585,628],[489,628],[481,607],[481,478]];
export const mainboard = {
  product:"ASUS PRIME Z790-P",
  source:"https://www.asus.com/motherboards-components/motherboards/prime/prime-z790-p/",
  spec:"305 × 234 mm ATX · LGA1700 · four DDR5 DIMMs · three storage M.2 sockets",
  scale:.9,
  logic:["System interconnection","The board routes connections from the CPU to RAM and storage and exposes input and output ports. Physical location and logical bus topology are separate views."],
  parts:[
    group("ATX PCB and mounting holes","The board outline follows the published 305 × 234 mm dimensions. The hole geometry, traces and rear solder detail are simplified.",[
      ...boardOutline(),
      ...[[143,443,230,368],[151,488,284,397],[180,533,399,399],[205,735,482,607],[501,416,613,318],[334,374,490,177],[355,386,497,188],[529,644,648,570]].flatMap(([x,y,tx,ty])=>[boardLine(x,y,tx,ty,1.8,"silk-dim"),boardLine(x+5,y+6,tx+5,ty+6,.45,"silk-dim")]),
      ...repeat(13,i=>boardLine(464,186+i*4,520,141+i*4,.27)),
      ...repeat(12,i=>boardLine(301+i*3,369,332+i*3,400,.28)),
      ...mark("PRIME Z790-P",X(264),Y(497),1.643,1.65),
      ...mark("DDR5",X(617),Y(418),1.643,1.2),
      ...mark("LGA1700",X(477),Y(155),1.643,.87),
      ...repeat(10,i=>surface(rect(X(147),Y(379+i*7),.48,.75),-.018,"tin",true)),
      ...repeat(20,i=>surface(rect(X(231+i*9),Y(698),.52,.65),-.018,"tin",true)),
    ]),
    group("LGA1700 socket and load plate","A metal frame, hinge and lever retain the processor. The contact bed is represented as a socket grid, with no pinout implied.",[
      boardBox(344,181,128,167,3.1,"connector"),
      boardBox(348,184,118,23,4.5,"nickel",4.7),boardBox(349,322,119,23,4.7,"nickel",4.7),
      boardBox(349,205,15,117,4.5,"nickel",4.7),boardBox(448,205,18,117,4.5,"nickel",4.7),
      boardBox(363,207,85,114,1,"socket-dark",4.75),
      boardBox(470,205,2.2,122,2,"tin",5.8),boardBox(463,325,12,2.7,2,"tin",5.8),
      ...repeat(15,j=>repeat(15,i=>surface(rect(X(369+i*5.05),Y(222+j*6),.53,.48),5.767,"socket-pin"))),
      ...[[358,201],[456,201],[358,330],[456,330]].map(([x,y])=>prism(ring(X(x),Y(y),1.4,10),8.9,.65,"tin")),
    ]),
    group("Four DDR5 DIMM slots","Two memory channels use four keyed slots. Visible latch ends retain installed modules. The contact spacing is illustrative.",[
      ...[523,546,569,592].flatMap(x=>slot(x,99,316,true)),
    ]),
    group("PCIe expansion","The upper slot is metal-reinforced PCIe 5.0 x16. Three more long slots and one short slot sit below it.",[
      ...[[229,465,232,true],[229,514,232,false],[229,603,232,false],[229,657,54,false],[229,694,232,false]].flatMap(([x,y,w,metal])=>slot(x,y,w,false,metal)),
    ]),
    group("Three storage M.2 sockets","The silver M.2 heatsink and the three storage socket positions follow the product view and manual. The vertical Key E socket is for a different device type.",[
      boardPolygon(storageSink,4.8,4.8,"brushed"),boardBox(478,420,11,22,3,"connector"),
      boardBox(402,546,15,42,4,"connector"),boardBox(531,638,15,37,4,"connector"),
      ...[[207,430],[479,429],[234,571],[278,571],[316,571],[300,660],[367,662],[416,662],[456,662],[569,652]].map(([x,y])=>prism(ring(X(x),Y(y),1.55,12),pcbZ,.9,"tin")),
      ...repeat(4,i=>boardLine(348+i*21,413,380+i*21,450,1.0,"etched")),
      ...mark("M.2",X(266),Y(427),9.622,2.15,"etched"),
    ]),
    group("Z790 chipset heatsink","The lower-right brushed-metal sink covers the Z790 platform controller hub.",[
      boardPolygon(southSink,2.4,8.6,"brushed"),
      ...repeat(5,i=>line(X(491),Y(476+i*25),X(Math.min(582,491+(621-(476+i*25))*1.5)),Y(Math.min(621,537+i*25)),11.025,.92,"etched")),
    ]),
    group("VRM and I/O shroud","The left and top assemblies mirror the prominent metal heatsinks in the product photos. Power stages and capacitors cluster near the socket, where they regulate the CPU supply.",[
      boardPolygon(leftSink,10,15.7,"brushed"),boardPolygon(northSink,8,10.5,"brushed"),
      ...repeat(3,i=>line(X(129),Y(336-i*18),X(283),Y(161-i*19),25.725,1.3,"etched")),
      ...repeat(3,i=>line(X(341+i*19),Y(136),X(400+i*19),Y(76),18.525,1.4,"etched")),
      ...repeat(8,i=>boardBox(303,204+i*19,10,12,4.4,"inductor")),
      ...repeat(6,i=>boardBox(313+i*19,142,12,11,4.2,"inductor")),
      ...repeat(8,i=>cap(325,214+i*19,2.6,5.2)),...repeat(6,i=>cap(321+i*20,162,2.65,5.0)),
    ]),
    group("Rear I/O","Metal port shells represent the photographed rear cluster for display, USB, Ethernet, and audio. Connector pin geometry is simplified.",[
      ...socketPort(92,34,2,11),...socketPort(132,29,2,12),...socketPort(167,36,2,14),...socketPort(211,37,2,16),...socketPort(254,29,2,12),
      ...[301,318,335].flatMap((y,i)=>[
        boardBox(124,y,17,14,12,"connector"),
        boardBox(122,y+1,2.2,12,10,["audio-green","audio-blue","audio-rose"][i],pcbZ+1.5),
      ]),
    ]),
    group("ATX and CPU power","The 24-pin main connector is at the right edge. The CPU supply connectors are grouped at the top edge.",[
      ...power(631,235,12,true),...power(251,68,4,false),...power(226,68,2,false),
    ]),
    group("SATA and headers","Four SATA sockets sit at the bottom right. Front panel, USB, fan and audio headers occupy the perimeter positions shown in the manual.",[
      ...[[571,694],[615,694],[571,733],[615,733]].flatMap(([x,y])=>[
        boardBox(x,y,33,10,5,"connector"),boardBox(x+2,y+2,29,5.5,.035,"socket-dark",pcbZ+5),
      ]),
      ...[[204,731,4],[270,732,5],[337,732,5],[388,731,6],[482,729,5],[535,727,5],[644,456,4],[638,339,4],[461,98,4],[642,601,4]].flatMap(([x,y,n])=>header(x,y,n,x>620)),
    ]),
    group("CMOS battery and visible passives","The coin cell powers the real-time clock and related settings. Nearby capacitors and other visible parts are placed by region rather than inferred as an exact bill of materials.",[
      prism(ring(X(195),Y(565),10.9,26),pcbZ,3.8,"connector"),
      prism(ring(X(195),Y(565),10.1,26),pcbZ+3.8,2.35,"nickel"),
      ...mark("+",X(190),Y(559),7.77,1.9,"etched"),
      ...[[177,730],[192,731],[185,741],[631,457],[631,475],[612,524],[612,541],[608,131],[608,165],[608,248]].flatMap(([x,y])=>cap(x,y,2.35,5.4)),
      ...[[339,653],[605,663],[154,672],[416,521],[439,554],[615,445]].flatMap(([x,y])=>chip(X(x)-2.2,Y(y)-1.8,pcbZ,4.4,3.6,1.18)),
    ]),
  ],
};
