const hardwareMaterials = {
  "cpu-pcb": [[25,67,62],.02,.72], "black-pcb": [[34,36,38],.02,.72], epoxy:[[40,42,47],.02,.71],
  "chip-mark":[[124,130,134],.06,.8], etched:[[64,68,73],.23,.69], nickel:[[189,194,198],.79,.26],
  brushed:[[182,187,193],.78,.42], aluminum:[[168,173,177],.72,.45], "cap-top":[[194,199,199],.72,.35],
  "nickel-grain":[[173,178,181],.73,.43], "slot-rail":[[49,52,55],.08,.62],
  pad:[[199,159,82],.64,.32], tin:[[162,170,173],.64,.35], ceramic:[[146,123,94],.08,.72],
  inductor:[[114,116,119],.24,.69], "black-label":[[16,20,25],.01,.85],"blue-label":[[21,102,148],.01,.8],
  trace:[[56,60,62],.05,.75],"board-trace":[[56,62,66],.03,.8],"silk-dim":[[132,139,142],.02,.85],
  legend:[[181,186,188],.01,.86], connector:[[30,32,34],.04,.74], latch:[[44,47,50],.03,.7],
  "socket-dark":[[16,19,20],.05,.79],"socket-pin":[[127,128,115],.43,.52],
  "audio-green":[[98,146,104],.05,.7],"audio-blue":[[83,112,154],.05,.7],"audio-rose":[[148,96,108],.05,.7],
};
const previewMaterials = {
  pcb:"#397456","dark-pcb":"#36443e",chip:"#3a4758",metal:"#c3ccd5",gold:"#caa052",
};
const dot3 = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit3d = (x,y,z) => {
  const m=Math.hypot(x,y,z)||1;
  return [x/m,y/m,z/m];
};
function meshNormal(points) {
  const [p,q,r]=points;
  const ax=q[0]-p[0], ay=q[1]-p[1], az=q[2]-p[2];
  const bx=r[0]-p[0], by=r[1]-p[1], bz=r[2]-p[2];
  return unit3d(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);
}
const cross2 = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function polygonPieces(points) {
  if(points.every((p,i)=>cross2(p,points[(i+1)%points.length],points[(i+2)%points.length])>=-1e-8))return [points];
  const remainder=[...points], triangles=[];
  while(remainder.length>3){
    const ear=remainder.findIndex((b,i)=>{
      const a=remainder[(i+remainder.length-1)%remainder.length], c=remainder[(i+1)%remainder.length];
      return cross2(a,b,c)>1e-8 && !remainder.some(p=>p!==a&&p!==b&&p!==c&&
        cross2(a,b,p)>=-1e-8&&cross2(b,c,p)>=-1e-8&&cross2(c,a,p)>=-1e-8);
    });
    if(ear<0)throw new Error("Invalid hardware polygon");
    triangles.push([remainder[(ear+remainder.length-1)%remainder.length],remainder[ear],remainder[(ear+1)%remainder.length]]);
    remainder.splice(ear,1);
  }
  return [...triangles,remainder];
}
function componentSurfaces(part,index,offset) {
  return part.shapes.flatMap(shape=>{
    const area=shape.outline.reduce((sum,p,i)=>{
      const q=shape.outline[(i+1)%shape.outline.length];
      return sum+p[0]*q[1]-p[1]*q[0];
    },0);
    if(Math.abs(area)<1e-9)return [];
    const outline=area>0?shape.outline:[...shape.outline].reverse();
    const z=shape.z+offset;
    const at=(ring,z)=>ring.map(([x,y])=>[x,y,z]);
    const face=(points, roughnessShift=0)=>{
      const normal=meshNormal(points);
      const axis=normal.findIndex(value=>Math.abs(value)>1-1e-8);
      return {index,material:shape.material,points,normal,axis,plane:points[0][axis],roughnessShift};
    };
    if(shape.h===undefined)return polygonPieces(outline).map(piece=>face(at(shape.bottom?[...piece].reverse():piece,z)));
    const upper=z+shape.h;
    const lowerRing=at(outline,z);
    const center=outline.reduce(([x,y],p)=>[x+p[0]/outline.length,y+p[1]/outline.length],[0,0]);
    const bevel=shape.bevel??0;
    const topOutline=bevel?outline.map(([x,y])=>{
      const direction=unit3d(center[0]-x,center[1]-y,0);
      return [x+direction[0]*bevel,y+direction[1]*bevel];
    }):outline;
    const shoulder=at(outline,upper-bevel), topRing=at(topOutline,upper);
    const wall=outline.flatMap((_,i)=>{
      const j=(i+1)%outline.length;
      const base=face([lowerRing[i],lowerRing[j],shoulder[j],shoulder[i]]);
      if(!bevel)return [base];
      return [base,face([shoulder[i],shoulder[j],topRing[j]],-.16),face([shoulder[i],topRing[j],topRing[i]],-.16)];
    });
    return [...polygonPieces(outline).map(piece=>face(at([...piece].reverse(),z))),
      ...polygonPieces(topOutline).map(piece=>face(at(piece,upper))),...wall];
  });
}

