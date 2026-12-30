import type {Cell,Route,PathPoint} from "./engine";
const GRID_SIZE=88,GRID_MID=44;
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

export function oldPoint(x: number, z: number, seed: number) {
  const u=x-GRID_MID, v=z-GRID_MID;
  const f=Math.min(1,Math.max(0,(35-Math.hypot(u,v))/11));
  const a=(seed%7919)*.013, b=(seed%1297)*.025;
  const shifted=u+f*(1.64*Math.sin(v*.31+a)+.38*Math.sin(v*.58+b));
  return {x:GRID_MID+shifted,z:z+f*(1.68*Math.sin(shifted*.30+b)+.36*Math.sin(shifted*.54-a))};
}


export function legacyRiver(seed:number){
  const rng=new RNG(seed ^ 0x37c172e);
  const transpose=rng.next()<.5,mirror=rng.next()<.5?-1:1,phase=rng.next()*Math.PI*2;
  return (x:number,z:number)=>{
    const u=(transpose?z:x)-44,v=(transpose?x:z)-44;
    return Math.abs(u*mirror-11-2.2*Math.sin(v*.19+phase)-1.25*Math.sin(v*.32-phase));
  };
}

export class LegacyMap{
  grid:Cell[][]=[];
  constructor(public seed:number, public regional:boolean, saved:Cell[][]){
    const rng=new RNG(seed ^ 0x3d291abc);
    const coast=[rng.next()*6.28,rng.next()*6.28,rng.next()*6.28,1];
    const offset=Math.floor((88-saved.length)/2);
    for(let x=0;x<88;x++){
      this.grid[x]=[];
      for(let z=0;z<88;z++){
        const dx = (x - GRID_MID + 0.5) / (GRID_SIZE * 0.454);
        const dz = (z - GRID_MID + 0.5) / (GRID_SIZE * 0.414);
        const noise = Math.sin(x * 1.73 + z * 0.67) * 0.033 + Math.cos(z * 1.31 - x * 0.19) * 0.025;
        const angle = Math.atan2(dz, dx);
        const [a, b, c, strength] = coast;
        const radius = Math.hypot(dx, dz) - strength * (-0.08 + 0.105 * Math.sin(2 * angle + a)
          + 0.095 * Math.sin(3 * angle + b) + 0.055 * Math.sin(5 * angle + c));
        const terrain = radius > 1 + noise ? "water" : radius > 0.88 + noise ? "shore" : "land";
        const raw:Partial<Cell>=saved[x-offset]?.[z-offset]??{};
        this.grid[x][z]={id:(x-offset)+":"+(z-offset),terrain,kind:"empty",...raw,route:undefined,x,z} as Cell;
      }
    }
    this.planRegion();
  }
  neighbors(c:Cell){return [this.grid[c.x+1][c.z],this.grid[c.x-1][c.z],this.grid[c.x][c.z+1],this.grid[c.x][c.z-1]];}
  routes: Route[] = [];
  private hubs:{x:number;z:number}[]=[];
  private extraLinks = new Map<string, Cell[]>();
  private parcels: Cell[] = [];
  private transpose = false;
  private mirror = 1;
  private phase = 0;
  riverDistance(x: number, z: number) {
    const u = (this.transpose ? z : x) - GRID_MID;
    const v = (this.transpose ? x : z) - GRID_MID;
    return Math.abs(u * this.mirror - 11 - 2.2 * Math.sin(v * .19 + this.phase)
      - 1.25 * Math.sin(v * .32 - this.phase));
  }

