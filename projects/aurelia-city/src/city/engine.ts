import { LegacyMap,oldPoint,legacyRiver } from "./legacy";
export const GRID_SIZE = 88;
export const GRID_MID = Math.floor(GRID_SIZE / 2);
export const CELL_SIZE = 3.2;
export const CITY_SAVE_KEY = "aurelia-living-city-3d-v1";
const METROPOLIS_MILESTONE = 180;
const DISTRICT_PARCEL_LIMIT = 620;
const DISTRICT_BUILD_START = 76;




export type Terrain = "water" | "shore" | "land";
export type CellKind = "empty" | "road" | "building" | "service" | "construction" | "park";
export type ProjectType = "road" | "building" | "service" | "park" | "upgrade" | null;
export type Zone = "habitat" | "market" | "research" | "culture" | "civic" | "none";
export type Directive = "balanced" | "growth" | "services" | "ecology";
export type ServiceType =
  | "civic"
  | "solar"
  | "water"
  | "farm"
  | "depot"
  | "clinic"
  | "fire"
  | "school"
  | "recycling"
  | "transit";
export type NPCRole =
  | "builder"
  | "resident"
  | "technician"
  | "gardener"
  | "courier"
  | "medic"
  | "firefighter"
  | "teacher"
  | "driver";
export type NPCStatus = "idle" | "traveling" | "working" | "resting" | "responding";
export type TaskType =
  | "roadwork"
  | "construct"
  | "upgrade"
  | "power-check"
  | "water-check"
  | "delivery"
  | "medical-call"
  | "fire-response"
  | "garden-care"
  | "teaching"
  | "recycling-run"
  | "transit-run";


export function mapPoint(x:number,z:number,_seed:number){return {x,z};}
export function frontage(c:Cell,_engine:CityEngine){
  return {x:c.x,z:c.z,yaw:c.yaw??0,scale:c.fit??.87,walk:c.walk??0};
}
export type Junction = { center: number; dx: number; dz: number };
export type Route = { junction?: Junction; second?: Junction; connector?: string; highway: boolean; nodes: Cell[]; points: PathPoint[]; open: boolean };
export type Cell = {
  yaw?:number; fit?:number; walk?:number; access?:string; links?:string[]; reserve?:boolean;
  route?: number;
  bridge?: boolean;
  id: string;
  x: number;
  z: number;
  terrain: Terrain;
  kind: CellKind;
  zone: Zone;
  level: number;
  targetLevel: number;
  progress: number;
  health: number;
  capacity: number;
  jobs: number;
  residents: number;
  service: ServiceType | null;
  projectType: ProjectType;
  projectZone: Zone;
  projectService: ServiceType | null;
  variant: number;
  name: string;
};

export type PathPoint = { x:number; z:number; y?:number; fast?:boolean; ramp?:boolean; };
export type Ramp = { from:string;to:string;path:PathPoint[]; cost:number };
export type Stop = "home"|"work"|"shop";
export type Life = { place:string; shop:string; start:number; end:number; stage:Stop; goal?:Stop; next:number; trips:number; color:number; heading:number; height:number; travel:number; arrived:number; };


export type NPC = {
  life?:Life;
  id: string;
  name: string;
  role: NPCRole;
  x: number;
  z: number;
  cellX: number;
  cellZ: number;
  status: NPCStatus;
  taskId: string | null;
  taskLabel: string;
  path: PathPoint[];
  homeId: string | null;
  workplaceId: string | null;
  dwell: number;
  speed: number;
  experience: number;
};

export type Task = {
  id: string;
  type: TaskType;
  label: string;
  targetX: number;
  targetZ: number;
  priority: number;
  progress: number;
  workRequired: number;
  status: "queued" | "assigned" | "active";
  assignedTo: string | null;
  createdAt: number;
  lastAssignedAt: number;
  lastProgressAt: number;
};

export type CityEvent = {
  id: number;
  message: string;
  tone: "mint" | "amber" | "coral" | "sky";
  cycle: number;
};

export type ServiceStatus = {
  type: ServiceType;
  label: string;
  online: number;
  planned: number;
  unlockPopulation: number;
  coverage: number;
  color: string;
  short: string;
};

export type CitySnapshot = {
  population: number;
  capacity: number;
  jobs: number;
  buildings: number;
  developedParcels: number;
  services: number;
  roads: number;
  npcs: number;
  activeNPCs: number;
  queuedTasks: number;
  happiness: number;
  ecology: number;
  power: number;
  water: number;
  safety: number;
  health: number;
  education: number;
  day: number;
  minute: number;
  cycle: number;
  phase: string;
  directive: Directive;
  paused: boolean;
  speed: number;
  servicesStatus: ServiceStatus[];
};

export const DIRECTIVES: Record<Directive, { label: string; detail: string }> = {
  balanced: { label: "Balanced growth", detail: "Homes, jobs, services, and nature" },
  growth: { label: "Build outward", detail: "Faster housing and road expansion" },
  services: { label: "Service first", detail: "Coverage and response capacity" },
  ecology: { label: "Living corridors", detail: "Parks, farms, and low density" },
};

export const SERVICE_CONFIG: Record<ServiceType, {
  label: string;
  short: string;
  unlockPopulation: number;
  color: string;
  staff: NPCRole | null;
  capacity: number;
}> = {
  civic: { label: "Founder Hall", short: "Civic coordination", unlockPopulation: 0, color: "#e2aa3f", staff: null, capacity: 24 },
  solar: { label: "Solar Commons", short: "Clean microgrid", unlockPopulation: 0, color: "#efc854", staff: "technician", capacity: 120 },
  water: { label: "Tidal Waterworks", short: "Fresh water loop", unlockPopulation: 0, color: "#55aebd", staff: "technician", capacity: 110 },
  farm: { label: "Skygarden Farm", short: "Food and ecology", unlockPopulation: 16, color: "#6daf69", staff: "gardener", capacity: 80 },
  depot: { label: "Civic Depot", short: "Materials and delivery", unlockPopulation: 24, color: "#d59057", staff: "courier", capacity: 90 },
  clinic: { label: "Neighborhood Clinic", short: "Health response", unlockPopulation: 40, color: "#ef796b", staff: "medic", capacity: 120 },
  fire: { label: "Resilience Station", short: "Fire and rescue", unlockPopulation: 64, color: "#df684f", staff: "firefighter", capacity: 140 },
  school: { label: "Learning Garden", short: "Education and care", unlockPopulation: 90, color: "#8d73b8", staff: "teacher", capacity: 150 },
  recycling: { label: "Circular Works", short: "Waste recovery", unlockPopulation: 120, color: "#4c9f75", staff: "technician", capacity: 170 },
  transit: { label: "Sunline Terminal", short: "Shared mobility", unlockPopulation: 160, color: "#3b8fa2", staff: "driver", capacity: 220 },
};

export const ROLE_CONFIG: Record<NPCRole, { label: string; color: string; taskColor: string }> = {
  builder: { label: "Builder", color: "#edaa4d", taskColor: "#ffe19a" },
  resident: { label: "Resident", color: "#e98a73", taskColor: "#ffd1c5" },
  technician: { label: "Utility tech", color: "#58a8bb", taskColor: "#b9eff5" },
  gardener: { label: "Gardener", color: "#67ad68", taskColor: "#c9f0b8" },
  courier: { label: "Courier", color: "#c88754", taskColor: "#f5d0a8" },
  medic: { label: "Medic", color: "#ed6f70", taskColor: "#ffd1d1" },
  firefighter: { label: "Fire responder", color: "#d9543f", taskColor: "#ffc1ad" },
  teacher: { label: "Educator", color: "#8067aa", taskColor: "#ddd1fa" },
  driver: { label: "Transit operator", color: "#31899b", taskColor: "#b8edf4" },
};