function inspectionColor(face,viewer,selected=false) {
  const material=hardwareMaterials[face.material];
  if(!material)return previewMaterials[face.material]??"#53585e";
  const [albedo,metal,roughness]=material;
  const n=face.normal;
  const v=unit3d(...viewer), light=unit3d(-.27,-.4,v[2]<-.2?-.87:.87);
  const half=unit3d(v[0]+light[0],v[1]+light[1],v[2]+light[2]);
  const rough=Math.max(.13,roughness+(face.roughnessShift??0));
  const litSide=Math.max(0,dot3(n,light));
  const visibleSide=Math.max(.002,dot3(n,v));
  const normalHalf=Math.max(0,dot3(n,half));
  const alphaSquared=rough**4;
  const distribution=alphaSquared/(Math.PI*(normalHalf**2*(alphaSquared-1)+1)**2);
  const k=(rough+1)**2/8;
  const visibility=side=>side/(side*(1-k)+k);
  const geometry=visibility(litSide)*visibility(visibleSide);
  const grazing=(1-Math.max(0,dot3(v,half)))**5;
  const highlight=[35,100,215];
  const channels=albedo.map((c,i)=>{
    const base=(c/255)**2.2;
    const f0=.04*(1-metal)+metal*base;
    const fresnel=f0+(1-f0)*grazing;
    const diffuse=(1-fresnel)*(1-metal)*base/Math.PI;
    const specular=distribution*geometry*fresnel/(4*Math.max(.002,litSide)*visibleSide);
    const softbox=base*(.42+.26*litSide)+f0*(.13+.22*normalHalf**4);
    const reflected=softbox+litSide*(diffuse*.83+Math.min(.42,specular)*.49);
    const display=Math.min(255,255*reflected**(1/2.2));
    return Math.round(selected?display*.82+highlight[i]*.18:display);
  });
  return `rgb(${channels.join(",")})`;
}

function inspectionMarkup(tree,viewer,project,selected) {
  const groups=[];
  for(const face of orderedSurfaces(tree,viewer)){
    const points=exteriorProjection(face,project);
    if(!points)continue;
    const fill=inspectionColor(face,viewer,face.index===selected);
    const key=face.index+":"+fill;
    const path=pathOf(points,true);
    if(groups.at(-1)?.key===key)groups.at(-1).path+=path;
    else groups.push({key,fill,path,index:face.index});
  }
  return groups.map(({fill,path,index})=>
    `<path data-part-index="${index}" fill="${fill}" cursor="pointer" d="${path}"/>`).join("");
}

function centeredHardwareZoom(limits, projection, rotate) {
  const [x,y,z]=limits;
  const view={...projection,origin:[0,0]};
  const points=x.flatMap(a=>y.flatMap(b=>z.map(c=>iso(rotate([a,b,c]),view))));
  return Math.min(1.65, 294/Math.max(...points.map(([x])=>Math.abs(x))),
    181/Math.max(...points.map(([,y])=>Math.abs(y))));
}
