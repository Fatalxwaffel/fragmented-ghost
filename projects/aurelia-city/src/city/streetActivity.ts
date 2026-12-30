import * as T from "three";
import { CELL_SIZE as S, GRID_MID as M, type CityEngine, type NPC, type PathPoint } from "./engine";

const position=(p:PathPoint)=>new T.Vector3((p.x-M)*S,p.y??.55,(p.z-M)*S);
const palette=[0xedd4a1,0xca5431,0xffb530,0x479f9b,0xd5d9cb,0x336699,0x812f38,0x84b3d3,0xf7eee0,0x30454b];

export function streetMesh(engine:CityEngine){
  const group=new T.Group();
  const batches=new Map<number,number[]>();
  function face(c:number,...v:T.Vector3[]){
    if(!batches.has(c))batches.set(c,[]);
    const buf=batches.get(c)!;
    for(let i=1;i<v.length-1;i++)for(const p of [v[0],v[i],v[i+1]])buf.push(p.x,p.y,p.z);
  }
  const walk=0xc6c6b4, tar=0x39484d, stripe=0xffedbc;
  function strip(a:T.Vector3,b:T.Vector3,width:number,color:number,offset=0){
    const normal=new T.Vector3(a.z-b.z,0,b.x-a.x).normalize();
    face(color,a.clone().addScaledVector(normal,offset-width),a.clone().addScaledVector(normal,offset+width),
      b.clone().addScaledVector(normal,offset+width),b.clone().addScaledVector(normal,offset-width));
  }
  function disk(p:T.Vector3,r:number,c:number){
    const circle=Array.from({length:16},(_,i)=>new T.Vector3(p.x+r*Math.cos(i*Math.PI/8),p.y,p.z+r*Math.sin(i*Math.PI/8)));
    face(c,...circle);
  }
  for(const road of engine.roadCells()){
    if(road.route!==undefined)continue;
    const p=position(road);
    disk(p.clone().setY(.49),1.36,walk);disk(p.clone().setY(.53),.93,tar);
    for(const n of engine.neighbors(road)){
      if(n.route===1||n.route===undefined&&road.id>n.id)continue;
      const q=position(n);
      strip(p.clone().setY(.49),q.clone().setY(.49),1.36,walk);
      strip(p.clone().setY(.53),q.clone().setY(.53),.93,tar);
      for(const t of [.25,.73])strip(p.clone().lerp(q,t-.085),p.clone().lerp(q,t+.085),.035,stripe);
      if((road.links?.length??0)>2&&p.distanceTo(q)>2.8){
        for(let j=-3;j<=3;j++)strip(p.clone().lerp(q,.34),p.clone().lerp(q,.43),.06,0xfff6df,j*.235);
      }
    }
  }
  for(const r of engine.ramps){
    let prev=position(engine.cellById(r.from)!);
    for(const next of r.path){
      const current=position(next);
      if(next.ramp){
        strip(prev,current,.72,walk);
        strip(prev.clone().setY(prev.y+.009),current.clone().setY(current.y+.009),.61,tar);
        disk(current.clone().setY(current.y+.009),.61,tar);
        for(const side of [-1,1])strip(prev.clone().setY(prev.y+.02),current.clone().setY(current.y+.02),.027,stripe,side*.52);
      }
      prev=current;
    }
  }
  for(const [color,vertices] of batches){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  return group;
}

// Only active journeys have a vehicle. Instance indices are rebuilt with the
// driver list each frame so picking, following and the People panel agree.
export class StreetActivity{
  group=new T.Group();
  drivers:NPC[]=[];
  private parts:T.InstancedMesh[]=[];
  private pose=new T.Object3D();
  private paint=new T.Color();
  constructor(){
    const part=(w:number,h:number,d:number,x:number,y:number,z:number,c:number,lit=false)=>{
      const m=new T.InstancedMesh(new T.BoxGeometry(w,h,d).translate(x,y,z),
        lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}),420);
      m.frustumCulled=false;m.count=0;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.parts.push(m);this.group.add(m);
    };
    part(.59,.23,1.04,0,.19,0,0xffffff);
    part(.48,.18,.59,0,.38,-.04,0x213846);
    part(.46,.045,.43,0,.48,-.05,0xffffff);
    for(const side of [-1,1]){
      for(const z of [-.32,.32])part(.085,.19,.21,.278*side,.115,z,0x182123);
      part(.15,.07,.026,side*.18,.22,.522,0xfff0c2,true);
      part(.15,.07,.026,side*.18,.22,-.522,0xff4532,true);
    }
  }
  update(engine:CityEngine,selected?:string){
    this.drivers=engine.activeDrivers();
    this.drivers.forEach((n,i)=>{
      const life=n.life!;
      this.pose.position.set((n.x-M)*S,life.height+.018,(n.z-M)*S);
      const next=n.path[0];
      const slope=next?Math.atan2((next.y??.55)-life.height,Math.max(.1,S*Math.hypot(next.x-n.x,next.z-n.z))):0;
      this.pose.rotation.set(-slope,life.heading,0,"YXZ");
      this.pose.scale.z=.93+(life.color%4)*.055;
      this.pose.updateMatrix();
      this.paint.setHex(n.id===selected?0xffe36b:palette[life.color]);
      this.parts[0].setColorAt(i,this.paint);this.parts[2].setColorAt(i,this.paint);
      for(const mesh of this.parts)mesh.setMatrixAt(i,this.pose.matrix);
    });
    for(const mesh of this.parts){
      mesh.boundingSphere=null;mesh.count=this.drivers.length;mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
}