const FIRST_NAMES = [
  "Mara", "Ilan", "Sori", "Juno", "Nico", "Ari", "Lena", "Tao", "Mika", "Noor",
  "Theo", "Esme", "Kai", "Rhea", "Oren", "Zuri", "Lea", "Pax", "Mina", "Sol",
];

const BUILDING_NAMES = [
  "Sunpetal House", "Tidecourt", "Juniper Steps", "Coral Terrace", "Mosslight Homes",
  "Seabreeze Court", "Helio House", "Orchard Walk", "Canopy Commons", "Lumen Yard",
];

class RNG {
  seed: number;
  constructor(seed: number) { this.seed = seed >>> 0; }
  next() {
    this.seed += 0x6d2b79f5;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick<T>(items: T[]) { return items[Math.floor(this.next() * items.length)]; }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function taskRoles(type: TaskType): NPCRole[] {
  const roles: Record<TaskType, NPCRole[]> = {
    roadwork: ["builder"],
    construct: ["builder"],
    upgrade: ["builder"],
    "power-check": ["technician"],
    "water-check": ["technician"],
    delivery: ["courier", "builder"],
    "medical-call": ["medic"],
    "fire-response": ["firefighter", "technician"],
    "garden-care": ["gardener"],
    teaching: ["teacher"],
    "recycling-run": ["technician", "courier"],
    "transit-run": ["driver"],
  };
  return roles[type];
}

const dist=(a:PathPoint,b:PathPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(a:PathPoint,b:PathPoint,d:number)=>(a.x-b.x)**2+(a.z-b.z)**2<d*d;
export class CityEngine {
  seed: number;
  rng: RNG;
  parcels:Cell[]=[];
  npcs: NPC[] = [];
  tasks: Task[] = [];
  events: CityEvent[] = [];
  cycle = 0;
  day = 1;
  minute = 7 * 60 + 30;
  population = 8;
  directive: Directive = "balanced";
  paused = false;
  speed = 1;
  accumulator = 0;
  worldVersion = 1;
  terrainVersion = 1;
  eventId = 0;
  taskId = 0;
  npcId = 0;
  private metricsCache: { key: string; value: CitySnapshot } | null = null;
  incident: { type: "none" | "fire" | "medical" | "outage"; cellId: string | null; label: string } = {
    type: "none",
    cellId: null,
    label: "No active incident",
  };

  routes:Route[]=[];
  ramps:Ramp[]=[];
  staff:NPC[]=[];
  regional=true;
  coast=[0,0,0,1];
  private bearing=0;
  private phase=0;
  private oldRiver?:(x:number,z:number)=>number;
  private sites=new Map<string,Cell>();
  private streets:Cell[]=[];
  private number=0;
  private homes:Cell[]=[];
  private jobs:Cell[]=[];
  private shops:Cell[]=[];
  private byOrigin=new Map<string,Map<string,string>>();
  private corridors:PathPoint[][]=[];
  private arrivalQueue=new Map<string,number>();
  private randomClock=0;
  roadRevision=0;
  constructor(seed=843221){
    this.seed=seed;this.rng=new RNG(seed);this.reset(seed);
  }
  private clear(seed:number){
    this.seed=seed;this.rng=new RNG(seed);this.sites.clear();this.parcels=[];this.streets=[];
    this.routes=[];this.ramps=[];this.byOrigin.clear();this.arrivalQueue.clear();this.oldRiver=undefined;
    this.number=this.eventId=this.taskId=this.npcId=this.cycle=this.accumulator=this.randomClock=0;
    this.staff=[];this.npcs=[];this.events=[];this.tasks=[];this.population=8;this.day=1;
    this.regional=true;this.homes=[];this.shops=[];this.jobs=[];this.corridors=[];
    this.minute=450;this.speed=1;this.paused=false;this.directive="balanced";
    this.metricsCache=null;this.worldVersion++;this.terrainVersion++;this.roadRevision++;
    this.incident={type:"none",cellId:null,label:"No active incident"};
    const r=new RNG(seed^0x3d291abc);
    this.coast=[r.next()*6.28,r.next()*6.28,r.next()*6.28,1];
    this.phase=r.next()*6.28;this.bearing=r.next()*6.28;
  }
  private point(u:number,v:number):PathPoint{
    const a=this.bearing;
    return {x:44+u*Math.cos(a)-v*Math.sin(a),z:44+u*Math.sin(a)+v*Math.cos(a)};
  }
  riverDistance(x:number,z:number){
    if(!this.regional)return 99;
    if(this.oldRiver)return this.oldRiver(x,z);
    const a=this.bearing,u=(x-44)*Math.cos(a)+(z-44)*Math.sin(a),v=(z-44)*Math.cos(a)-(x-44)*Math.sin(a);
    return Math.abs(u-10.4-2.2*Math.sin(v*.19+this.phase)-1.1*Math.sin(v*.36-this.phase));
  }
  terrainAt(x:number,z:number):Terrain{
    const dx=(x-43.5)/40,dz=(z-43.5)/37,angle=Math.atan2(dz,dx);
    const [a,b,c,k]=this.coast;
    const radius=Math.hypot(dx,dz)-k*(-.08+.105*Math.sin(2*angle+a)+.095*Math.sin(3*angle+b)+.055*Math.sin(5*angle+c));
    const d=this.riverDistance(x,z);
    return d<1.7||radius>1?"water":d<2.37||radius>.89?"shore":"land";
  }
  private blank(p:PathPoint,id:string,kind:CellKind):Cell{
    return {x:p.x,z:p.z,id,kind,terrain:this.terrainAt(p.x,p.z),zone:"none",level:0,targetLevel:0,progress:0,health:100,
      capacity:0,jobs:0,residents:0,service:null,projectType:null,projectZone:"none",projectService:null,
      variant:Math.floor(this.rng.next()*8),name:"Open land"};
  }
  private add(c:Cell){
    this.sites.set(c.id,c);this.parcels.push(c);
    if(c.kind==="road"){this.streets.push(c);c.links??=[];}
    return c;
  }
  cellById(id:string|null|undefined){return id?this.sites.get(id)??null:null;}
  cell(x:number,z:number){return this.parcels.find(c=>c.x===x&&c.z===z)??null;}
  neighbors(c:Cell){return (c.links??(c.access?[c.access]:[])).map(id=>this.sites.get(id)!).filter(Boolean);}
  roadCells(){return this.streets;}
  reservedRoadTargets(){return new Set<string>();}
  nearestRoad(p:(PathPoint & {access?:string;kind?:string})|null){
    if(!p)return null;
    if(p.kind==="road")return p as Cell;
    if(p.access)return this.cellById(p.access);
    let best:Cell|null=null,d=Infinity;
    for(const c of this.streets){
      if(c.route===1)continue;
      const delta=dist(p,c);if(delta<d){best=c;d=delta;}
    }
    return best;
  }
  private connect(a:Cell,b:Cell){
    if(a===b)return;
    a.links??=[];b.links??=[];
    if(!a.links.includes(b.id))a.links.push(b.id);
    if(!b.links.includes(a.id))b.links.push(a.id);
  }
  private road(p:PathPoint,name:string,from?:Cell){
    const c=this.add(this.blank(p,"r"+(++this.number),"road"));c.name=name;
    if(from)this.connect(from,c);return c;
  }
  private changed(){
    this.byOrigin.clear();this.roadRevision++;this.worldVersion++;
  }
  private layout(){
    const rng=new RNG(this.seed^0x2a76f5);
    const a=rng.next()*6.28,b=rng.next()*6.28;
    const cross=(u:number)=>8.1+2.6*Math.sin(.204*u+a)+1.3*Math.sin(.37*u+b);
    const express=(u:number)=>-9+1.85*Math.sin(.19*u+b)+.65*Math.cos(.33*u+a);
    for(const highway of [false,true]){
      const nodes:Cell[]=[],points:PathPoint[]=[];
      const height=highway?express:cross;
      const fn=(u:number)=>this.point(u,height(u));
      let start=-14,end=24;
      const dry=(p:PathPoint)=>this.terrainAt(p.x,p.z)==="land";
      while(start> -27&&dry(fn(start-1)))start--;
      while(end<27&&dry(fn(end+1)))end++;
      for(let i=start;i<=end;i++){
        const p=fn(i);
        const node=this.blank(p,(highway?"m":"a")+(i-start),"road");
        node.route=highway?1:0;node.bridge=this.riverDistance(p.x,p.z)<2.7;
        node.name=highway?(node.bridge?"Meridian Bridge":"Meridian Highway"):(node.bridge?"Willow Bridge":"Willow Avenue");
        nodes.push(node);
        for(let k=0;k<(i===end?1:5);k++)points.push(fn(i+k/5));
      }
      const r:Route={nodes,points,open:false,highway};
      if(highway){
        const j=(u:number)=>({center:u-start,dx:-Math.sin(this.bearing),dz:Math.cos(this.bearing)});
        r.junction=j(0);r.second=j(19);
        nodes[-start].name="Meridian Interchange";nodes[19-start].name="Hillside Interchange";
      }
      this.routes.push(r);
    }
    // The first street and the two bridge approaches share exact junctions.
    // Distances along each centreline are independent of the terrain mesh.
    for(const u of [0,19]){
      const hw=express(u),av=cross(u);
      const line:PathPoint[]=[];
      for(let j=-4;j<=3;j++)line.push(this.point(u,hw+j));
      const steps=Math.ceil((av-hw-3)/1.06);
      const bend=(rng.next()-.5)*4;
      for(let j=1;j<=steps;j++){
        const t=j/steps;
        line.push(this.point(u+bend*Math.sin(t*Math.PI)**2,hw+3+(av-hw-3)*t));
      }
      this.corridors.push(line);
    }
  }
  private avenueEnd(i:number){
    const line=this.corridors[i],last=line[line.length-1];
    return this.routes[0].nodes.reduce((a,b)=>dist(a,last)<dist(b,last)?a:b);
  }
  reset(seed=crypto.getRandomValues(new Uint32Array(1))[0]){
    this.clear(seed);this.layout();
    const line=this.corridors[0];
    let last:Cell|undefined;
    for(const p of line.slice(8,-1))last=this.road(p,"Founder Way",last);
    const center=this.streets[Math.floor(this.streets.length*.47)];
    for(const side of [-1,1]){
      let prev=center,dir=this.bearing+(side<0?Math.PI:0)+this.rng.next()*.55-.26;
      for(let k=0;k<4;k++){
        dir+=this.rng.next()*.41-.205;
        const p={x:prev.x+Math.cos(dir)*1.08,z:prev.z+Math.sin(dir)*1.08};
        if(this.terrainAt(p.x,p.z)!=="land")break;
        prev=this.road(p,"Orchard Lane",prev);
      }
    }
    const found=(zone:Zone,name:string)=>{
      const site=this.newLot(zone)!;
      Object.assign(site,{name,zone,kind:zone==="civic"?"service":"building",service:zone==="civic"?"civic":null,
        level:2,targetLevel:2,capacity:zone==="habitat"?18:0,jobs:zone==="habitat"?0:10});
      return site;
    };
    const hall=found("civic","Founder Hall"),home=found("habitat","Orchard Court");
    found("market","Willow Grocer");
    this.indexPlaces();
    for(let i=0;i<2;i++)this.spawnNPC("builder",center.x,center.z,home.id,hall.id);
    this.growPeople();
    this.changed();this.addEvent("Founder Way opened with homes, a workplace and a grocer","amber");
  }
  private openRoutes(built:number){
    if(!this.routes.length)return;
    for(const r of this.routes){
      if(r.open||built<(r.highway?22:6))continue;
      r.open=true;
      r.nodes.forEach((c,i)=>{this.add(c);if(i&&!r.highway)this.connect(r.nodes[i-1],c);});
      if(!r.highway){
        const line=this.corridors[0];
        const last=line[line.length-2];
        this.connect(this.nearestRoad(last)!,this.avenueEnd(0));
      }else{
        this.corridors.forEach((line,index)=>{
          let prev:Cell|undefined;
          for(const p of line.slice(0,-1)){
            let c=this.cell(p.x,p.z);
            if(!c||c.kind!=="road"||c.route===1)c=this.road(p,index?"Hillside Drive":"Founder Way");
            if(prev)this.connect(prev,c);prev=c;
          }
          this.connect(prev!,this.avenueEnd(index));
        });
        this.buildRamps();
      }
      this.addEvent(r.highway?"Meridian Highway opened between the two riverbanks":"Willow Avenue opened across the river","sky");
      this.changed();
    }
  }
  private buildRamps(){
    this.ramps=[];
    const r=this.routes[1];if(!r?.open)return;
    const junctions=[r.junction,r.second].filter((j):j is Junction=>!!j).sort((a,b)=>a.center-b.center);
    if(junctions.length<2)return;
    const axis=(i:number)=>{
      const p=r.points[i];
      const d=Math.min(...junctions.map(j=>Math.abs(i-5*j.center)));
      return {x:p.x,z:p.z,y:.61+(d<23?1.36*(1+Math.cos(Math.PI*d/23)):0),fast:true};
    };
    for(const sign of [1,-1]){
      const [j,k]=sign>0?junctions:[...junctions].reverse();
      const lane=(i:number)=>{
        const p=axis(i),a=axis(i-1),b=axis(i+1),f=.51*sign/dist(a,b);
        return {...p,x:p.x-(b.z-a.z)*f,z:p.z+(b.x-a.x)*f};
      };
      const at=(j:Junction,t:number)=>({x:r.nodes[j.center].x+t*j.dx,z:r.nodes[j.center].z+t*j.dz});
      const left=axis(j.center*5-1),right=axis(j.center*5+1);
      const side=sign*Math.sign((right.x-left.x)*j.dz-(right.z-left.z)*j.dx);
      const begin=j.center*5+sign*21,end=k.center*5-sign*21;
      if((end-begin)*sign<1)continue;
      const from=this.nearestRoad(at(j,side*2)),to=this.nearestRoad(at(k,side*2));
      if(!from||!to)continue;
      const path:PathPoint[]=[];
      const bend=(a:PathPoint,b:PathPoint,c:PathPoint)=>{
        for(let m=1;m<=15;m++){
          const t=m/15,s=1-t;
          path.push({x:a.x*s*s+2*b.x*s*t+c.x*t*t,z:a.z*s*s+2*b.z*s*t+c.z*t*t,y:(a.y??.55)*s+(c.y??.55)*t,ramp:true});
        }
      };
      bend(from,lane(begin-12*sign),lane(begin));
      for(let m=begin+sign;m!==end;m+=sign)path.push(lane(m));
      bend(lane(end),lane(end+12*sign),to);
      this.ramps.push({from:from.id,to:to.id,path,cost:dist(from,to)*.49});
    }
  }
  addEvent(message: string, tone: CityEvent["tone"] = "mint") {
    this.events.unshift({ id: ++this.eventId, message, tone, cycle: this.cycle });
    this.events = this.events.slice(0, 12);
  }

  spawnNPC(role: NPCRole, x: number, z: number, homeId: string | null = null, workplaceId: string | null = null) {
    const suffix = ++this.npcId;
    const name = `${this.rng.pick(FIRST_NAMES)} ${String.fromCharCode(65 + (suffix % 20))}.`;
    const npc: NPC = {
      id: `npc-${suffix}`, name, role, x, z, cellX: x, cellZ: z, status: "idle",
      taskId: null, taskLabel: role === "resident" ? "Exploring the new settlement" : "Waiting for assignment",
      path: [], homeId, workplaceId, dwell: Math.floor(this.rng.next() * 4),
      speed: role === "courier" || role === "driver" ? 1.9 : 1.2 + this.rng.next() * 0.35,
      experience: 0,
    };
    this.npcs.push(npc); if(role!=="resident") this.staff.push(npc);
    return npc;
  }

  setDirective(directive: Directive) {
    this.directive = directive;
    this.addEvent(`${DIRECTIVES[directive].label} directive activated`, directive === "growth" ? "amber" : "mint");
  }

  setSpeed(speed: number) { this.speed = speed; }
  togglePause() { this.paused = !this.paused; return this.paused; }

  update(deltaSeconds: number) {
    if (this.paused) return;
    const scaled = Math.min(deltaSeconds, 0.08) * this.speed;
    this.updateNPCMovement(scaled);
    this.accumulator += scaled;
    while (this.accumulator >= 1.05) {
      this.accumulator -= 1.05;
      this.tick();
    }
  }

  computeMetrics(): CitySnapshot {
    const activeNPCs = this.npcs.filter((npc) => npc.status !== "idle" && npc.status !== "resting").length;
    const cacheKey = [this.worldVersion, this.population, this.cycle, this.directive, this.paused, this.speed, this.tasks.length, this.npcs.length, activeNPCs, this.incident.type].join("|");
    if (this.metricsCache?.key === cacheKey) return this.metricsCache.value;
    const cells = this.parcels;
    const homes = cells.filter((cell) => cell.kind === "building" && cell.zone === "habitat");
    const workplaces = cells.filter((cell) => cell.kind === "building" && cell.zone !== "habitat");
    const serviceCells = cells.filter((cell) => cell.kind === "service");
    const online = (type: ServiceType) => serviceCells.filter((cell) => cell.service === type).length;
    const capacity = homes.reduce((sum, cell) => sum + cell.capacity, 0);
    const jobs = workplaces.reduce((sum, cell) => sum + cell.jobs, 0) + serviceCells.reduce((sum, cell) => sum + cell.jobs, 0);
    const buildings = cells.filter((cell) => cell.kind === "building" || cell.kind === "service").length;
    const roadCount = cells.filter((cell) => cell.kind === "road").length;
    const parkCount = cells.filter((cell) => cell.kind === "park").length;
    const developedParcels = buildings + parkCount + cells.filter((cell) => cell.kind === "construction" && cell.projectType === "upgrade").length;
    const utilityOutput = (type: "solar" | "water") => serviceCells
      .filter((cell) => cell.service === type)
      .reduce((sum, cell) => sum + SERVICE_CONFIG[type].capacity * (1 + Math.max(0, cell.level - 1) * 0.75), 0);
    const powerSupply = 24 + utilityOutput("solar");
    const powerDemand = 12 + this.population * 1.6 + buildings * 3.2;
    const waterSupply = 22 + utilityOutput("water") + online("farm") * 12;
    const waterDemand = 10 + this.population * 1.25 + buildings * 2.1;
    const power = clamp(Math.round((powerSupply / Math.max(1, powerDemand)) * 100), 0, 120);
    const water = clamp(Math.round((waterSupply / Math.max(1, waterDemand)) * 100), 0, 120);
    const health = clamp(Math.round(28 + online("clinic") * 72 + online("farm") * 8 - (this.incident.type === "medical" ? 16 : 0)), 15, 100);
    const safety = clamp(Math.round(26 + online("fire") * 68 + online("clinic") * 7 - (this.incident.type === "fire" ? 24 : 0)), 12, 100);
    const education = clamp(Math.round(22 + online("school") * 78), 15, 100);
    const ecology = clamp(Math.round(66 + parkCount * 3.4 + online("farm") * 7 + online("recycling") * 10 - buildings * 0.34), 45, 100);
    const happiness = clamp(Math.round(40 + Math.min(power, 100) * 0.11 + Math.min(water, 100) * 0.11 + health * 0.1 + safety * 0.08 + ecology * 0.12 + education * 0.05), 30, 99);
    const servicesStatus = (Object.keys(SERVICE_CONFIG) as ServiceType[]).map((type) => {
      const count = online(type);
      const planned = cells.filter((cell) => cell.kind === "construction" && cell.projectService === type).length;
      const config = SERVICE_CONFIG[type];
      let coverage = 0;
      if (type === "civic") coverage = 100;
      if (type === "solar") coverage = Math.min(100, power);
      if (type === "water") coverage = Math.min(100, water);
      if (type === "clinic") coverage = health;
      if (type === "fire") coverage = safety;
      if (type === "school") coverage = education;
      if (["farm", "recycling"].includes(type)) coverage = ecology;
      if (type === "depot") coverage = count ? Math.min(100, 55 + count * 32) : 0;
      if (type === "transit") coverage = count ? Math.min(100, 62 + count * 28) : 0;
      return { type, label: config.label, short: config.short, online: count, planned, unlockPopulation: config.unlockPopulation, coverage, color: config.color };
    });
    const snapshot: CitySnapshot = {
      population: this.population, capacity, jobs, buildings, developedParcels, services: serviceCells.length,
      roads: roadCount, npcs: this.npcs.length, activeNPCs,
      queuedTasks: this.tasks.length, happiness, ecology, power, water, safety, health, education,
      day: this.day, minute: this.minute, cycle: this.cycle, phase: this.phaseName(developedParcels), directive: this.directive,
      paused: this.paused, speed: this.speed, servicesStatus,
    };
    this.metricsCache = { key: cacheKey, value: snapshot };
    return snapshot;
  }

  phaseName(parcels = this.parcels.filter((cell) => this.isDevelopedLot(cell)).length) {
    if (parcels <= 3) return "Founding settlement";
    if (parcels <= 8) return "Garden village";
    if (parcels <= 18) return "Connected district";
    if (parcels <= 34) return "Living borough";
    if (parcels < DISTRICT_BUILD_START) return "Aurelia city";
    if (parcels <= 130) return "Regional capital";
    if (parcels < METROPOLIS_MILESTONE) return "Growing metropolis";
    return "Complete metropolis";
  }

  nextNeededService(): ServiceType | null {
    const services = (Object.keys(SERVICE_CONFIG) as ServiceType[]).filter((type) => type !== "civic");
    const online = new Set<ServiceType>();
    const planned = new Set<ServiceType>();
    for (const cell of this.parcels) {
      if (cell.service) online.add(cell.service);
      if (cell.projectService) planned.add(cell.projectService);
    }
    for (const type of services) {
      const config = SERVICE_CONFIG[type];
      if (this.population >= config.unlockPopulation && !online.has(type) && !planned.has(type)) return type;
    }
    const metrics = this.computeMetrics();
    const solarPlanned = planned.has("solar");
    const waterPlanned = planned.has("water");
    if ((metrics.power < 76 || metrics.water < 76)) {
      if (metrics.power <= metrics.water && !solarPlanned) return "solar";
      if (!waterPlanned) return "water";
      if (!solarPlanned) return "solar";
    }
    return null;
  }

  prepareProject(cell: Cell, projectType: Exclude<ProjectType, null>, zone: Zone, service: ServiceType | null, level: number, label: string, announce = true) {
    cell.kind = "construction";
    cell.projectType = projectType;
    cell.projectZone = zone;
    cell.projectService = service;
    cell.progress = 0.02;
    cell.targetLevel = level;
    cell.name = `${label} site`;
    const taskType: TaskType = projectType === "road" ? "roadwork" : projectType === "upgrade" ? "upgrade" : "construct";
    const required = projectType === "service" ? 10 : projectType === "road" ? 4 : projectType === "park" ? 5 : 7 + level * 1.4;
    this.queueTask(taskType, `Build ${label}`, cell.x, cell.z, projectType === "service" ? 9 : 7, required);
    if (announce) this.addEvent(`${label} approved — builders dispatched`, projectType === "service" ? "sky" : "amber");
    this.worldVersion++;
  }

  queueTask(type: TaskType, label: string, targetX: number, targetZ: number, priority: number, workRequired: number) {
    if (this.tasks.some((task) => task.type === type && task.targetX === targetX && task.targetZ === targetZ)) return null;
    const task: Task = {
      id: `task-${++this.taskId}`, type, label, targetX, targetZ, priority, progress: 0,
      workRequired, status: "queued", assignedTo: null, createdAt: this.cycle, lastAssignedAt: this.cycle, lastProgressAt: this.cycle,
    };
    this.tasks.push(task);
    this.tasks.sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);
    return task;
  }

  assignTasks() {
    const queued = this.tasks.filter((task) => task.status === "queued");
    queued.forEach((task) => {
      const targetCell = this.cell(task.targetX, task.targetZ);
      if (task.type === "roadwork" && targetCell && !this.neighbors(targetCell).some((cell) => cell.kind === "road")) return;
      const allowed = taskRoles(task.type);
      const candidates = this.staff.filter((npc) => allowed.includes(npc.role) && !npc.taskId && npc.status !== "traveling");
      if (!candidates.length) return;
      const npc = candidates.sort((a, b) => Math.hypot(a.x - task.targetX, a.z - task.targetZ) - Math.hypot(b.x - task.targetX, b.z - task.targetZ))[0];
      const start = this.nearestRoad(npc);
      const targetRoad = targetCell ? this.nearestRoad(targetCell) : null;
      const path = this.findPath(start, targetRoad, targetRoad);
      npc.taskId = task.id;
      npc.taskLabel = task.label;
      npc.path = path;
      npc.status = path.length ? (task.type.includes("response") || task.type.includes("call") ? "responding" : "traveling") : "working";
      task.status = path.length ? "assigned" : "active";
      task.assignedTo = npc.id;
      task.lastAssignedAt = this.cycle;
    });
  }

  progressWork() {
    this.tasks.slice().forEach((task) => {
      if (!task.assignedTo) return;
      const npc = this.staff.find((item) => item.id === task.assignedTo);
      if (!npc || npc.status !== "working") return;
      const skill = 0.82 + npc.experience * 0.03;
      task.progress += skill;
      task.status = "active";
      task.lastProgressAt = this.cycle;
      const cell = this.cell(task.targetX, task.targetZ);
      if (cell?.kind === "construction") {
        cell.progress = clamp(task.progress / task.workRequired, 0.02, 1);
        this.worldVersion++;
      }
      if (task.progress >= task.workRequired) this.completeTask(task, npc);
    });
  }

  completeTask(task: Task, npc: NPC) {
    const cell = this.cell(task.targetX, task.targetZ);
    if (cell && ["construct", "roadwork", "upgrade"].includes(task.type)) {
      this.completeProject(cell);
    } else if (cell) {
      cell.health = Math.min(100, cell.health + 18);
      if (task.type === "garden-care") this.addEvent(`${npc.name} restored a neighborhood garden`, "mint");
      if (task.type === "delivery") this.addEvent(`${npc.name} delivered materials to ${cell.name}`, "amber");
      if (task.type === "power-check") {
        if (this.incident.type === "outage") this.resolveIncident(`${npc.name} restored the microgrid`);
        else this.addEvent(`${npc.name} balanced the local microgrid`, "sky");
      }
      if (task.type === "water-check") this.addEvent(`${npc.name} inspected the water loop`, "sky");
      if (task.type === "medical-call") this.resolveIncident(`${npc.name} completed a medical call`);
      if (task.type === "fire-response") this.resolveIncident(`${npc.name} contained the fire`);
      if (task.type === "recycling-run") this.addEvent(`${npc.name} completed a circular materials run`, "mint");
    }
    npc.experience++;
    npc.taskId = null;
    npc.taskLabel = "Returning to the network";
    npc.status = "idle";
    npc.dwell = 2;
    this.tasks = this.tasks.filter((item) => item.id !== task.id);
  }

  completeProject(cell: Cell) {
    const project = cell.projectType;
    const service = cell.projectService;
    const zone = cell.projectZone;
    if (project === "road") {
      const isCrossStreet = cell.name === "Cross street site";
      cell.kind = "road";
      cell.zone = "none";
      cell.service = null;
      cell.name = isCrossStreet ? "Cross street" : "Living street";
      cell.level = 0;
      cell.targetLevel = 0;
      cell.capacity = 0;
      cell.jobs = 0;
      cell.residents = 0;
      if (!isCrossStreet) this.addEvent("A new walkable lane joined the city network", "sky");
      else if (!this.parcels.some((lot) => lot.kind === "construction" && lot.name === "Cross street site")) {
        this.addEvent("A cross street opened a shorter route through the city", "sky");
      }
    } else if (project === "park") {
      cell.kind = "park";
      cell.name = "Community garden";
      cell.level = 1;
      this.addEvent("A new community garden opened", "mint");
    } else if (project === "service" && service) {
      cell.kind = "service";
      cell.zone = "civic";
      cell.service = service;
      cell.level = Math.max(1, cell.targetLevel);
      cell.name = SERVICE_CONFIG[service].label;
      cell.capacity = 0;
      cell.jobs = service === "transit" ? 10 : 5;
      this.addEvent(`${cell.name} is now online`, "mint");
      this.spawnServiceStaff(cell, service);
    } else {
      const wasUpgrade = project === "upgrade";
      cell.kind = "building";
      cell.zone = zone === "none" ? "habitat" : zone;
      cell.level = Math.max(1, cell.targetLevel);
      cell.name = wasUpgrade ? cell.name : (cell.zone==="market"?"Market":cell.zone==="research"?"Studios":cell.zone==="culture"?"Gallery":this.rng.pick(BUILDING_NAMES))+" "+cell.id.slice(1);
      if (cell.zone === "habitat") {
        cell.capacity = cell.level * 14;
        cell.jobs = Math.max(1, cell.level);
      } else {
        cell.capacity = 0;
        cell.jobs = cell.level * 9;
      }
      this.addEvent(wasUpgrade ? `${cell.name} expansion completed` : `${cell.name} welcomed its first occupants`, "mint");
    }
    cell.progress = 1;
    cell.projectType = null;
    cell.projectZone = "none";
    cell.projectService = null;
    cell.health = 100;
    this.worldVersion++;
  }

  spawnServiceStaff(cell: Cell, service: ServiceType) {
    if(this.npcs.some(n=>n.role===SERVICE_CONFIG[service].staff))return;
    const role = SERVICE_CONFIG[service].staff;
    if (!role) return;
    const road = this.nearestRoad(cell);
    if (!road) return;
    const count = service === "transit" || service === "clinic" || service === "fire" ? 2 : 1;
    for (let i = 0; i < count; i++) this.spawnNPC(role, road.x, road.z, null, cell.id);
  }

  generateRoutineTask() {
    const services = this.parcels.filter((cell) => cell.kind === "service" && cell.service !== "civic");
    const parks = this.parcels.filter((cell) => cell.kind === "park");
    const buildings = this.parcels.filter((cell) => cell.kind === "building");
    const options: Array<() => Task | null> = [];
    const solar = services.find((cell) => cell.service === "solar");
    const water = services.find((cell) => cell.service === "water");
    const depot = services.find((cell) => cell.service === "depot");
    const school = services.find((cell) => cell.service === "school");
    const recycling = services.find((cell) => cell.service === "recycling");
    const transit = services.find((cell) => cell.service === "transit");
    if (solar) options.push(() => this.queueTask("power-check", "Inspect solar array", solar.x, solar.z, 3, 3));
    if (water) options.push(() => this.queueTask("water-check", "Test water loop", water.x, water.z, 3, 3));
    if (parks.length) { const park = this.rng.pick(parks); options.push(() => this.queueTask("garden-care", "Tend community garden", park.x, park.z, 2, 3)); }
    if (depot && buildings.length) { const target = this.rng.pick(buildings); options.push(() => this.queueTask("delivery", `Deliver supplies to ${target.name}`, target.x, target.z, 2, 3)); }
    if (school) options.push(() => this.queueTask("teaching", "Lead learning session", school.x, school.z, 2, 4));
    if (recycling) options.push(() => this.queueTask("recycling-run", "Collect circular materials", recycling.x, recycling.z, 2, 4));
    if (transit) options.push(() => this.queueTask("transit-run", "Operate Sunline route", transit.x, transit.z, 2, 4));
    if (options.length) this.rng.pick(options)();
  }

  triggerIncident(type: "fire" | "medical" | "outage") {
    if (this.incident.type !== "none") return;
    const buildings = this.parcels.filter((cell) => cell.kind === "building" || (cell.kind === "service" && cell.service !== "civic"));
    if (!buildings.length) return;
    const target = this.rng.pick(buildings);
    target.health = Math.max(45, target.health - (type === "fire" ? 38 : 18));
    this.incident = {
      type,
      cellId: target.id,
      label: type === "fire" ? `Fire at ${target.name}` : type === "medical" ? `Medical call at ${target.name}` : `Grid fault at ${target.name}`,
    };
    if (type === "fire") this.queueTask("fire-response", `Respond to fire at ${target.name}`, target.x, target.z, 10, 7);
    if (type === "medical") this.queueTask("medical-call", `Medical call at ${target.name}`, target.x, target.z, 10, 5);
    if (type === "outage") this.queueTask("power-check", `Restore power at ${target.name}`, target.x, target.z, 10, 6);
    this.addEvent(`${this.incident.label} — response task created`, "coral");
    this.worldVersion++;
  }

  resolveIncident(message: string) {
    if (this.incident.cellId) {
      const cell = this.cellById(this.incident.cellId);
      if (cell) cell.health = 100;
    }
    this.addEvent(`${message}; services restored`, "mint");
    this.incident = { type: "none", cellId: null, label: "No active incident" };
    this.worldVersion++;
  }

  activeProjects() {
    return this.parcels.filter((cell) => cell.kind === "construction").map((cell) => ({
      id: cell.id,
      name: cell.name,
      progress: Math.round(cell.progress * 100),
      type: cell.projectType,
      assigned: this.tasks.find((task) => task.targetX === cell.x && task.targetZ === cell.z)?.assignedTo ?? null,
    }));
  }

  private isDevelopedLot(c:Cell){return c.kind==="building"||c.kind==="park"||c.kind==="service"||c.projectType==="upgrade";}
  private indexPlaces(){
    this.homes=this.parcels.filter(c=>c.zone==="habitat"&&c.capacity>0);
    this.jobs=this.parcels.filter(c=>c.jobs>0&&c.zone!=="habitat");
    this.shops=this.parcels.filter(c=>c.zone==="market"&&c.kind==="building");
  }
  private free(p:PathPoint,margin:number){
    if(this.terrainAt(p.x,p.z)!=="land"||this.riverDistance(p.x,p.z)<2.8)return false;
    for(const r of this.routes){
      if(!r.highway&&r.open)continue;
      if(r.nodes.some(n=>near(p,n,r.highway?1.58:.9)))return false;
      for(const j of [r.junction,r.second]){
        if(!j)continue;
        const c=r.nodes[j.center],dx=p.x-c.x,dz=p.z-c.z;
        if(Math.abs(dx*j.dx+dz*j.dz)<2.45&&Math.abs(dx*j.dz-dz*j.dx)<4.5)return false;
      }
    }
    if(!this.routes[1]?.open && this.corridors.some(line=>line.some(n=>near(p,n,.84))))return false;
    return !this.parcels.some(n=>near(p,n,n.kind==="road"?margin:.98));
  }
  private branch(){
    if(this.streets.length>=910)return false;
    for(let trial=0;trial<95;trial++){
      const root=this.rng.pick(this.streets);
      if(root.route===1||root.bridge||!root.links?.length||root.links.length>=4)continue;
      const around=this.neighbors(root);
      const other=around[0];
      let heading=Math.atan2(root.z-other.z,root.x-other.x)+(around.length===1&&trial%3!==0?0:(this.rng.next()<.5?-1:1)*(1.05+.98*this.rng.next()));
      if(around.some(c=>Math.cos(heading)*(c.x-root.x)+Math.sin(heading)*(c.z-root.z)>.56*dist(root,c)))continue;
      const line:PathPoint[]=[];
      let prev:PathPoint=root,join:Cell|undefined;
      const bend=this.rng.next()*.37-.185,span=4+Math.floor(this.rng.next()*8);
      for(let i=0;i<span;i++){
        const len=1.03+this.rng.next()*.28;
        const p={x:prev.x+Math.cos(heading)*len,z:prev.z+Math.sin(heading)*len};
        if(!this.free(p,1.01)){
          const n=this.nearestRoad(p);
          if(i>=2&&n&&!n.bridge&&dist(prev,n)>.68&&dist(prev,n)<1.53&&dist(n,p)<.63)join=n;
          break;
        }
        line.push(p);prev=p;heading+=bend+.24*(this.rng.next()-.5);
      }
      if(line.length<2)continue;
      const name=this.rng.pick(["Iris","Juniper","Vale","Laurel","Aspen","Garden","Cypress","Bay","Marina","Saffron"])+" "+this.rng.pick(["Lane","Way","Drive","Crescent","Road"]);
      let anchor=root;
      for(const p of line)anchor=this.road(p,name,anchor);
      if(join)this.connect(anchor,join);
      this.changed();this.addEvent(name+" opened for development","sky");return true;
    }
    return false;
  }
  private newLot(zone:Zone):Cell|null{
    // Sample frontage along actual edges. The normal determines the entrance
    // and the depth of the lot. No row or column is assigned to a building.
    let best:{p:PathPoint;anchor:Cell;yaw:number;walk:number;score:number}|undefined;
    const count=this.streets.length,first=Math.floor(this.rng.next()*count);
    for(let i=0;i<count;i++){
      const a=this.streets[(first+i)%count];
      if(a.bridge||a.route===1)continue;
      for(const b of this.neighbors(a)){
        if(b.bridge||b.route===1)continue;
        const l=dist(a,b);if(l<.4)continue;
        const nx=(b.z-a.z)/l,nz=(a.x-b.x)/l;
        const t=.29+this.rng.next()*.42;
        const depth=.96+this.rng.next()*.21;
        const p={x:a.x+(b.x-a.x)*t+nx*depth,z:a.z+(b.z-a.z)*t+nz*depth};
        if(!this.free(p,.91))continue;
        const score=this.rng.next()*4-.22*dist(p,{x:44,z:44})+(zone==="market"?a.links!.length:0);
        if(!best||score>best.score)best={p,anchor:t<.5?a:b,yaw:Math.atan2(-nx,-nz),walk:depth*CELL_SIZE-1.3,score};
      }
      if(best&&i>=35)break;
    }
    if(!best)return null;
    const c=this.blank(best.p,"p"+(++this.number),"empty");
    Object.assign(c,{access:best.anchor.id,yaw:best.yaw,walk:best.walk,fit:.87+this.rng.next()*.1});
    return this.add(c);
  }
  private planNextProject(){
    const m=this.computeMetrics(),n=m.developedParcels;
    const pending=this.tasks.filter(t=>t.type==="construct").length;
    if(n+pending>=620||pending>=this.staff.filter(p=>p.role==="builder").length+1)return;
    const needed=this.nextNeededService();
    const habitat=this.population>=m.capacity*.61 || this.homes.length<n*(this.directive==="growth" ? .52 : .4);
    const zone:Zone=needed?"civic":!this.shops.length?"market":n% (this.directive==="ecology"?6:12)===0?"none":habitat?"habitat":this.rng.pick<Zone>(["market","research","culture"]);
    let lot=this.newLot(zone);
    if(!lot&&this.branch())lot=this.newLot(zone);
    if(!lot)return;
    const level=1+Math.floor(this.rng.next()*(dist(lot,{x:44,z:44})<11?5:3));
    this.prepareProject(lot,needed?"service":zone==="none"?"park":"building",zone,needed,needed?1:level,
      needed?SERVICE_CONFIG[needed].label:zone==="none"?"community garden":zone==="market"?"neighborhood shop":zone==="habitat"?"housing":zone+" space");
  }
  tick(){
    this.cycle++;this.minute+=12;
    if(this.minute>=1440){this.minute-=1440;this.day++;}
    this.progressWork();
    const m=this.computeMetrics();
    this.openRoutes(m.developedParcels);
    if(this.cycle%9===0){
      this.indexPlaces();
      if(this.staff.filter(n=>n.role==="builder").length<Math.min(14,2+Math.floor(m.buildings/11))){
        const road=this.rng.pick(this.streets.filter(c=>c.route!==1));this.spawnNPC("builder",road.x,road.z);
      }
      if(this.streets.length<Math.min(880,m.buildings*1.15+19)&&m.developedParcels<620)this.branch();
    }
    if(this.cycle===1||this.cycle% (this.directive==="growth"?3:5)===0)this.planNextProject();
    if(this.cycle%10===0)this.generateRoutineTask();
    if(this.cycle%30===0&&this.rng.next()<.16)this.triggerIncident(this.rng.next()>.5?"medical":"outage");
    this.assignTasks();
    if(this.cycle%2===0)this.growPeople();
    this.schedules();
  }
  private pathsFrom(origin:Cell,car:boolean){
    const key=(car?"car":"walk")+origin.id;
    let prev=this.byOrigin.get(key);if(prev)return prev;
    prev=new Map<string,string>();
    const cost=new Map([[origin.id,0]]),queue=[origin];
    for(let i=0;i<queue.length;i++){
      const a=queue[i];
      const relax=(b:Cell,w:number)=>{
        const d=cost.get(a.id)!+w;
        if(d+1e-6<(cost.get(b.id)??Infinity)){cost.set(b.id,d);prev!.set(b.id,a.id);queue.push(b);}
      };
      for(const b of this.neighbors(a))relax(b,dist(a,b));
      if(car)for(const ramp of this.ramps)if(ramp.from===a.id)relax(this.sites.get(ramp.to)!,ramp.cost);
    }
    if(this.byOrigin.size>100)this.byOrigin.delete(this.byOrigin.keys().next().value!);
    this.byOrigin.set(key,prev);
    return prev;
  }
  findPath(start:Cell|null,end:Cell|null,_allowed?:Cell|null,car=false):PathPoint[]{
    if(!start||!end||start===end)return [];
    const prev=this.pathsFrom(start,car),nodes=[end];
    while(nodes[0]!==start){
      const before=this.cellById(prev.get(nodes[0].id));if(!before)return [];
      nodes.unshift(before);
    }
    const path:PathPoint[]=[];
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i],a=nodes[i-1]??n,b=nodes[i+1]??n;
      const ramp=car&&this.ramps.find(r=>r.from===a.id&&r.to===n.id);
      if(ramp){path.push(...ramp.path);continue;}
      const spacing=car ? .156 : .33;
      const f=spacing/Math.max(.1,dist(a,b));
      path.push({x:n.x-(b.z-a.z)*f,z:n.z+(b.x-a.x)*f,y:n.route===0 ? .64 : .55});
    }
    return path;
  }

