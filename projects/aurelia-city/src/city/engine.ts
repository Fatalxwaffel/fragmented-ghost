export const GRID_SIZE = 56;
export const GRID_MID = Math.floor(GRID_SIZE / 2);
export const CELL_SIZE = 3.2;
export const CITY_SAVE_KEY = "aurelia-living-city-3d-v1";
const MAX_CITY_BUILDINGS = 180;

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

export type Cell = {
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

export type PathPoint = { x: number; z: number };

export type NPC = {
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

function cellId(x: number, z: number) { return `${x}:${z}`; }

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

export class CityEngine {
  seed: number;
  rng: RNG;
  grid: Cell[][] = [];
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
  private roadCacheVersion = -1;
  private roadCache: Cell[] = [];
  private metricsCache: { key: string; value: CitySnapshot } | null = null;
  incident: { type: "none" | "fire" | "medical" | "outage"; cellId: string | null; label: string } = {
    type: "none",
    cellId: null,
    label: "No active incident",
  };

  constructor(seed = 843221) {
    this.seed = seed;
    this.rng = new RNG(seed);
    this.reset(seed);
  }

  reset(seed = this.seed + 7919) {
    this.seed = seed;
    this.rng = new RNG(seed);
    this.grid = [];
    this.npcs = [];
    this.tasks = [];
    this.events = [];
    this.cycle = 0;
    this.day = 1;
    this.minute = 7 * 60 + 30;
    this.population = 8;
    this.directive = "balanced";
    this.paused = false;
    this.speed = 1;
    this.accumulator = 0;
    this.eventId = 0;
    this.taskId = 0;
    this.npcId = 0;
    this.roadCacheVersion = -1;
    this.roadCache = [];
    this.metricsCache = null;
    this.incident = { type: "none", cellId: null, label: "No active incident" };
    this.generateTerrain();
    this.seedSettlement();
    this.worldVersion++;
    this.terrainVersion++;
    this.addEvent("Aurelia founded with two buildings and a shared road", "amber");
    this.addEvent("Two builders began surveying utility sites", "sky");
    this.addEvent("AURA growth planner is online", "mint");
  }

  generateTerrain() {
    for (let x = 0; x < GRID_SIZE; x++) {
      const column: Cell[] = [];
      for (let z = 0; z < GRID_SIZE; z++) {
        const dx = (x - GRID_MID + 0.5) / (GRID_SIZE * 0.454);
        const dz = (z - GRID_MID + 0.5) / (GRID_SIZE * 0.414);
        const noise = Math.sin(x * 1.73 + z * 0.67) * 0.033 + Math.cos(z * 1.31 - x * 0.19) * 0.025;
        const radius = Math.sqrt(dx * dx + dz * dz);
        const terrain: Terrain = radius > 1 + noise ? "water" : radius > 0.88 + noise ? "shore" : "land";
        column.push({
          id: cellId(x, z), x, z, terrain, kind: "empty", zone: "none", level: 0,
          targetLevel: 0, progress: 0, health: 100, capacity: 0, jobs: 0, residents: 0,
          service: null, projectType: null, projectZone: "none", projectService: null,
          variant: Math.floor(this.rng.next() * 8), name: "Open land",
        });
      }
      this.grid.push(column);
    }
  }

  seedSettlement() {
    const roads = [
      [GRID_MID - 3, GRID_MID], [GRID_MID - 2, GRID_MID], [GRID_MID - 1, GRID_MID],
      [GRID_MID, GRID_MID], [GRID_MID + 1, GRID_MID], [GRID_MID + 2, GRID_MID], [GRID_MID + 3, GRID_MID],
      [GRID_MID, GRID_MID - 2], [GRID_MID, GRID_MID - 1], [GRID_MID, GRID_MID + 1], [GRID_MID, GRID_MID + 2],
    ];
    roads.forEach(([x, z]) => {
      const cell = this.cell(x, z);
      if (cell && cell.terrain === "land") {
        cell.kind = "road";
        cell.name = "Founder Way";
      }
    });

    const hall = this.cell(GRID_MID - 1, GRID_MID - 1);
    if (hall) {
      Object.assign(hall, {
        kind: "service", zone: "civic", level: 2, targetLevel: 2, service: "civic",
        capacity: 0, jobs: 6, residents: 0, name: "Founder Hall",
      });
    }
    const home = this.cell(GRID_MID + 1, GRID_MID + 1);
    if (home) {
      Object.assign(home, {
        kind: "building", zone: "habitat", level: 2, targetLevel: 2,
        capacity: 20, jobs: 1, residents: 8, name: "Seed Habitat",
      });
    }

    this.spawnNPC("builder", GRID_MID - 1, GRID_MID, hall?.id ?? null, hall?.id ?? null);
    this.spawnNPC("builder", GRID_MID + 1, GRID_MID, home?.id ?? null, hall?.id ?? null);
    for (let i = 0; i < 4; i++) this.spawnNPC("resident", GRID_MID + 1, GRID_MID, home?.id ?? null, hall?.id ?? null);
  }

  cell(x: number, z: number) { return this.grid[x]?.[z] ?? null; }
  cellById(id: string | null) {
    if (!id) return null;
    const [x, z] = id.split(":").map(Number);
    return this.cell(x, z);
  }
  neighbors(cell: Cell) {
    return [this.cell(cell.x + 1, cell.z), this.cell(cell.x - 1, cell.z), this.cell(cell.x, cell.z + 1), this.cell(cell.x, cell.z - 1)].filter(Boolean) as Cell[];
  }
  roadCells() {
    if (this.roadCacheVersion !== this.worldVersion) {
      this.roadCache = this.grid.flat().filter((cell) => cell.kind === "road");
      this.roadCacheVersion = this.worldVersion;
    }
    return this.roadCache;
  }
  isRoadLike(cell: Cell | null) {
    return Boolean(cell && (cell.kind === "road" || (cell.kind === "construction" && cell.projectType === "road")));
  }
  roadDegree(cell: Cell) { return this.neighbors(cell).filter((neighbor) => this.isRoadLike(neighbor)).length; }
  roadEndpoints(includePlanned = false) {
    return this.grid.flat().filter((cell) => {
      const eligible = cell.kind === "road" || (includePlanned && cell.kind === "construction" && cell.projectType === "road");
      return eligible && this.roadDegree(cell) <= 1;
    });
  }
  developedCells() { return this.grid.flat().filter((cell) => ["building", "service", "park", "construction"].includes(cell.kind)); }

  roadTargetOptions(origin: Cell) {
    const connected = this.neighbors(origin).filter((neighbor) => this.isRoadLike(neighbor));
    let directions: Array<[number, number]> = [];
    if (connected.length === 1) {
      const dx = origin.x - connected[0].x;
      const dz = origin.z - connected[0].z;
      const turns: Array<[number, number]> = (origin.x + origin.z) % 2
        ? [[-dz, dx], [dz, -dx]]
        : [[dz, -dx], [-dz, dx]];
      directions = [[dx, dz], ...turns];
    } else {
      directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      directions.sort((a, b) => {
        const outwardX = origin.x - GRID_MID;
        const outwardZ = origin.z - GRID_MID;
        return b[0] * outwardX + b[1] * outwardZ - (a[0] * outwardX + a[1] * outwardZ);
      });
    }
    return directions.map(([dx, dz], order) => ({ cell: this.cell(origin.x + dx, origin.z + dz), dx, dz, order }))
      .filter((option): option is { cell: Cell; dx: number; dz: number; order: number } => Boolean(option.cell && option.cell.terrain === "land" && option.cell.kind === "empty"));
  }

  reservedRoadTargets() {
    const reserved = new Set<string>();
    this.roadEndpoints(true).forEach((endpoint) => {
      const target = this.roadTargetOptions(endpoint)[0]?.cell;
      if (target) reserved.add(target.id);
    });
    this.roadCells()
      .filter((road) => this.roadDegree(road) === 2 && this.roadTargetOptions(road).length > 0)
      .sort((a, b) => Math.hypot(b.x - GRID_MID, b.z - GRID_MID) - Math.hypot(a.x - GRID_MID, a.z - GRID_MID))
      .slice(0, 12)
      .forEach((anchor) => {
        const target = this.roadTargetOptions(anchor)[0]?.cell;
        if (target) reserved.add(target.id);
      });
    this.grid.flat().filter((cell) => cell.kind === "construction" && cell.projectType === "road").forEach((cell) => reserved.add(cell.id));
    return reserved;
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
    this.npcs.push(npc);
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

  tick() {
    this.cycle++;
    this.minute += 12;
    if (this.minute >= 1440) { this.minute -= 1440; this.day++; }
    this.progressWork();
    this.assignTasks();
    if (this.cycle % 10 === 0) this.repairTaskNetwork();
    if (this.cycle % 12 === 0) this.ensureWorkforce();
    this.updateResidents();
    this.updatePopulation();
    if (this.cycle === 1) this.planService("solar");
    if (this.cycle === 3) this.planService("water");
    if (this.cycle > 4 && this.cycle % (this.directive === "growth" ? 3 : 5) === 0) this.planNextProject();
    if (this.cycle % 8 === 0) this.generateRoutineTask();
    if (this.cycle % 16 === 0) this.checkUpgrades();
    if (this.cycle % 7 === 0) this.maybeAddRoad();
    if (this.cycle % 30 === 0 && this.incident.type === "none" && this.rng.next() < 0.22) this.triggerIncident(this.rng.next() > 0.55 ? "medical" : "outage");
  }

  updatePopulation() {
    const metrics = this.computeMetrics();
    const serviceFloor = Math.min(metrics.power, metrics.water);
    const target = Math.floor(metrics.capacity * (serviceFloor < 45 ? 0.48 : serviceFloor < 75 ? 0.68 : 0.84));
    if (this.population < target && this.cycle % 2 === 0) this.population += Math.max(1, Math.round((target - this.population) * 0.045));
    if (this.population > metrics.capacity) this.population = Math.max(metrics.capacity, this.population - 1);

    const homes = this.grid.flat().filter((cell) => cell.kind === "building" && cell.zone === "habitat");
    let remaining = this.population;
    homes.forEach((home) => {
      home.residents = Math.min(home.capacity, remaining);
      remaining -= home.residents;
    });

    const residentNPCs = this.npcs.filter((npc) => npc.role === "resident").length;
    const desired = Math.min(24, Math.max(4, Math.round(this.population / 7)));
    if (residentNPCs < desired && this.cycle % 3 === 0) {
      const home = homes.find((cell) => cell.residents > 0) ?? homes[0];
      const road = home ? this.neighbors(home).find((cell) => cell.kind === "road") : this.cell(GRID_MID, GRID_MID);
      if (road) this.spawnNPC("resident", road.x, road.z, home?.id ?? null, this.pickWorkplace()?.id ?? null);
    }
  }

  computeMetrics(): CitySnapshot {
    const activeNPCs = this.npcs.filter((npc) => npc.status !== "idle" && npc.status !== "resting").length;
    const cacheKey = [this.worldVersion, this.population, this.cycle, this.directive, this.paused, this.speed, this.tasks.length, this.npcs.length, activeNPCs, this.incident.type].join("|");
    if (this.metricsCache?.key === cacheKey) return this.metricsCache.value;
    const cells = this.grid.flat();
    const homes = cells.filter((cell) => cell.kind === "building" && cell.zone === "habitat");
    const workplaces = cells.filter((cell) => cell.kind === "building" && cell.zone !== "habitat");
    const serviceCells = cells.filter((cell) => cell.kind === "service");
    const online = (type: ServiceType) => serviceCells.filter((cell) => cell.service === type).length;
    const capacity = homes.reduce((sum, cell) => sum + cell.capacity, 0);
    const jobs = workplaces.reduce((sum, cell) => sum + cell.jobs, 0) + serviceCells.reduce((sum, cell) => sum + cell.jobs, 0);
    const buildings = cells.filter((cell) => cell.kind === "building" || cell.kind === "service").length;
    const roadCount = cells.filter((cell) => cell.kind === "road").length;
    const parkCount = cells.filter((cell) => cell.kind === "park").length;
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
      population: this.population, capacity, jobs, buildings, services: serviceCells.length,
      roads: roadCount, npcs: this.npcs.length, activeNPCs,
      queuedTasks: this.tasks.length, happiness, ecology, power, water, safety, health, education,
      day: this.day, minute: this.minute, cycle: this.cycle, phase: this.phaseName(buildings + parkCount), directive: this.directive,
      paused: this.paused, speed: this.speed, servicesStatus,
    };
    this.metricsCache = { key: cacheKey, value: snapshot };
    return snapshot;
  }

  phaseName(buildings = this.grid.flat().filter((cell) => cell.kind === "building" || cell.kind === "service").length) {
    if (buildings <= 3) return "Founding settlement";
    if (buildings <= 8) return "Garden village";
    if (buildings <= 18) return "Connected district";
    if (buildings <= 34) return "Living borough";
    if (buildings <= 75) return "Aurelia city";
    if (buildings <= 130) return "Regional capital";
    if (buildings < MAX_CITY_BUILDINGS) return "Growing metropolis";
    return "Complete metropolis";
  }

  planNextProject() {
    const activeProjects = this.grid.flat().filter((cell) => cell.kind === "construction").length;
    const builderCount = this.npcs.filter((npc) => npc.role === "builder").length;
    const projectLimit = Math.min(7, Math.max(3, builderCount + (this.directive === "growth" ? 1 : 0)));
    if (activeProjects >= projectLimit) return;
    const metrics = this.computeMetrics();
    const developedCount = this.grid.flat().filter((cell) => cell.kind === "building" || cell.kind === "service" || cell.kind === "park").length;
    const needed = this.nextNeededService();
    if (developedCount >= MAX_CITY_BUILDINGS) {
      if (needed && this.planService(needed)) return;
      if (this.cycle % 24 === 0) this.checkUpgrades();
      return;
    }
    if (needed && (this.directive === "services" || activeProjects < 1)) {
      if (this.planService(needed)) return;
    }
    if (this.shouldExpandRoads() && this.maybeAddRoad(true)) return;
    if (needed && activeProjects < 2) {
      if (this.planService(needed)) return;
    }

    const capacityRatio = this.population / Math.max(1, metrics.capacity);
    if (this.directive === "ecology" && this.cycle % 10 === 0) {
      if (this.planPark()) return;
    }
    if (capacityRatio > 0.63 || metrics.capacity < 24 || this.directive === "growth") {
      if (this.planBuilding("habitat")) return;
    } else if (metrics.jobs < this.population * 0.5) {
      if (this.planBuilding(this.rng.next() > 0.45 ? "market" : "research")) return;
    } else if (this.rng.next() > 0.72) {
      if (this.planPark()) return;
    } else {
      if (this.planBuilding(this.rng.next() > 0.5 ? "culture" : "habitat")) return;
    }
    this.maybeAddRoad(true);
  }

  nextNeededService(): ServiceType | null {
    const services = (Object.keys(SERVICE_CONFIG) as ServiceType[]).filter((type) => type !== "civic");
    for (const type of services) {
      const config = SERVICE_CONFIG[type];
      const online = this.grid.flat().some((cell) => cell.service === type);
      const planned = this.grid.flat().some((cell) => cell.projectService === type);
      if (this.population >= config.unlockPopulation && !online && !planned) return type;
    }
    const metrics = this.computeMetrics();
    const solarPlanned = this.grid.flat().some((cell) => cell.projectService === "solar");
    const waterPlanned = this.grid.flat().some((cell) => cell.projectService === "water");
    if ((metrics.power < 76 || metrics.water < 76)) {
      if (metrics.power <= metrics.water && !solarPlanned) return "solar";
      if (!waterPlanned) return "water";
      if (!solarPlanned) return "solar";
    }
    return null;
  }

  scoreLot(cell: Cell, preferred: Zone) {
    const neighbors = this.neighbors(cell);
    const roadAccess = neighbors.filter((neighbor) => neighbor.kind === "road").length;
    const nearby = this.grid.flat().filter((other) => Math.abs(other.x - cell.x) + Math.abs(other.z - cell.z) <= 3);
    const density = nearby.filter((other) => other.kind === "building" || other.kind === "service").length;
    const green = nearby.filter((other) => other.kind === "park" || other.service === "farm").length;
    const center = GRID_SIZE * 0.54 - Math.hypot(cell.x - GRID_MID, cell.z - GRID_MID);
    let score = roadAccess * 14 + center + this.rng.next() * 4 - density * 0.8;
    if (preferred === "habitat") score += green * 3 - density * 0.2;
    if (preferred === "market") score += density * 2.1 + roadAccess * 3;
    if (preferred === "research") score += center * 0.5;
    if (this.directive === "ecology") score += green * 4 - density;
    if (this.directive === "growth") score += center * 1.2;
    return score;
  }

  openLots() {
    const reserved = this.reservedRoadTargets();
    return this.grid.flat().filter((cell) => (
      cell.terrain === "land" &&
      cell.kind === "empty" &&
      !reserved.has(cell.id) &&
      this.neighbors(cell).some((neighbor) => neighbor.kind === "road")
    ));
  }

  pickLot(zone: Zone) {
    const candidates = this.openLots();
    if (!candidates.length) return null;
    return candidates.map((cell) => ({ cell, score: this.scoreLot(cell, zone) })).sort((a, b) => b.score - a.score)[0].cell;
  }

  planBuilding(zone: Exclude<Zone, "none" | "civic">) {
    const cell = this.pickLot(zone);
    if (!cell) return this.maybeAddRoad(true);
    const level = zone === "habitat" ? 1 + Math.floor(this.rng.next() * 3) : 1 + Math.floor(this.rng.next() * 2);
    this.prepareProject(cell, "building", zone, null, level, zone === "habitat" ? "New habitat" : `${zone} workplace`);
    return true;
  }

  planService(type: ServiceType) {
    if (type === "civic") return false;
    const cells = this.grid.flat();
    const onlineCount = cells.filter((cell) => cell.service === type).length;
    const planned = cells.some((cell) => cell.projectService === type);
    const repeatableUtility = type === "solar" || type === "water";
    if (planned || (!repeatableUtility && onlineCount > 0) || (repeatableUtility && onlineCount >= 24)) return false;
    const cell = this.pickLot(type === "farm" || type === "recycling" ? "research" : "civic");
    if (!cell) return this.maybeAddRoad(true);
    const label = onlineCount ? `${SERVICE_CONFIG[type].label} ${onlineCount + 1}` : SERVICE_CONFIG[type].label;
    const utilityLevel = repeatableUtility ? clamp(1 + Math.floor(onlineCount / 3), 1, 5) : 1;
    this.prepareProject(cell, "service", "civic", type, type === "water" ? Math.max(2, utilityLevel) : utilityLevel, label);
    return true;
  }

  planPark() {
    const cell = this.pickLot("habitat");
    if (!cell) return false;
    this.prepareProject(cell, "park", "none", null, 1, "Community garden");
    return true;
  }

  prepareProject(cell: Cell, projectType: Exclude<ProjectType, null>, zone: Zone, service: ServiceType | null, level: number, label: string) {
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
    this.addEvent(`${label} approved — builders dispatched`, projectType === "service" ? "sky" : "amber");
    this.worldVersion++;
  }

  shouldExpandRoads() {
    const built = this.grid.flat().filter((cell) => cell.kind === "building" || cell.kind === "service" || cell.kind === "park").length;
    const roads = this.roadCells().length;
    const availableLots = this.openLots().length;
    if (built >= MAX_CITY_BUILDINGS) return false;
    return availableLots < 16 || roads < Math.max(14, Math.ceil(built * 0.58) + 12);
  }

  maybeAddRoad(force = false) {
    if (!force && !this.shouldExpandRoads()) return false;
    const activeRoadwork = this.grid.flat().filter((cell) => cell.kind === "construction" && cell.projectType === "road").length;
    if (activeRoadwork >= (this.directive === "growth" ? 2 : 1)) return false;

    const makeCandidates = (origins: Cell[], branch: boolean) => origins.flatMap((origin) => (
      this.roadTargetOptions(origin).map((option) => {
        const roadConnections = this.neighbors(option.cell).filter((neighbor) => this.isRoadLike(neighbor)).length;
        const outward = Math.hypot(option.cell.x - GRID_MID, option.cell.z - GRID_MID);
        const loopBonus = roadConnections > 1 ? 26 : 0;
        const straightBonus = branch ? 0 : Math.max(0, 9 - option.order * 5);
        return {
          origin,
          target: option.cell,
          branch,
          score: outward * 0.22 + loopBonus + straightBonus + this.rng.next() * 7,
        };
      })
    ));

    const endpointCandidates = makeCandidates(this.roadEndpoints(), false);
    const branchOrigins = this.roadCells().filter((road) => this.roadDegree(road) === 2 && this.roadTargetOptions(road).length > 0);
    const branchCandidates = makeCandidates(branchOrigins, true);
    const useBranch = this.cycle % 28 === 0 && branchCandidates.length > 0;
    let candidates = useBranch ? branchCandidates : endpointCandidates;
    if (!candidates.length) candidates = branchCandidates;
    if (!candidates.length) {
      const fallbackOrigins = this.roadCells().filter((road) => this.roadDegree(road) < 4);
      candidates = makeCandidates(fallbackOrigins, true);
    }
    const selected = candidates.sort((a, b) => b.score - a.score)[0];
    if (!selected) return this.planCorridorRetrofit();
    this.prepareProject(selected.target, "road", "none", null, 0, selected.branch ? "new street branch" : "mobility lane");
    return true;
  }

  planCorridorRetrofit() {
    type RetrofitCandidate = { cell: Cell; score: number };
    const directions: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const candidates: RetrofitCandidate[] = [];
    this.roadCells().forEach((road) => {
      directions.forEach(([dx, dz]) => {
        const barrier = this.cell(road.x + dx, road.z + dz);
        const beyond = this.cell(road.x + dx * 2, road.z + dz * 2);
        if (!barrier || !beyond || beyond.terrain !== "land" || beyond.kind !== "empty") return;
        if (barrier.kind !== "park" && barrier.kind !== "building") return;
        const outward = Math.hypot(beyond.x - GRID_MID, beyond.z - GRID_MID);
        const disruption = barrier.kind === "park" ? 0 : 30 + barrier.residents * 0.4 + barrier.level * 3;
        candidates.push({ cell: barrier, score: outward - disruption + this.rng.next() * 4 });
      });
    });
    const selected = candidates.sort((a, b) => b.score - a.score)[0]?.cell;
    if (!selected) return false;
    this.prepareProject(selected, "road", "none", null, 0, "mobility corridor retrofit");
    this.addEvent("AURA reopened a protected growth corridor before the district could seal itself in", "sky");
    return true;
  }

  checkUpgrades() {
    if (this.tasks.some((task) => ["upgrade", "construct"].includes(task.type) && task.status !== "active")) return;
    const metrics = this.computeMetrics();
    if (this.population / Math.max(1, metrics.capacity) < 0.82) return;
    const candidates = this.grid.flat().filter((cell) => cell.kind === "building" && cell.level < 5);
    if (!candidates.length) return;
    const target = candidates.sort((a, b) => b.residents - a.residents)[0];
    target.kind = "construction";
    target.projectType = "upgrade";
    target.projectZone = target.zone;
    target.targetLevel = target.level + 1;
    target.progress = 0.06;
    this.queueTask("upgrade", `Add a level to ${target.name}`, target.x, target.z, 6, 8);
    this.addEvent(`${target.name} scheduled for an adaptive expansion`, "amber");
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
      const allowed = taskRoles(task.type);
      const candidates = this.npcs.filter((npc) => allowed.includes(npc.role) && !npc.taskId && npc.status !== "traveling");
      if (!candidates.length) return;
      const npc = candidates.sort((a, b) => Math.hypot(a.x - task.targetX, a.z - task.targetZ) - Math.hypot(b.x - task.targetX, b.z - task.targetZ))[0];
      const start = this.cell(npc.cellX, npc.cellZ) ?? this.nearestRoad(this.cell(Math.round(npc.x), Math.round(npc.z)));
      const targetCell = this.cell(task.targetX, task.targetZ);
      const targetRoad = targetCell ? this.neighbors(targetCell).find((cell) => cell.kind === "road") ?? targetCell : null;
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
      const npc = this.npcs.find((item) => item.id === task.assignedTo);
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
      cell.kind = "road";
      cell.zone = "none";
      cell.service = null;
      cell.name = "Living street";
      cell.level = 0;
      cell.targetLevel = 0;
      cell.capacity = 0;
      cell.jobs = 0;
      cell.residents = 0;
      this.addEvent("A new walkable lane joined the city network", "sky");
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
      cell.name = wasUpgrade ? cell.name : this.rng.pick(BUILDING_NAMES);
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

  ensureWorkforce() {
    const developed = this.grid.flat().filter((cell) => cell.kind === "building" || cell.kind === "service").length;
    const desiredBuilders = clamp(2 + Math.floor(developed / 28), 2, 8);
    const builders = this.npcs.filter((npc) => npc.role === "builder").length;
    if (builders >= desiredBuilders) return;
    const roads = this.roadCells();
    const road = roads[Math.floor(this.rng.next() * roads.length)];
    if (!road) return;
    this.spawnNPC("builder", road.x, road.z, null, this.cell(GRID_MID - 1, GRID_MID - 1)?.id ?? null);
    this.addEvent("AURA added a builder crew to prevent the expansion queue from stalling", "amber");
  }

  repairTaskNetwork() {
    const taskIds = new Set(this.tasks.map((task) => task.id));
    this.npcs.forEach((npc) => {
      if (npc.taskId && !taskIds.has(npc.taskId)) {
        npc.taskId = null;
        npc.path = [];
        npc.status = "idle";
        npc.taskLabel = "Ready for reassignment";
      }
    });

    this.tasks.forEach((task) => {
      if (!task.assignedTo) return;
      const npc = this.npcs.find((candidate) => candidate.id === task.assignedTo);
      const assignmentBroken = !npc || npc.taskId !== task.id;
      const travelStalled = Boolean(npc && npc.path.length && this.cycle - (task.lastAssignedAt ?? task.createdAt) > 180);
      if (!assignmentBroken && !travelStalled) return;
      if (npc) {
        npc.taskId = null;
        npc.path = [];
        npc.status = "idle";
        npc.taskLabel = "Route recalculation requested";
      }
      task.assignedTo = null;
      task.status = "queued";
      task.lastAssignedAt = this.cycle;
    });

    this.grid.flat().filter((cell) => cell.kind === "construction").forEach((cell) => {
      if (this.tasks.some((task) => task.targetX === cell.x && task.targetZ === cell.z)) return;
      const type: TaskType = cell.projectType === "road" ? "roadwork" : cell.projectType === "upgrade" ? "upgrade" : "construct";
      const required = cell.projectType === "service" ? 10 : cell.projectType === "road" ? 4 : cell.projectType === "park" ? 5 : 8;
      const task = this.queueTask(type, `Resume ${cell.name}`, cell.x, cell.z, 8, required);
      if (task) task.progress = clamp(cell.progress, 0, 1) * required;
    });
  }

  spawnServiceStaff(cell: Cell, service: ServiceType) {
    const role = SERVICE_CONFIG[service].staff;
    if (!role) return;
    const road = this.neighbors(cell).find((neighbor) => neighbor.kind === "road") ?? this.cell(GRID_MID, GRID_MID);
    if (!road) return;
    const count = service === "transit" || service === "clinic" || service === "fire" ? 2 : 1;
    for (let i = 0; i < count; i++) this.spawnNPC(role, road.x, road.z, null, cell.id);
  }

  generateRoutineTask() {
    const services = this.grid.flat().filter((cell) => cell.kind === "service" && cell.service !== "civic");
    const parks = this.grid.flat().filter((cell) => cell.kind === "park");
    const buildings = this.grid.flat().filter((cell) => cell.kind === "building");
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
    const buildings = this.grid.flat().filter((cell) => cell.kind === "building" || (cell.kind === "service" && cell.service !== "civic"));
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

  updateResidents() {
    this.npcs.filter((npc) => npc.role === "resident" && !npc.taskId && npc.path.length === 0).forEach((npc) => {
      if (npc.dwell > 0) { npc.dwell--; npc.status = "resting"; return; }
      const hour = this.minute / 60;
      let destination: Cell | null = null;
      let label = "Walking through the neighborhood";
      if (hour < 8 || hour >= 20) {
        destination = this.cellById(npc.homeId);
        label = "Heading home";
      } else if (hour < 16) {
        destination = this.cellById(npc.workplaceId) ?? this.pickWorkplace();
        label = destination ? `Working at ${destination.name}` : "Looking for local work";
      } else {
        const leisure = this.grid.flat().filter((cell) => cell.kind === "park" || cell.service === "farm" || cell.zone === "culture");
        destination = leisure.length ? this.rng.pick(leisure) : this.cellById(npc.homeId);
        label = destination ? `Visiting ${destination.name}` : "Exploring Founder Way";
      }
      const targetRoad = destination ? this.neighbors(destination).find((cell) => cell.kind === "road") : this.rng.pick(this.roadCells());
      const start = this.cell(npc.cellX, npc.cellZ);
      if (start && targetRoad) {
        npc.path = this.findPath(start, targetRoad, targetRoad);
        npc.status = npc.path.length ? "traveling" : "resting";
        npc.taskLabel = label;
        npc.dwell = 3 + Math.floor(this.rng.next() * 5);
      }
    });
  }

  pickWorkplace() {
    const workplaces = this.grid.flat().filter((cell) => (cell.kind === "service" || (cell.kind === "building" && cell.zone !== "habitat")) && cell.jobs > 0);
    return workplaces.length ? this.rng.pick(workplaces) : null;
  }

  updateNPCMovement(dt: number) {
    this.npcs.forEach((npc) => {
      if (!npc.path.length) return;
      const next = npc.path[0];
      const dx = next.x - npc.x;
      const dz = next.z - npc.z;
      const distance = Math.hypot(dx, dz);
      const step = npc.speed * dt;
      if (distance <= step + 0.025) {
        npc.x = next.x;
        npc.z = next.z;
        npc.cellX = next.x;
        npc.cellZ = next.z;
        npc.path.shift();
        if (!npc.path.length) {
          if (npc.taskId) {
            npc.status = "working";
            const task = this.tasks.find((item) => item.id === npc.taskId);
            if (task) task.status = "active";
          } else {
            npc.status = "resting";
          }
        }
      } else {
        npc.x += (dx / distance) * step;
        npc.z += (dz / distance) * step;
      }
    });
  }

  nearestRoad(cell: Cell | null) {
    if (!cell) return null;
    if (cell.kind === "road") return cell;
    let nearest: Cell | null = null;
    let nearestDistance = Infinity;
    this.roadCells().forEach((road) => {
      const distance = Math.abs(road.x - cell.x) + Math.abs(road.z - cell.z);
      if (distance < nearestDistance) {
        nearest = road;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  findPath(start: Cell | null, end: Cell | null, allowedEnd: Cell | null = null) {
    if (!start || !end) return [];
    if (start.id === end.id) return [];
    const queue: Cell[] = [start];
    let queueIndex = 0;
    const previous = new Map<string, Cell | null>([[start.id, null]]);
    while (queueIndex < queue.length) {
      const current = queue[queueIndex++];
      if (current.id === end.id) break;
      this.neighbors(current).forEach((next) => {
        const walkable = next.kind === "road" || next.id === allowedEnd?.id || next.id === end.id;
        if (walkable && !previous.has(next.id)) {
          previous.set(next.id, current);
          queue.push(next);
        }
      });
    }
    if (!previous.has(end.id)) return [];
    const path: PathPoint[] = [];
    let current: Cell | null = end;
    while (current && current.id !== start.id) {
      path.unshift({ x: current.x, z: current.z });
      current = previous.get(current.id) ?? null;
    }
    return path;
  }

  activeProjects() {
    return this.grid.flat().filter((cell) => cell.kind === "construction").map((cell) => ({
      id: cell.id,
      name: cell.name,
      progress: Math.round(cell.progress * 100),
      type: cell.projectType,
      assigned: this.tasks.find((task) => task.targetX === cell.x && task.targetZ === cell.z)?.assignedTo ?? null,
    }));
  }

  serialize() {
    return JSON.stringify({
      version: 2, gridSize: GRID_SIZE, seed: this.seed, cycle: this.cycle, day: this.day, minute: this.minute,
      population: this.population, directive: this.directive, speed: this.speed,
      grid: this.grid, npcs: this.npcs, events: this.events,
      eventId: this.eventId, taskId: this.taskId, npcId: this.npcId,
    });
  }

  restore(raw: string) {
    const data = JSON.parse(raw);
    if (![1, 2].includes(data.version) || !Array.isArray(data.grid) || !Array.isArray(data.npcs)) throw new Error("Unsupported city save");
    this.seed = data.seed;
    this.rng = new RNG(data.seed + data.cycle);
    const savedGrid = data.grid as Cell[][];
    const savedSize = savedGrid.length;
    const migrationOffset = savedSize === GRID_SIZE ? 0 : Math.floor((GRID_SIZE - savedSize) / 2);
    const shiftId = (id: string | null) => {
      if (!id || migrationOffset === 0) return id;
      const [x, z] = id.split(":").map(Number);
      return cellId(x + migrationOffset, z + migrationOffset);
    };

    if (migrationOffset === 0) {
      this.grid = savedGrid;
    } else {
      this.grid = [];
      this.generateTerrain();
      savedGrid.forEach((column) => column.forEach((savedCell) => {
        if (!savedCell || savedCell.kind === "empty") return;
        const x = savedCell.x + migrationOffset;
        const z = savedCell.z + migrationOffset;
        const target = this.cell(x, z);
        if (!target) return;
        Object.assign(target, { ...savedCell, id: cellId(x, z), x, z, terrain: "land" as Terrain });
      }));
    }
    this.npcs = data.npcs.map((npc: NPC) => ({
      ...npc,
      x: npc.x + migrationOffset,
      z: npc.z + migrationOffset,
      cellX: npc.cellX + migrationOffset,
      cellZ: npc.cellZ + migrationOffset,
      homeId: shiftId(npc.homeId),
      workplaceId: shiftId(npc.workplaceId),
      taskId: null,
      path: [],
      status: "idle",
      taskLabel: "Rejoining the restored city",
    }));
    this.events = data.events ?? [];
    this.cycle = data.cycle;
    this.day = data.day;
    this.minute = data.minute;
    this.population = data.population;
    this.directive = data.directive;
    this.speed = data.speed ?? 1;
    this.paused = false;
    this.tasks = [];
    this.eventId = data.eventId ?? Math.max(0, ...this.events.map((event: CityEvent) => event.id));
    this.taskId = data.taskId ?? 0;
    this.npcId = data.npcId ?? this.npcs.length;
    this.grid.flat().filter((cell) => cell.kind === "construction").forEach((cell) => {
      const type: TaskType = cell.projectType === "road" ? "roadwork" : cell.projectType === "upgrade" ? "upgrade" : "construct";
      this.queueTask(type, `Resume ${cell.name}`, cell.x, cell.z, 8, cell.projectType === "service" ? 10 : 7);
    });
    this.incident = { type: "none", cellId: null, label: "No active incident" };
    this.worldVersion++;
    this.terrainVersion++;
    if (migrationOffset) this.addEvent("Saved settlement migrated into Aurelia's expanded regional map", "sky");
    this.addEvent("Saved city restored; NPC task network rebuilt", "mint");
  }
}
