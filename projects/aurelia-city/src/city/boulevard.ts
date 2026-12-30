import * as T from "three";

import { mapPoint, CELL_SIZE, GRID_MID, type Route } from "./engine";

// One sampled centreline drives the road surface, bridge and both directions of travel.
export function createBoulevard(route: Route, seed:number) {
  const group = new T.Group();
  const { highway, nodes } = route;
  const axis = route.points.map((raw,i) => {
    const p=mapPoint(raw.x,raw.z,seed);
    const dist=Math.min(...[route.junction,route.second].map(j=>j?Math.abs(i-j.center*5):Infinity));
    const lift=dist<23 ? 1.36*(1+Math.cos(Math.PI*dist/23)) : 0;
    return new T.Vector3((p.x-GRID_MID)*CELL_SIZE,.61+lift,(p.z-GRID_MID)*CELL_SIZE);
  });
  const end = axis.length - 1;
  const tangent = axis.map((_,i) => axis[Math.min(i+1,end)].clone().sub(axis[Math.max(0,i-1)]).normalize());
  const normal = tangent.map(t => new T.Vector3(-t.z,0,t.x));
  const edge = (i:number, offset:number, height:number) =>
    axis[i].clone().addScaledVector(normal[i], offset).setY(height+axis[i].y-.61);
  const width = highway ? 2.26 : 1.08;
  const shoulder = width + (highway ? .28 : .43);
  const stone = 0xb5b9a9;
  const steel = highway ? 0xc75432 : 0x317272;
  const paint = 0xf8efd3;
  const buckets = new Map<number,number[]>();
  function strip(color:number, a:number, b:number, h:number, y=h, start=0, stop=end, dashed=false) {
    if (!buckets.has(color)) buckets.set(color,[]);
    const out = buckets.get(color)!;
    for (let i=start;i<stop;i++) {
      if (dashed && i%4>1) continue;
      const p=edge(i,a,h), q=edge(i,b,y), r=edge(i+1,b,y), s=edge(i+1,a,h);
      for (const v of [p,q,r,p,r,s]) out.push(v.x,v.y,v.z);
    }
  }
  strip(stone,-shoulder,shoulder,.595);
  strip(highway ? 0x303d42 : 0x465957,-width,width,.61);
  strip(0xffcc70,-.043,.043,.626,.626,0,end,!highway);
  for(const side of [-1,1]) {
    strip(paint,side*(width-.14),side*(width-.08),.626);
    if(highway) {
      strip(paint,side*1.09,side*1.16,.626,.626,0,end,true);
      strip(0xffcd62,side*.085,side*.125,.626);
    }
    strip(stone,side*shoulder,side*shoulder,.595,.27);
  }
  // Arch ribs and vertical hangers are batched into a single mesh per finish.
  const beams = new Map<number,T.Matrix4[]>();
  function beam(a:T.Vector3,b:T.Vector3,size:number,color:number) {
    const d=b.clone().sub(a);
    const pose=new T.Object3D();
    pose.position.lerpVectors(a,b,.5);
    pose.scale.set(size,d.length()+.025,size);
    pose.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    pose.updateMatrix();
    if(!beams.has(color)) beams.set(color,[]);
    beams.get(color)!.push(pose.matrix);
  }
  const first = route.connector ? 0 : Math.max(0,nodes.findIndex(n=>n.bridge)*5-2);
  let last = first;
  while(last<end && nodes[Math.round(last/5)].bridge) last++;
  last=Math.min(end,last+1);
  const rise=highway?4.4:2.9;
  if (!route.connector) for (const side of [-1,1]) {
    const rim=side*(shoulder-.1);
    const arch=(i:number)=>edge(i,rim,.72+rise*Math.sin(Math.PI*(i-first)/(last-first)));
    strip(steel,rim,rim,.29,.57,first,last);
    for(let i=first;i<last;i++) {
      beam(arch(i),arch(i+1),.19,steel);
      beam(edge(i,rim,.97),edge(i+1,rim,.97),.075,steel);
      if((i-first)%2===0) beam(edge(i,rim,.59),arch(i),.055,stone);
    }
    for(const i of [first+2,last-2]) beam(edge(i,rim,-1.65),edge(i,rim,.5),.47,stone);
    if(highway) for(let i=10;i<end-6;i+=25) {
      if((i>=first-2 && i<=last+2)||[route.junction,route.second].some(j=>j && Math.abs(i-j.center*5)<29)) continue;
      beam(edge(i,rim,.59),edge(i,rim,2.65),.068,0x455657);
      beam(edge(i,rim,2.65),edge(i,rim*.72,2.65),.085,paint);
    }
  }
  for(const junction of [route.junction,route.second]){
    if(!junction)continue;
    const center=junction.center*5;
    for(const side of [-1,1]){
      for(const i of [center-7,center+7,center-13,center+13]){
        const top=edge(i,side*1.65,.45);
        beam(top.clone().setY(.1),top,.42,stone);
      }
      for(let i=center-6;i<center+6;i++) beam(edge(i,side*2.44,.78),edge(i+1,side*2.44,.78),.15,stone);
    }
    strip(0x677772,-shoulder,shoulder,.28,.28,center-22,center+22);
  }
  for(const [color,arr] of buckets) {
    const g = new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(arr,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    m.receiveShadow=true;
    group.add(m);
  }
  for(const [color,matrices] of beams) {
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color}),matrices.length);
    matrices.forEach((mat,i)=>m.setMatrixAt(i,mat));
    m.castShadow=true;
    group.add(m);
  }

  for (const i of [0,end]) {
    const cap = new T.Mesh(new T.CylinderGeometry(width,width,.31,32),new T.MeshLambertMaterial({color:highway?0x303d42:0x465957}));
    cap.position.copy(axis[i]).setY(.453);
    group.add(cap);
  }
  return {group};
}