  private growPeople(){
    const m=this.computeMetrics();
    if(this.population<m.capacity*.83)this.population+=Math.max(1,Math.round((m.capacity*.83-this.population)*.045));
    if(!this.homes.length||!this.jobs.length)return;
    let remaining=this.population;
    const count=Math.min(this.population,Math.max(8,Math.ceil(this.population/6)),400);
    const drivers=this.npcs.length-this.staff.length;
    for(let i=drivers;i<count;i++){
      const home=this.homes[i%this.homes.length];
      const options=this.shops.length<2?this.jobs.filter(c=>c.zone!=="market"):this.jobs;
      const work=options[(i*7+Math.floor(i/3))%options.length]??this.jobs[0];
      const driver=this.spawnNPC("resident",home.x,home.z,home.id,work.id);
      this.startLife(driver,i);
    }
    const ratio=Math.min(1,this.population/Math.max(1,m.capacity));
    for(const h of this.homes){
      h.residents=Math.min(remaining,Math.max(1,Math.floor(h.capacity*ratio)));remaining-=h.residents;
    }
    for(const h of this.homes){const v=Math.min(remaining,h.capacity-h.residents);h.residents+=v;remaining-=v;if(!remaining)break;}
  }
  private get now(){return (this.day-1)*1440+this.minute;}
  private startLife(n:NPC,i:number){
    const home=this.cellById(n.homeId)??this.homes[i%this.homes.length];
    const assigned=this.cellById(n.workplaceId);
    const job=assigned&&this.jobs.includes(assigned)&&(assigned.zone!=="market"||this.shops.length>1)?assigned:
      this.jobs.find(c=>c.zone!=="market")??this.jobs[i%this.jobs.length];
    const family="Chen Reyes Patel Silva Kim Ibrahim Ortiz Nguyen Brooks Sato Martin Khan Rossi Park Evans Vega Ford Okafor Lin Lee".split(" ");
    n.name=FIRST_NAMES[i%20]+" "+family[Math.floor(i/20)%20];
    if(!home||!job)return;
    const shops=this.shops.filter(c=>c.id!==job.id);
    const shop=shops[(i*11)%shops.length];
    const start=i===0?455:340+(i*67)%370;
    n.life={place:home.id,stage:"home",start,end:start+450+(i%6)*12,next:this.minute>720?this.now-this.minute+1440+start:Math.max(this.now+i%60,this.now-this.minute+start),
      shop:shop?.id??"",trips:0,color:i%10,heading:0,height:.55,travel:0,arrived:this.now};
    n.homeId=home.id;n.workplaceId=job.id;n.status="resting";n.taskLabel="At home · "+home.name;
    n.x=home.x;n.z=home.z;n.path=[];n.speed=2.35+(i%8)*.11;
  }
  private schedules(){
    for(const n of this.npcs){
      const life=n.life;
      if(!life||life.goal||life.next>this.now)continue;
      if(!life.shop||life.shop===n.workplaceId){
        const shop=this.shops.find(c=>c.id!==n.workplaceId);
        if(shop)life.shop=shop.id;
      }
      const stage:Stop=life.stage==="home"?"work":life.stage==="work"&&life.shop&&life.shop!==life.place?"shop":"home";
      const start=this.cellById(life.place),to=this.cellById(stage==="work"?n.workplaceId:stage==="shop"?life.shop:n.homeId);
      if(!start||!to)continue;
      const origin=this.nearestRoad(start),end=this.nearestRoad(to);
      if(!origin||!end)continue;
      const path=this.findPath(origin,end,null,true);
      if(!path.length&&origin!==end)continue;
      const key=origin.id;
      if((this.arrivalQueue.get(key)??-1)>=this.cycle)continue;
      this.arrivalQueue.set(key,this.cycle);
      life.goal=stage;n.status="traveling";life.travel=0;
      n.taskLabel=(stage==="home"?"Driving home":stage==="work"?"Driving to work":"Driving to shop")+" · "+to.name;
      // A driveway joins each building entrance to its own street.
      const driveway=(c:Cell)=>({x:c.x+Math.sin(c.yaw??0)*.37,z:c.z+Math.cos(c.yaw??0)*.37,y:.54});
      const from=driveway(start);
      n.x=from.x;n.z=from.z;
      n.path=path.length?[...path,driveway(to)]:[{x:origin.x,z:origin.z},driveway(to)];
    }
  }
  private arrive(n:NPC){
    const l=n.life!;
    l.stage=l.goal!;l.goal=undefined;l.trips++;l.arrived=this.now;
    l.place=(l.stage==="home"?n.homeId:l.stage==="work"?n.workplaceId:l.shop)!;
    const destination=this.cellById(l.place)!;
    n.status=l.stage==="work"?"working":"resting";
    n.taskLabel=(l.stage==="home"?"At home":l.stage==="work"?"Working":"Shopping")+" · "+destination.name;
    l.next=l.stage==="home"?this.now-this.minute+l.start+(this.minute>=l.start?1440:0):
      l.stage==="work"?Math.max(this.now+60,this.now-this.minute+l.end):this.now+36+(l.color%4)*12;
  }
  updateNPCMovement(dt:number){
    if(this.paused)return;
    this.randomClock+=dt;
    const traffic=new Map<string,NPC>();
    for(const n of this.npcs)if(n.life?.goal&&n.path.length)traffic.set(this.trafficKey(n.path[0]),n);
    for(const n of this.npcs){
      if(!n.path.length)continue;
      const l=n.life;
      let time=dt;
      while(n.path.length&&time>0){
        const next=n.path[0],d=dist(n,next);
        const speed=l?(next.fast?5.35:next.ramp?2.2:n.speed):n.speed;
        if(l){
          const ahead=traffic.get(this.trafficKey(next));
          if(ahead&&ahead!==n&&dist(n,ahead)<.46&&dist(ahead,next)<d)break;
          if(next.fast&&!n.path[1]?.ramp && n.path[1]?.fast && n.path[2]?.fast && d>.23 && next===n.path[0]){
            const other=traffic.get(this.trafficKey(n.path[1]));
            if(other&&other!==n&&dist(n,other)<.48)break;
          }
          l.heading=Math.atan2(next.x-n.x,next.z-n.z);
          l.travel+=Math.min(d,time*speed);
          l.height+=((next.y??.55)-l.height)*Math.min(1,time*speed/Math.max(.001,d));
        }
        if(d>time*speed){n.x+=(next.x-n.x)*time*speed/d;n.z+=(next.z-n.z)*time*speed/d;break;}
        time-=d/speed;n.x=next.x;n.z=next.z;n.cellX=n.x;n.cellZ=n.z;n.path.shift();
        if(!n.path.length){
          if(l)this.arrive(n);
          else n.status=n.taskId?"working":"idle";
        }
      }
    }
  }
  private trafficKey(p:PathPoint){return p.x.toFixed(2)+","+p.z.toFixed(2);}
  activeDrivers(){return this.npcs.filter(n=>n.life?.goal);}
  serialize(){
    return JSON.stringify({version:4,seed:this.seed,cycle:this.cycle,day:this.day,minute:this.minute,population:this.population,
      directive:this.directive,speed:this.speed,npcs:this.npcs,tasks:this.tasks,incident:this.incident,events:this.events,
      number:this.number,random:this.rng.seed,eventId:this.eventId,taskId:this.taskId,npcId:this.npcId,
      regional:this.regional,coast:this.coast,legacy:!!this.oldRiver,parcels:this.parcels,
      routes:this.routes.map(r=>({...r,nodes:r.open?r.nodes.map(n=>n.id):r.nodes}))});
  }
  restore(raw:string){
    const data=JSON.parse(raw);
    if(![1,2,3,4].includes(data.version)||!Array.isArray(data.npcs))throw new Error("Unsupported save");
    this.clear(data.seed);this.regional=!!data.regional;
    this.layout();
    if(data.version===4){
      this.number=data.number;this.coast=data.coast;
      if(data.legacy)this.oldRiver=legacyRiver(data.seed);
      for(const parcel of data.parcels)this.add(parcel);
      this.routes=data.routes.map((r:Route & {nodes:any[]})=>({...r,nodes:r.open?r.nodes.map((id:any)=>this.sites.get(id)):r.nodes}));
      this.npcs=data.npcs;this.tasks=data.tasks;this.incident=data.incident;
      this.rng.seed=data.random;
    }else{
      this.convert(data.grid);
      const offset=Math.floor((GRID_SIZE-data.grid.length)/2);
      this.npcs=data.npcs.map((n:NPC)=>({...n,...(this.regional?oldPoint(n.x+offset,n.z+offset,data.seed):{x:n.x+offset,z:n.z+offset}),taskId:null,path:[],status:"idle"}));
    }
    this.staff=this.npcs.filter(n=>n.role!=="resident");
    this.events=data.events??[];this.cycle=data.cycle;this.minute=data.minute;this.day=data.day;
    this.population=data.population;this.directive=data.directive;this.speed=data.speed??1;
    this.eventId=data.eventId??0;this.taskId=data.taskId??0;this.npcId=data.npcId??this.npcs.length;
    this.indexPlaces();this.buildRamps();this.changed();
    if(data.version<4){
      if(!data.shapedCoast)this.coast[3]=0;
      this.npcs.filter(n=>n.role==="resident").forEach((n,i)=>this.startLife(n,i));
      for(const c of this.parcels)if(c.kind==="construction")this.queueTask(c.projectType==="upgrade"?"upgrade":"construct","Resume "+c.name,c.x,c.z,7,6);
      this.addEvent("City streets and resident addresses restored","mint");
    }
  }
  private convert(saved:Cell[][]){
    const legacy=new LegacyMap(this.seed,this.regional,saved);
    if(this.regional)this.oldRiver=legacyRiver(this.seed);
    this.routes=[];this.corridors=[];
    const old=legacy.grid.flat().filter(c=>c.kind!=="empty");
    for(const c of old){
      const pos=this.regional?oldPoint(c.x,c.z,this.seed):{x:c.x,z:c.z};
      const n=this.add({...c,...pos,route:undefined,links:undefined});
      if(n.projectType==="road"){n.kind="road";n.links=[];this.streets.push(n);n.projectType=null;}
    }
    for(const c of old)if(c.kind==="road"){
      for(const n of legacy.neighbors(c))if(n.kind==="road")this.connect(this.sites.get(c.id)!,this.sites.get(n.id)!);
    }
    for(const r of legacy.routes){
      if(!r.nodes.every(n=>n.kind==="road"))continue;
      const nodes=r.nodes.map(n=>this.sites.get(n.id)!);
      const index=this.routes.length;
      nodes.forEach((n,i)=>{n.route=index;if(i)this.connect(nodes[i-1],n);});
      this.routes.push({...r,nodes,points:r.points.map(p=>oldPoint(p.x,p.z,this.seed)),open:true});
    }
    for(const n of this.parcels)if(n.kind!=="road"){
      const a=this.nearestRoad(n);
      if(a){n.access=a.id;n.yaw=Math.atan2(a.x-n.x,a.z-n.z);n.walk=dist(a,n)*CELL_SIZE-1.35;n.fit=.84;}
    }
    this.number=this.parcels.length;
  }
}