  private planRegion() {
    this.parcels = this.grid.flat();
    this.routes = [];
    this.extraLinks.clear();
    if (!this.regional) return;
    const rng = new RNG(this.seed ^ 0x37c172e);
    this.transpose = rng.next() < .5;
    this.mirror = rng.next() < .5 ? -1 : 1;
    this.phase = rng.next() * Math.PI * 2;
    const side = rng.next() < .5 ? 1 : -1;
    const point = (u: number, v: number) => ({
      x: GRID_MID + (this.transpose ? v * side : u * this.mirror),
      z: GRID_MID + (this.transpose ? u * this.mirror : v * side)
    });
    const at = (u: number, v: number) => {
      const p = point(u, Math.round(v));
      return this.grid[p.x][p.z];
    };
    for (const c of this.parcels) {
      const d = this.riverDistance(c.x, c.z);
      if (d < 1.65) c.terrain = "water";
      else if (d < 2.38 && c.terrain === "land") c.terrain = "shore";
    }
    for (const highway of [false, true]) {
      const offset = rng.next() * 6.28;
      const slope = (rng.next() < .5 ? -1 : 1) * (.52 + rng.next() * .24);
      const height = (u: number) => highway
        ? -10 + 2.9 * Math.sin(u * .16 + offset) + .8 * Math.sin(u * .31)
        : 9.5 + slope * (u < -5 ? -5 + 4 * Math.sin((u + 5) / 4) :
          u > 5 ? 5 + 4 * Math.sin((u - 5) / 4) : u);
      const nodes: Cell[] = [], points: PathPoint[] = [];
      let start = -15, end = 18;
      while (start > -28 && at(start - 1, height(start - 1)).terrain === "land") start--;
      while (end < 28 && at(end + 1, height(end + 1)).terrain === "land") end++;
      for (let u = start; u <= end; u++) {
        const v = height(u);
        const c = at(u, v);
        c.route = this.routes.length;
        c.bridge = this.riverDistance(c.x, c.z) < 2.8;
        nodes.push(c);
        for (let k = 0; k < (u === end ? 1 : 5); k++) points.push(point(u + k / 5, height(u + k / 5)));
        for (let j = -2; j <= 2; j++) {
          const near = at(u, v + j);
          if (Math.abs(Math.round(v) + j - v) < (highway ? 1.6 : 1.22)) near.reserve = true;
        }
        if (u === 0) {
          for(let j = 1; j < Math.abs(Math.round(v)); j++) at(0, Math.sign(v) * j).reserve = true;
        }
      }
      this.routes.push({ highway, points, nodes, open: false });
    }
    const freeway=this.routes[1];
    const center=freeway.nodes.findIndex(c=>this.transpose?c.z===GRID_MID:c.x===GRID_MID);
    const hub=freeway.nodes[center];
    freeway.junction={center,dx:Math.sign(GRID_MID-hub.x),dz:Math.sign(GRID_MID-hub.z)};
    // Cross-town links start and finish on the two arterial centrelines.
    const along = (c: PathPoint) => ((this.transpose ? c.z : c.x)-GRID_MID)*this.mirror;
    const across = (c: PathPoint) => ((this.transpose ? c.x : c.z)-GRID_MID)*side;
    for (const east of [false,true]) {
      for(let attempt=0;attempt<12;attempt++) {
        const anchor = (r:Route) => {
          const u = east ? Math.min(along(r.nodes[r.nodes.length-1])-1,18+Math.floor(rng.next()*5)) : -8-Math.floor(rng.next()*7);
          return r.nodes.findIndex(c=>along(c)===u);
        };
        const [avenue,highway]=this.routes;
        const a=anchor(highway), b=anchor(avenue);
        const from=highway.nodes[a], to=avenue.nodes[b];
        const lo=across(from), hi=across(to);
        const bend=east ? 1+rng.next()*2 : (rng.next()-.5)*7;
        const height=(v:number)=>{
          const t=(v-lo)/(hi-lo);
          return along(from)+(along(to)-along(from))*t+bend*Math.sin(t*Math.PI);
        };
        const nodes:Cell[]=[],points:PathPoint[]=[];
        for(let v=lo+1;v<hi;v++) {
          const c=at(Math.round(height(v)),v);
          if(c.route!==undefined || c.terrain!=="land" || this.riverDistance(c.x,c.z)<3 ||
             Math.abs(along(c)-along(nodes[nodes.length-1]??from))>1) break;
          nodes.push(c);
        }
        if(nodes.length!==hi-lo-1 || along(nodes[0])!==along(from) || along(nodes[nodes.length-1])!==along(to)) continue;
        for(let j=0;j<=(hi-lo)*5;j++) {
          const v=lo+j/5;
          points.push(point(height(v),v));
        }
        points[0]=highway.points[a*5];
        points[points.length-1]=avenue.points[b*5];
        for(const c of nodes) {
          c.route=this.routes.length;
          c.reserve=true;
          for(const n of this.neighbors(c)) if(Math.abs(along(n)-height(across(n)))<1.2) n.reserve=true;
        }
        this.routes.push({nodes,points,highway:false,open:false,connector:east?"Eastbank Drive":"Crescent Road"});

        break;
      }
    }

    if(freeway.junction && !freeway.nodes.some(c=>c.name==="Meridian Interchange"))freeway.junction=undefined;
    const second=freeway.nodes.findIndex(c=>c.name==="Hillside Interchange");
    if(second>=0 && freeway.junction)freeway.second={...freeway.junction,center:second};
  }
}