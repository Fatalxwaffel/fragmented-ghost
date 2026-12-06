"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  CELL_SIZE,
  CityEngine,
  GRID_MID,
  GRID_SIZE,
  ROLE_CONFIG,
  SERVICE_CONFIG,
  type Cell,
  type NPC,
} from "./engine";

export type SceneSelection =
  | { kind: "cell"; id: string }
  | { kind: "npc"; id: string }
  | null;

export type GraphicsQuality = "low" | "medium" | "high";

const GRAPHICS_PROFILES: Record<GraphicsQuality, {
  resolutionScale: number;
  maxPixelRatio: number;
  targetFps: number;
  shadows: boolean;
  shadowSize: number;
  farPlane: number;
  showBadges: boolean;
  showHalos: boolean;
  showParticles: boolean;
  detailTier: 0 | 1 | 2;
  uiPulseMs: number;
}> = {
  low: { resolutionScale: 0.68, maxPixelRatio: 1, targetFps: 30, shadows: false, shadowSize: 512, farPlane: 300, showBadges: false, showHalos: false, showParticles: false, detailTier: 0, uiPulseMs: 500 },
  medium: { resolutionScale: 0.88, maxPixelRatio: 1.2, targetFps: 45, shadows: false, shadowSize: 512, farPlane: 500, showBadges: true, showHalos: true, showParticles: false, detailTier: 1, uiPulseMs: 360 },
  high: { resolutionScale: 1, maxPixelRatio: 1.75, targetFps: 60, shadows: true, shadowSize: 1024, farPlane: 900, showBadges: true, showHalos: true, showParticles: true, detailTier: 2, uiPulseMs: 280 },
};

const LOW_DETAIL_OBJECTS = new Set([
  "window-lit", "facade-detail", "road-reflector", "road-detail", "street-lamp",
  "service-sign", "service-bollard", "safety-beacon", "role-gear",
]);
const ANIMATED_WORLD_NAMES = new Set(["crane-boom", "crane-hook", "roller-drum", "road-roller", "construction-tarp", "dust-puff", "window-lit", "street-lamp", "service-sign", "safety-beacon", "alert-ring"]);
const EMISSIVE_WORLD_NAMES = new Set(["window-lit", "street-lamp", "service-sign", "safety-beacon"]);

type NPCRig = {
  leftLeg: THREE.Object3D | undefined;
  rightLeg: THREE.Object3D | undefined;
  leftArm: THREE.Object3D | undefined;
  rightArm: THREE.Object3D | undefined;
  torso: THREE.Object3D | undefined;
  contact: THREE.Object3D | undefined;
  marker: THREE.Object3D | undefined;
  badge: THREE.Object3D | undefined;
  halo: THREE.Mesh | undefined;
  ring: THREE.Object3D | undefined;
  sparks: THREE.Object3D[];
};

export type CitySceneHandle = {
  resetCamera: () => void;
  topView: () => void;
  freeCamera: () => void;
  focusCell: (cellId: string) => void;
  followNPC: (npcId: string) => void;
};

type Props = {
  engineRef: React.MutableRefObject<CityEngine>;
  selection: SceneSelection;
  onSelect: (selection: SceneSelection) => void;
  onPulse: () => void;
  graphicsQuality: GraphicsQuality;
};

type SceneAPI = CitySceneHandle;

const palette = {
  cream: 0xf5efd9,
  coral: 0xd87963,
  coralDark: 0xa95349,
  teal: 0x3f9693,
  tealDark: 0x276b69,
  blue: 0x4f8fae,
  green: 0x5d9e62,
  greenDark: 0x326c47,
  gold: 0xdfaa43,
  road: 0x425a56,
  lane: 0xe8d38d,
  glass: 0x8ed0cf,
};

const BUILDING_SIZE_SCALE = 5 / 3;
const BUILDING_FOOTPRINT_SCALE = 1.06;
const NPC_WORLD_SCALE = 0.3;
const CELL_GROUND_Y = 0.45;

type SurfaceKind = "stucco" | "brick" | "concrete" | "asphalt" | "gravel" | "metal" | "wood" | "meadow" | "terracotta" | "photovoltaic";

const surfaceTextureCache = new Map<SurfaceKind, THREE.CanvasTexture>();

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function surfaceTexture(kind: SurfaceKind) {
  const cached = surfaceTextureCache.get(kind);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const random = seededRandom(kind.split("").reduce((sum, char) => sum + char.charCodeAt(0) * 97, 41));
  const bases: Record<SurfaceKind, string> = {
    stucco: "#eee9de",
    brick: "#d7b5a2",
    concrete: "#d7d6cf",
    asphalt: "#7d8581",
    gravel: "#b6ae99",
    metal: "#b9c3c0",
    wood: "#d3ae79",
    meadow: "#eeeee4",
    terracotta: "#efdbcd",
    photovoltaic: "#abcad3",
  };
  ctx.fillStyle = bases[kind];
  ctx.fillRect(0, 0, 256, 256);

  if (kind === "meadow") {
    for (let patch = 0; patch < 90; patch++) {
      const x = random() * 256;
      const y = random() * 256;
      const radius = 4 + random() * 27;
      const tint = random() > 0.47 ? "105,119,77" : "255,254,237";
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        const px = x + dx;
        const py = y + dy;
        if (px + radius < 0 || px - radius > 256 || py + radius < 0 || py - radius > 256) continue;
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
        gradient.addColorStop(0, `rgba(${tint},.24)`);
        gradient.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
    }
    for (let blade = 0; blade < 1550; blade++) {
      const x = random() * 253;
      const y = random() * 253;
      ctx.fillStyle = blade % 3 ? "rgba(74,95,54,.22)" : "rgba(255,250,214,.53)";
      ctx.fillRect(x, y, 0.8 + random(), 0.9 + random() * 2);
    }
  } else if (kind === "terracotta") {
    ctx.fillStyle = "#ae998a";
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? 32 : 0;
      for (let column = 0; column < 4; column++) {
        const light = 222 + Math.floor(random() * 29);
        const x = column * 64 + offset;
        const y = row * 32;
        ctx.fillStyle = `rgb(${light},${light - 12},${light - 21})`;
        ctx.fillRect(x + 1, y + 1, 62, 30);
        if (x + 64 > 256) ctx.fillRect(x - 255, y + 1, 62, 30);
        ctx.fillStyle = "rgba(255,255,240,.35)";
        ctx.fillRect(x + 1, y + 1, 62, 2);
        if (x + 64 > 256) ctx.fillRect(x - 255, y + 1, 62, 2);
      }
    }
  } else if (kind === "photovoltaic") {
    ctx.fillStyle = "#516c78";
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) for (let column = 0; column < 4; column++) {
      const x = 8 + column * 60;
      const y = 8 + row * 40;
      const glass = ctx.createLinearGradient(x, y, x + 60, y + 40);
      glass.addColorStop(0, "#e0f6ff");
      glass.addColorStop(0.4 + random() * 0.35, "#91b1cf");
      glass.addColorStop(1, "#7691ad");
      ctx.fillStyle = glass;
      ctx.fillRect(x + 1, y + 1, 57, 37);
      ctx.fillStyle = "#cee0e995";
      for (let trace = 8; trace < 56; trace += 8) ctx.fillRect(x + trace, y + 2, 1, 35);
    }
  } else if (kind === "brick") {
    ctx.strokeStyle = "rgba(255,248,229,.62)";
    ctx.lineWidth = 3;
    for (let y = 0; y <= 256; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 28) % 2 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 28);
        ctx.stroke();
      }
    }
  } else if (kind === "metal") {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 ? "rgba(255,255,255,.08)" : "rgba(30,65,66,.09)";
      ctx.fillRect(x, 0, 2, 256);
    }
    for (let y = 12; y < 256; y += 32) {
      ctx.fillStyle = "rgba(39,71,70,.18)";
      ctx.fillRect(0, y, 256, 1);
    }
  } else if (kind === "wood") {
    for (let y = 0; y < 256; y += 22) {
      ctx.fillStyle = y % 44 ? "rgba(80,48,20,.09)" : "rgba(255,250,215,.13)";
      ctx.fillRect(0, y, 256, 2);
    }
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = `rgba(88,54,25,${0.04 + random() * 0.08})`;
      ctx.beginPath();
      const y = random() * 256;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(70, y + random() * 10, 175, y - random() * 8, 256, y + random() * 5);
      ctx.stroke();
    }
  } else {
    const specks = kind === "asphalt" || kind === "gravel" ? 1500 : 720;
    for (let i = 0; i < specks; i++) {
      const light = random() > 0.48;
      const alpha = kind === "stucco" ? 0.045 : 0.07 + random() * 0.12;
      ctx.fillStyle = light ? `rgba(255,255,245,${alpha})` : `rgba(35,50,46,${alpha})`;
      const size = kind === "gravel" ? 1 + random() * 3.6 : 0.5 + random() * 2;
      ctx.fillRect(random() * 256, random() * 256, size, size);
    }
    if (kind === "asphalt") {
      ctx.strokeStyle = "rgba(35,46,45,.32)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        let x = random() * 256;
        let y = random() * 256;
        ctx.moveTo(x, y);
        for (let p = 0; p < 5; p++) {
          x += (random() - 0.5) * 35;
          y += 12 + random() * 20;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    if (kind === "concrete") {
      ctx.strokeStyle = "rgba(77,85,78,.12)";
      ctx.lineWidth = 1;
      for (let i = 32; i < 256; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  if (kind === "meadow") texture.repeat.set(21, 21);
  else if (kind === "photovoltaic" || kind === "terracotta") texture.repeat.set(1, 1);
  else texture.repeat.set(kind === "asphalt" || kind === "gravel" ? 4 : 2, kind === "stucco" ? 3 : 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  surfaceTextureCache.set(kind, texture);
  return texture;
}

function surfaceMaterial(
  kind: SurfaceKind,
  color: THREE.ColorRepresentation,
  options: Partial<THREE.MeshStandardMaterialParameters> = {},
) {
  const texture = surfaceTexture(kind);
  return new THREE.MeshStandardMaterial({
    color,
    map: texture,
    bumpMap: texture,
    bumpScale: kind === "asphalt" || kind === "gravel" ? 0.045 : 0.018,
    roughness: kind === "metal" ? 0.5 : 0.82,
    metalness: kind === "metal" ? 0.42 : 0.04,
    ...options,
  });
}

function worldPosition(x: number, z: number, y = 0) {
  return new THREE.Vector3((x - GRID_MID) * CELL_SIZE, y, (z - GRID_MID) * CELL_SIZE);
}

function setSelectable(object: THREE.Object3D, type: "cell" | "npc", id: string) {
  object.userData.selectionType = type;
  object.userData.selectionId = id;
}

function standardMaterial(color: THREE.ColorRepresentation, options: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...options });
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material | THREE.Material[],
  castShadow = true,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCylinder(
  group: THREE.Group,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
  position: [number, number, number],
  material: THREE.Material,
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addBeamBetween(
  group: THREE.Group,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  material: THREE.Material,
) {
  const direction = to.clone().sub(from);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 6), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function addTree(group: THREE.Group, x: number, z: number, scale = 1) {
  const trunk = standardMaterial(0x6c6041);
  const leaves = standardMaterial(scale > 1 ? 0x4c8d58 : 0x66a865);
  addCylinder(group, 0.08 * scale, 0.11 * scale, 0.72 * scale, 6, [x, 0.68 * scale, z], trunk);
  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * scale, 1), leaves);
  canopy.position.set(x, 1.25 * scale, z);
  canopy.castShadow = true;
  group.add(canopy);
}

function addWindowBands(group: THREE.Group, height: number, width: number, depth: number, color: number, levels: number) {
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });
  const frameMaterial = standardMaterial(0x314d4b, { roughness: 0.48, metalness: 0.26 });
  for (let floor = 0; floor < levels; floor++) {
    const y = 0.72 + (floor + 0.55) * (height / Math.max(1, levels));
    const front = addBox(group, [width * 0.68, 0.28, 0.038], [0, y, depth / 2 + 0.025], glassMaterial, false);
    const rear = addBox(group, [width * 0.68, 0.28, 0.038], [0, y, -depth / 2 - 0.025], glassMaterial, false);
    const right = addBox(group, [0.038, 0.28, depth * 0.58], [width / 2 + 0.025, y, 0], glassMaterial, false);
    const left = addBox(group, [0.038, 0.28, depth * 0.58], [-width / 2 - 0.025, y, 0], glassMaterial, false);
    [front, rear, right, left].forEach((window) => { window.name = "window-lit"; });
    for (const x of [-0.23, 0, 0.23]) {
      addBox(group, [0.025, 0.31, 0.045], [x * width, y, depth / 2 + 0.05], frameMaterial, false).name = "facade-detail";
      addBox(group, [0.025, 0.31, 0.045], [x * width, y, -depth / 2 - 0.05], frameMaterial, false).name = "facade-detail";
    }
    addBox(group, [width * 0.71, 0.035, 0.05], [0, y - 0.17, depth / 2 + 0.05], frameMaterial, false).name = "facade-detail";
    addBox(group, [width * 0.71, 0.035, 0.05], [0, y - 0.17, -depth / 2 - 0.05], frameMaterial, false).name = "facade-detail";
  }
}

function createRoad(cell: Cell, engine: CityEngine) {
  const group = new THREE.Group();
  const roadMaterial = surfaceMaterial("asphalt", palette.road, { roughness: 0.96, metalness: 0 });
  const laneMaterial = new THREE.MeshStandardMaterial({ color: palette.lane, emissive: 0x685b2a, emissiveIntensity: 0.12, roughness: 0.72 });
  const concrete = surfaceMaterial("concrete", 0xbcc4b2, { roughness: 0.96, metalness: 0 });
  const roadish = (x: number, z: number) => {
    const neighbor = engine.cell(x, z);
    return Boolean(neighbor && (neighbor.kind === "road" || (neighbor.kind === "construction" && neighbor.projectType === "road")));
  };
  const links = {
    east: roadish(cell.x + 1, cell.z),
    west: roadish(cell.x - 1, cell.z),
    north: roadish(cell.x, cell.z + 1),
    south: roadish(cell.x, cell.z - 1),
  };
  const linkCount = Object.values(links).filter(Boolean).length;
  addBox(group, [CELL_SIZE * 0.96, 0.13, CELL_SIZE * 0.96], [0, 0.45, 0], roadMaterial, false);

  const horizontal = links.east || links.west;
  const vertical = links.north || links.south;
  const addDash = (x: number, z: number, alongX: boolean) => {
    const dash = addBox(group, alongX ? [0.34, 0.018, 0.055] : [0.055, 0.018, 0.34], [x, 0.526, z], laneMaterial, false);
    dash.name = "road-reflector";
  };
  if (horizontal) for (const x of [-1.15, -0.55, 0.05, 0.65, 1.25]) addDash(x, 0, true);
  if (vertical) for (const z of [-1.15, -0.55, 0.05, 0.65, 1.25]) addDash(0, z, false);

  const addEdge = (side: "north" | "south" | "east" | "west") => {
    const alongX = side === "north" || side === "south";
    const sign = side === "north" || side === "east" ? 1 : -1;
    const x = alongX ? 0 : sign * CELL_SIZE * 0.43;
    const z = alongX ? sign * CELL_SIZE * 0.43 : 0;
    addBox(group, alongX ? [CELL_SIZE * 0.95, 0.09, 0.1] : [0.1, 0.09, CELL_SIZE * 0.95], [x, 0.54, z], concrete, false);
    addBox(group, alongX ? [CELL_SIZE * 0.94, 0.035, 0.27] : [0.27, 0.035, CELL_SIZE * 0.94], [alongX ? 0 : sign * CELL_SIZE * 0.38, 0.57, alongX ? sign * CELL_SIZE * 0.38 : 0], concrete, false);
    if ((cell.x * 5 + cell.z * 7 + sign) % 4 === 0) {
      const drain = standardMaterial(0x38423f, { metalness: 0.64, roughness: 0.48 });
      addBox(group, alongX ? [0.32, 0.025, 0.13] : [0.13, 0.025, 0.32], [alongX ? 0.86 : sign * 1.24, 0.595, alongX ? sign * 1.22 : 0.86], drain, false).name = "road-detail";
    }
  };
  if (!links.north) addEdge("north");
  if (!links.south) addEdge("south");
  if (!links.east) addEdge("east");
  if (!links.west) addEdge("west");

  if ((cell.x * 11 + cell.z * 17) % 5 === 0) {
    const patch = addCylinder(group, 0.33, 0.37, 0.018, 18, [0.58, 0.53, -0.48], surfaceMaterial("asphalt", 0x2f3937, { roughness: 1 }));
    patch.scale.z = 0.72;
    patch.name = "road-detail";
  }
  if ((cell.x + cell.z) % 7 === 0) {
    const rim = standardMaterial(0x3c4946, { metalness: 0.58, roughness: 0.5 });
    addCylinder(group, 0.26, 0.26, 0.025, 24, [-0.53, 0.535, 0.48], rim).name = "road-detail";
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 24), rim);
    groove.rotation.x = Math.PI / 2;
    groove.position.set(-0.53, 0.552, 0.48);
    groove.name = "road-detail";
    group.add(groove);
  }

  if (linkCount >= 3 || engine.neighbors(cell).some((neighbor) => neighbor.kind === "service")) {
    for (let index = -2; index <= 2; index++) {
      addBox(group, [0.16, 0.02, 0.56], [index * 0.34, 0.54, 1.08], standardMaterial(0xe7e5cc, { roughness: 0.78 }), false).name = "road-detail";
    }
  }

  if ((cell.x * 3 + cell.z * 5) % 6 === 0 && linkCount < 4) {
    const poleMaterial = standardMaterial(0x344b49, { metalness: 0.62, roughness: 0.4 });
    const lampX = !links.east ? 1.25 : !links.west ? -1.25 : 1.14;
    const lampZ = !links.north ? 1.25 : !links.south ? -1.25 : -1.14;
    addCylinder(group, 0.035, 0.055, 1.75, 8, [lampX, 1.42, lampZ], poleMaterial).name = "road-detail";
    const arm = addBeamBetween(group, new THREE.Vector3(lampX, 2.28, lampZ), new THREE.Vector3(lampX - 0.3, 2.28, lampZ), 0.025, poleMaterial);
    arm.castShadow = false;
    arm.name = "road-detail";
    const bulbMaterial = new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffd36c, emissiveIntensity: 0.45, roughness: 0.28 });
    const bulb = addCylinder(group, 0.09, 0.12, 0.12, 10, [lampX - 0.31, 2.18, lampZ], bulbMaterial);
    bulb.name = "street-lamp";
  }
  return group;
}

function createPark(cell: Cell) {
  const group = new THREE.Group();
  const soil = standardMaterial(0x6c9f62, { roughness: 1 });
  addCylinder(group, CELL_SIZE * 0.43, CELL_SIZE * 0.47, 0.14, 24, [0, 0.5, 0], soil);
  const path = standardMaterial(0xe2d4a6, { roughness: 1 });
  addBox(group, [CELL_SIZE * 0.68, 0.03, 0.24], [0, 0.59, 0], path, false);
  addTree(group, -0.72, -0.48, 0.8);
  addTree(group, 0.62, 0.42, 0.72);
  if (cell.variant % 2) addTree(group, 0.56, -0.58, 0.62);
  const bench = standardMaterial(0xb3774b);
  addBox(group, [0.65, 0.12, 0.18], [-0.15, 0.68, 0.48], bench, false);
  return group;
}

function buildingColors(zone: Cell["zone"]) {
  if (zone === "market") return { base: 0x3d8d89, side: 0x286d6b, roof: 0xddebd6, windows: 0xc7f5e9 };
  if (zone === "research") return { base: 0x5a8fac, side: 0x3b6b89, roof: 0xe3ece7, windows: 0xc7ecff };
  if (zone === "culture") return { base: 0xd5a143, side: 0xa8732d, roof: 0xf4e9bf, windows: 0xffe7a3 };
  return { base: palette.coral, side: palette.coralDark, roof: palette.cream, windows: 0xffdfa2 };
}

function addBalcony(group: THREE.Group, y: number, width: number, depth: number, material: THREE.Material) {
  const rail = standardMaterial(0x314d4b, { metalness: 0.5, roughness: 0.42 });
  addBox(group, [width * 0.58, 0.09, 0.42], [0, y, depth / 2 + 0.19], material);
  addBox(group, [width * 0.58, 0.035, 0.035], [0, y + 0.36, depth / 2 + 0.38], rail, false);
  for (const x of [-0.26, -0.13, 0, 0.13, 0.26]) {
    addBox(group, [0.022, 0.34, 0.022], [x * width, y + 0.19, depth / 2 + 0.38], rail, false);
  }
  for (const side of [-1, 1]) addBox(group, [0.022, 0.34, 0.36], [side * width * 0.29, y + 0.19, depth / 2 + 0.2], rail, false);
}

function addBuildingEntrance(group: THREE.Group, width: number, depth: number, accent: THREE.Material, variant: number) {
  const door = new THREE.MeshPhysicalMaterial({ color: 0x6db2b0, roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.86 });
  const frame = standardMaterial(0x2f4d4a, { metalness: 0.48, roughness: 0.42 });
  addBox(group, [0.58, 0.82, 0.055], [0, 0.92, depth / 2 + 0.04], door, false).name = "window-lit";
  addBox(group, [0.72, 0.06, 0.08], [0, 1.36, depth / 2 + 0.07], frame, false);
  for (const x of [-0.34, 0.34]) addBox(group, [0.055, 0.9, 0.08], [x, 0.92, depth / 2 + 0.07], frame, false);
  const canopy = addBox(group, [1.2, 0.09, 0.62], [0, 1.58, depth / 2 + 0.26], accent);
  canopy.rotation.x = variant % 2 ? -0.07 : 0.03;
  for (const x of [-0.47, 0.47]) addCylinder(group, 0.025, 0.035, 0.66, 7, [x, 1.02, depth / 2 + 0.48], frame);
  const stepMaterial = surfaceMaterial("concrete", 0xcac7b5, { roughness: 0.96 });
  addBox(group, [1.12, 0.08, 0.38], [0, 0.52, depth / 2 + 0.24], stepMaterial, false);
  addBox(group, [0.82, 0.07, 0.28], [0, 0.59, depth / 2 + 0.16], stepMaterial, false);
  if (width > 2.1) {
    const planter = surfaceMaterial("concrete", 0xd9d1b5, { roughness: 0.95 });
    for (const side of [-1, 1]) {
      addBox(group, [0.32, 0.26, 0.36], [side * 0.78, 0.62, depth / 2 + 0.25], planter, false);
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), standardMaterial(0x5c9960));
      shrub.position.set(side * 0.78, 0.88, depth / 2 + 0.25);
      shrub.castShadow = true;
      group.add(shrub);
    }
  }
}

function addRoofDetails(group: THREE.Group, top: number, width: number, depth: number, variant: number) {
  const parapet = surfaceMaterial("concrete", 0xe4ddc8, { roughness: 0.9 });
  addBox(group, [width * 0.9, 0.12, 0.1], [0, top + 0.18, depth * 0.4], parapet);
  addBox(group, [width * 0.9, 0.12, 0.1], [0, top + 0.18, -depth * 0.4], parapet);
  addBox(group, [0.1, 0.12, depth * 0.72], [width * 0.45, top + 0.18, 0], parapet);
  addBox(group, [0.1, 0.12, depth * 0.72], [-width * 0.45, top + 0.18, 0], parapet);
  const utility = surfaceMaterial("metal", 0x7e9994, { metalness: 0.5, roughness: 0.52 });
  addBox(group, [0.46, 0.32, 0.36], [-width * 0.18, top + 0.31, -depth * 0.08], utility);
  for (let x = -0.12; x <= 0.12; x += 0.08) addBox(group, [0.025, 0.22, 0.37], [-width * 0.18 + x, top + 0.31, -depth * 0.27], utility, false);
  if (variant % 3 !== 1) {
    const panelMaterial = standardMaterial(0x255d6e, { metalness: 0.46, roughness: 0.25 });
    const panel = addBox(group, [0.82, 0.045, 0.58], [width * 0.17, top + 0.34, -depth * 0.08], panelMaterial);
    panel.rotation.x = -0.22;
    for (const x of [-0.2, 0, 0.2]) addBox(group, [0.015, 0.06, 0.58], [width * 0.17 + x, top + 0.35, -depth * 0.08], standardMaterial(0x9bb1ad), false).rotation.x = -0.22;
  }
  if (variant % 2 === 0) {
    const planter = surfaceMaterial("wood", 0xa9794c, { roughness: 0.9 });
    addBox(group, [0.72, 0.18, 0.28], [width * 0.16, top + 0.24, depth * 0.19], planter, false);
    for (const x of [-0.22, 0, 0.22]) {
      const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), standardMaterial(0x5d9f63));
      plant.position.set(width * 0.16 + x, top + 0.46, depth * 0.19);
      plant.castShadow = true;
      group.add(plant);
    }
  }
}

function createStandardBuilding(cell: Cell) {
  const group = new THREE.Group();
  const colors = buildingColors(cell.zone);
  const level = Math.max(1, Math.round(cell.level));
  const height = (1.45 + level * 1.25) * BUILDING_SIZE_SCALE;
  const width = CELL_SIZE * (cell.variant % 3 === 0 ? 0.68 : 0.74) * BUILDING_FOOTPRINT_SCALE;
  const depth = CELL_SIZE * (cell.variant % 3 === 1 ? 0.58 : 0.68) * BUILDING_FOOTPRINT_SCALE;
  const visualFloors = Math.max(level + 1, Math.round((level + 1) * BUILDING_SIZE_SCALE));
  const facadeKind: SurfaceKind = cell.zone === "culture" ? "brick" : cell.zone === "research" ? "concrete" : "stucco";
  const baseMaterial = surfaceMaterial(facadeKind, colors.base, { roughness: cell.zone === "research" ? 0.76 : 0.68 });
  const sideMaterial = surfaceMaterial(cell.zone === "market" ? "metal" : facadeKind, colors.side, { roughness: 0.72 });
  const tileRoof = cell.zone === "habitat" || cell.zone === "culture";
  const roofMaterial = tileRoof
    ? surfaceMaterial("terracotta", cell.zone === "culture" ? 0xb68151 : 0xc98565)
    : surfaceMaterial("concrete", colors.roof, { roughness: 0.86 });
  const plinthMaterial = surfaceMaterial("concrete", 0xb9bba9, { roughness: 0.95 });
  addBox(group, [width + 0.24, 0.2, depth + 0.24], [0, 0.55, 0], plinthMaterial);
  addBox(group, [width, height, depth], [0, 0.48 + height / 2, 0], baseMaterial);
  addBox(group, [width * 0.96, 0.58, depth + 0.06], [0, 0.78, 0], sideMaterial);
  if (level >= 2) {
    const wingHeight = Math.max(1.15, height * 0.54);
    addBox(group, [width * 0.44, wingHeight, depth * 0.72], [width * 0.46, 0.48 + wingHeight / 2, depth * 0.06], sideMaterial);
  }
  if (cell.variant % 2 === 0) {
    const crown = addCylinder(group, width * 0.28, width * 0.33, 0.48, 18, [0, 0.48 + height + 0.23, 0], roofMaterial);
    crown.scale.z = depth / width;
  } else {
    addBox(group, [width * 0.74, 0.22, depth * 0.74], [0, 0.48 + height + 0.11, 0], roofMaterial);
  }
  addWindowBands(group, height, width, depth, colors.windows, visualFloors);
  const trimMaterial = standardMaterial(cell.zone === "research" ? 0xe8f0ea : colors.roof, { roughness: 0.72 });
  for (const side of [-1, 1]) {
    addBox(group, [0.1, height * 0.92, 0.08], [side * width * 0.43, 0.52 + height / 2, depth / 2 + 0.05], trimMaterial, false);
  }
  for (let floor = 1; floor < visualFloors; floor++) {
    const y = 0.64 + floor * (height / visualFloors);
    addBox(group, [width * 0.93, 0.06, depth + 0.04], [0, y, 0], trimMaterial, false);
  }
  if (cell.zone === "habitat" || (cell.zone === "culture" && cell.variant % 2 === 0)) {
    const balcony = surfaceMaterial("wood", 0xba8957, { roughness: 0.86 });
    for (let floor = 1; floor <= Math.min(visualFloors - 1, 5); floor++) {
      addBalcony(group, 0.8 + floor * (height / visualFloors), width, depth, balcony);
    }
  }
  addBuildingEntrance(group, width, depth, sideMaterial, cell.variant);
  addRoofDetails(group, 0.48 + height, width, depth, cell.variant);
  addTree(group, -width * 0.22, 0, 0.42);
  addTree(group, width * 0.19, depth * 0.06, 0.34);
  if (cell.health < 75) {
    const alert = new THREE.Mesh(new THREE.TorusGeometry(CELL_SIZE * 0.42, 0.055, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff5e42, transparent: true, opacity: 0.82 }));
    alert.rotation.x = Math.PI / 2;
    alert.position.y = 0.64;
    alert.name = "alert-ring";
    group.add(alert);
  }
  return group;
}

function addSign(group: THREE.Group, color: THREE.ColorRepresentation, y = 1.35) {
  const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 });
  addBox(group, [0.72, 0.34, 0.07], [0, y, CELL_SIZE * 0.34], material, false);
}

function createServiceBuilding(cell: Cell) {
  const group = new THREE.Group();
  const service = cell.service ?? "civic";
  const cream = surfaceMaterial("stucco", palette.cream, { roughness: 0.78 });
  const serviceColor = SERVICE_CONFIG[service].color;
  const accent = surfaceMaterial(service === "depot" || service === "fire" || service === "transit" ? "metal" : "stucco", serviceColor, { roughness: 0.62, metalness: 0.08 });
  const dark = surfaceMaterial("metal", 0x315f5a, { roughness: 0.62, metalness: 0.38 });
  const plaza = surfaceMaterial("concrete", 0xc9c9b4, { roughness: 0.96, metalness: 0 });
  addBox(group, [CELL_SIZE * 0.94, 0.13, CELL_SIZE * 0.94], [0, 0.49, 0], plaza, false);
  addBox(group, [0.82, 0.035, 1.45], [0, 0.57, 0.78], surfaceMaterial("concrete", 0xe3d5ad, { roughness: 0.95 }), false);

  if (service === "civic") {
    addCylinder(group, 0.98, 1.18, 2.5, 8, [0, 1.72, 0], cream);
    addCylinder(group, 0.55, 0.74, 1.65, 8, [0, 3.77, 0], accent);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.63, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), standardMaterial(0xe7c766));
    dome.position.y = 4.6;
    dome.castShadow = true;
    group.add(dome);
    addWindowBands(group, 2.4, 1.8, 1.8, 0xffe29b, 3);
    for (const x of [-0.72, -0.36, 0.36, 0.72]) addCylinder(group, 0.055, 0.07, 1.28, 8, [x, 1.18, 1.02], accent);
    addBox(group, [1.75, 0.12, 0.68], [0, 0.62, 1.1], surfaceMaterial("concrete", 0xe4ddc5), false);
    addBox(group, [1.34, 0.68, 0.055], [0, 1.08, 1.08], new THREE.MeshPhysicalMaterial({ color: 0x83bfba, transparent: true, opacity: 0.76, roughness: 0.2 }), false).name = "window-lit";
    addTree(group, -1.05, 0.85, 0.65);
    addTree(group, 1.02, -0.72, 0.62);
  }

  if (service === "solar") {
    addBox(group, [2.15, 0.8, 1.4], [0, 0.88, 0], cream);
    const collector = surfaceMaterial("photovoltaic", 0x537e9a, { metalness: 0.38, roughness: 0.25, bumpMap: null });
    for (let i = -1; i <= 1; i++) {
      const panel = addBox(group, [0.8, 0.07, 1.25], [i * 0.87, 1.75, 0], [dark, dark, collector, dark, dark, dark]);
      panel.rotation.x = -0.3;
      panel.rotation.z = 0.06;
    }
    for (const x of [-0.62, 0.62]) addBox(group, [0.42, 0.52, 0.3], [x, 0.88, 0.82], dark);
    addBeamBetween(group, new THREE.Vector3(-0.62, 0.95, 0.96), new THREE.Vector3(0.62, 0.95, 0.96), 0.025, standardMaterial(0x4d8c83, { metalness: 0.4 }));
    addSign(group, serviceColor, 1.08);
  }

  if (service === "water") {
    for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) addCylinder(group, 0.07, 0.09, 1.55, 6, [x, 1.16, z], dark);
    const tank = addCylinder(group, 1.05, 1.05, 1.25, 24, [0, 2.12, 0], accent);
    tank.rotation.y = 0.2;
    addCylinder(group, 0.48, 0.78, 0.38, 18, [0, 2.93, 0], cream);
    for (const y of [1.72, 2.12, 2.52]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 6, 32), dark);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      group.add(band);
    }
    for (let y = 0.75; y < 2.65; y += 0.28) addBox(group, [0.32, 0.025, 0.05], [1.06, y, 0], dark, false);
    addBeamBetween(group, new THREE.Vector3(1.06, 0.68, 0), new THREE.Vector3(1.06, 2.68, 0), 0.022, dark);
    const pipe = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 8, 24, Math.PI * 1.35), dark);
    pipe.position.y = 0.7;
    pipe.rotation.x = Math.PI / 2;
    group.add(pipe);
  }

  if (service === "farm") {
    for (const x of [-0.78, 0.78]) {
      const greenhouse = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 1.75, 12, 1, false, 0, Math.PI),
        new THREE.MeshPhysicalMaterial({ color: 0xa7ddd1, transparent: true, opacity: 0.52, roughness: 0.25, metalness: 0.04, side: THREE.DoubleSide }),
      );
      greenhouse.rotation.z = Math.PI / 2;
      greenhouse.rotation.y = Math.PI / 2;
      greenhouse.position.set(x, 0.92, 0);
      greenhouse.castShadow = true;
      group.add(greenhouse);
      for (let rib = -2; rib <= 2; rib++) addCylinder(group, 0.018, 0.018, 1.25, 6, [x + rib * 0.19, 1.02, 0], standardMaterial(0xc7dfd6, { metalness: 0.42, roughness: 0.4 }));
    }
    for (let row = -2; row <= 2; row++) addBox(group, [2.65, 0.09, 0.16], [0, 0.58, row * 0.35], standardMaterial(row % 2 ? 0x6d9a52 : 0x98bd69), false);
    addCylinder(group, 0.28, 0.32, 0.68, 18, [0, 0.92, -1.1], surfaceMaterial("metal", 0x6faaa5, { metalness: 0.3 }));
    for (const z of [-0.72, 0, 0.72]) addBeamBetween(group, new THREE.Vector3(-1.25, 0.67, z), new THREE.Vector3(1.25, 0.67, z), 0.018, standardMaterial(0x5e7e60));
  }

  if (service === "depot") {
    addBox(group, [2.45, 1.35, 2.05], [0, 1.15, 0], accent);
    addBox(group, [2.72, 0.24, 2.28], [0, 1.94, 0], cream);
    for (const x of [-0.72, 0, 0.72]) addBox(group, [0.52, 0.75, 0.06], [x, 0.98, 1.04], dark, false);
    addBox(group, [0.5, 0.5, 0.5], [-1.12, 0.72, -1.08], surfaceMaterial("wood", 0xb9834e));
    addBox(group, [1.4, 0.18, 0.58], [0, 0.65, 1.27], surfaceMaterial("concrete", 0x8f9f94), false);
    for (const x of [-0.8, 0.8]) addCylinder(group, 0.12, 0.14, 0.42, 10, [x, 2.27, -0.45], dark);
    for (const x of [-1.08, 1.08]) addBox(group, [0.34, 0.34, 0.62], [x, 0.75, -1.14], surfaceMaterial("metal", x < 0 ? 0xb47a4b : 0x4d8a86));
  }

  if (service === "clinic") {
    addBox(group, [2.45, 1.8, 2.05], [0, 1.37, 0], cream);
    addBox(group, [1.1, 0.22, 2.3], [0, 2.38, 0], accent);
    addBox(group, [0.66, 0.18, 0.07], [0, 1.62, 1.06], accent, false);
    addBox(group, [0.18, 0.66, 0.07], [0, 1.62, 1.07], accent, false);
    for (const x of [-0.78, 0.78]) for (const y of [0.96, 1.52]) addBox(group, [0.48, 0.3, 0.05], [x, y, 1.055], new THREE.MeshPhysicalMaterial({ color: 0xbce4df, emissive: 0x83bfb9, emissiveIntensity: 0.18, roughness: 0.2 }), false).name = "window-lit";
    const canopy = addBox(group, [1.25, 0.1, 0.62], [0, 1.15, 1.26], accent);
    canopy.rotation.x = -0.08;
    addCylinder(group, 0.08, 0.08, 0.18, 10, [0.92, 2.58, 0.42], new THREE.MeshStandardMaterial({ color: 0xffb04b, emissive: 0xff7f32, emissiveIntensity: 0.6 }));
  }

  if (service === "fire") {
    addBox(group, [2.55, 1.65, 2.1], [0, 1.28, 0], accent);
    addBox(group, [2.75, 0.2, 2.3], [0, 2.2, 0], cream);
    for (const x of [-0.72, 0.72]) addBox(group, [0.8, 0.84, 0.07], [x, 1.03, 1.07], dark, false);
    addCylinder(group, 0.18, 0.22, 2.25, 8, [-1.02, 3.07, -0.65], cream);
    for (const x of [-0.72, 0.72]) for (let y = 0.74; y < 1.38; y += 0.17) addBox(group, [0.72, 0.025, 0.03], [x, y, 1.115], standardMaterial(0xa5bbb4, { metalness: 0.5 }), false);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 8, 28), standardMaterial(0xceb34c, { roughness: 0.58 }));
    hose.position.set(0, 1.6, 1.1);
    group.add(hose);
    const beacon = addCylinder(group, 0.09, 0.1, 0.16, 10, [-1.02, 4.25, -0.65], new THREE.MeshStandardMaterial({ color: 0xff5a42, emissive: 0xff2f1c, emissiveIntensity: 0.8 }));
    beacon.name = "safety-beacon";
  }

  if (service === "school") {
    addBox(group, [2.45, 1.42, 1.55], [-0.2, 1.18, 0.25], cream);
    addBox(group, [1.2, 1.0, 2.25], [0.68, 0.97, -0.08], accent);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24), standardMaterial(0xf7e8b1));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-0.2, 1.72, 1.05);
    group.add(clock);
    for (const x of [-0.92, -0.55, 0.22, 0.64]) addBox(group, [0.3, 0.28, 0.045], [x, 1.12, 1.055], new THREE.MeshPhysicalMaterial({ color: 0xb7dcd6, emissive: 0x73a9a5, emissiveIntensity: 0.16, roughness: 0.22 }), false).name = "window-lit";
    addCylinder(group, 0.25, 0.25, 0.04, 24, [0.84, 0.61, 1.12], standardMaterial(0xe7c958));
    addCylinder(group, 0.18, 0.18, 0.04, 24, [1.12, 0.61, 0.88], standardMaterial(0xd87f63));
    addTree(group, -1.05, -0.9, 0.62);
  }

  if (service === "recycling") {
    addBox(group, [2.35, 1.05, 1.6], [0, 0.98, 0.35], cream);
    for (const x of [-0.72, 0, 0.72]) addCylinder(group, 0.32, 0.38, 1.55 + (x === 0 ? 0.4 : 0), 14, [x, 1.24 + (x === 0 ? 0.2 : 0), -0.65], accent);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 8, 24), standardMaterial(0x76b778));
    ring.position.set(0, 2.3, -0.64);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const conveyor = addBox(group, [1.25, 0.13, 0.45], [0.58, 1.1, 0.78], dark);
    conveyor.rotation.z = -0.18;
    for (const x of [0.12, 0.48, 0.84, 1.2]) addCylinder(group, 0.08, 0.08, 0.5, 10, [x, 0.75, 0.78], dark);
    addBeamBetween(group, new THREE.Vector3(-0.7, 1.7, -0.65), new THREE.Vector3(0.7, 2.1, -0.65), 0.045, dark);
  }

  if (service === "transit") {
    addBox(group, [2.8, 0.2, 1.35], [0, 0.62, 0], dark, false);
    for (const x of [-1.05, 1.05]) addCylinder(group, 0.07, 0.07, 1.65, 8, [x, 1.35, -0.55], accent);
    const canopy = addBox(group, [2.85, 0.13, 1.2], [0, 2.15, -0.15], cream);
    canopy.rotation.z = -0.08;
    const tram = addBox(group, [2.2, 0.58, 0.72], [0, 0.96, 0.42], accent);
    tram.geometry.translate(0, 0, 0);
    addBox(group, [1.3, 0.18, 0.04], [0, 1.02, 0.8], standardMaterial(0xcaf2ee, { emissive: 0x6eb8b0, emissiveIntensity: 0.25 }), false);
    for (const x of [-0.72, 0.72]) for (const z of [0.18, 0.66]) {
      const wheel = addCylinder(group, 0.14, 0.14, 0.08, 14, [x, 0.7, z], standardMaterial(0x273a39, { metalness: 0.35 }));
      wheel.rotation.z = Math.PI / 2;
    }
    for (const x of [-0.42, 0.42]) addBox(group, [0.52, 0.31, 0.035], [x, 1.05, 0.81], new THREE.MeshPhysicalMaterial({ color: 0xb8e4df, emissive: 0x5a9e9a, emissiveIntensity: 0.22, roughness: 0.15 }), false).name = "window-lit";
    for (const x of [-1.05, 1.05]) addBeamBetween(group, new THREE.Vector3(x, 2.16, -0.55), new THREE.Vector3(x, 0.62, 0.74), 0.025, dark);
  }

  const totem = surfaceMaterial("metal", 0x3d625e, { metalness: 0.34, roughness: 0.52 });
  addBox(group, [0.22, 1.05, 0.18], [-1.24, 1.08, 1.14], totem);
  const badge = addBox(group, [0.28, 0.34, 0.07], [-1.24, 1.34, 1.04], new THREE.MeshStandardMaterial({ color: serviceColor, emissive: serviceColor, emissiveIntensity: 0.34 }), false);
  badge.name = "service-sign";
  for (const x of [-0.58, 0.58]) {
    const bollard = addCylinder(group, 0.045, 0.06, 0.46, 8, [x, 0.78, 1.22], dark);
    bollard.name = "service-bollard";
  }

  group.scale.set(BUILDING_FOOTPRINT_SCALE, BUILDING_SIZE_SCALE, BUILDING_FOOTPRINT_SCALE);
  group.userData.worldYOffset = CELL_GROUND_Y * (1 - BUILDING_SIZE_SCALE);

  return group;
}

function createConstruction(cell: Cell) {
  const group = new THREE.Group();
  const progress = Math.max(0.04, cell.progress);
  const isRoad = cell.projectType === "road";
  const gravel = surfaceMaterial("gravel", 0xb6a988, { roughness: 1, metalness: 0 });
  const concrete = surfaceMaterial("concrete", 0xcac4af, { roughness: 0.94 });
  const steel = surfaceMaterial("metal", 0x78908b, { metalness: 0.58, roughness: 0.42 });
  const scaffold = surfaceMaterial("metal", 0xd9a840, { metalness: 0.5, roughness: 0.4 });
  const safety = standardMaterial(0xef8845, { roughness: 0.62 });
  const targetHeight = isRoad ? 0.9 : (2.4 + cell.targetLevel * 1.15) * BUILDING_SIZE_SCALE;
  const shownHeight = Math.max(0.8, targetHeight * progress);

  addBox(group, [CELL_SIZE * 0.94, 0.11, CELL_SIZE * 0.94], [0, 0.47, 0], gravel, false);
  for (const side of [-1, 1]) {
    addBox(group, [CELL_SIZE * 0.9, 0.045, 0.07], [0, 0.58, side * 1.45], safety, false);
    for (const x of [-1.35, -0.45, 0.45, 1.35]) addCylinder(group, 0.025, 0.035, 0.62, 6, [x, 0.87, side * 1.45], scaffold);
  }

  const dustMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c99f, transparent: true, opacity: 0.22, roughness: 1, depthWrite: false });
  for (let index = 0; index < 5; index++) {
    const dust = new THREE.Mesh(new THREE.SphereGeometry(0.12 + index * 0.025, 8, 6), dustMaterial.clone());
    dust.position.set(-0.9 + index * 0.42, 0.68 + (index % 2) * 0.12, -0.75 + (index % 3) * 0.28);
    dust.name = "dust-puff";
    dust.userData.baseY = dust.position.y;
    dust.userData.phase = index * 0.9 + cell.x * 0.2;
    group.add(dust);
  }

  if (isRoad) {
    addBox(group, [CELL_SIZE * 0.84, 0.08, CELL_SIZE * 0.84], [0, 0.56, 0], surfaceMaterial("gravel", 0x8d8c7d, { roughness: 1 }), false);
    const asphaltWidth = CELL_SIZE * 0.78 * progress;
    if (progress > 0.22) addBox(group, [Math.max(0.25, asphaltWidth), 0.06, CELL_SIZE * 0.78], [-(CELL_SIZE * 0.78 - asphaltWidth) / 2, 0.64, 0], surfaceMaterial("asphalt", palette.road, { roughness: 0.96 }), false);
    for (const x of [-1.18, -0.38, 0.42, 1.18]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 9), safety);
      cone.position.set(x, 0.82, 1.04);
      cone.castShadow = true;
      group.add(cone);
      addCylinder(group, 0.13, 0.13, 0.035, 10, [x, 0.62, 1.04], standardMaterial(0xf2d8a3));
    }
    if (progress > 0.35) {
      const roller = new THREE.Group();
      roller.name = "road-roller";
      roller.position.set(0.48 - progress * 0.8, 0, -0.35);
      roller.userData.baseX = roller.position.x;
      addBox(roller, [0.72, 0.58, 0.7], [0, 1.0, 0], surfaceMaterial("metal", 0xe2a23f, { metalness: 0.38 }));
      addBox(roller, [0.56, 0.38, 0.56], [0, 1.48, -0.04], new THREE.MeshPhysicalMaterial({ color: 0x8cb7b4, transparent: true, opacity: 0.74, roughness: 0.2 }));
      for (const z of [-0.42, 0.42]) {
        const drum = addCylinder(roller, 0.31, 0.31, 0.74, 16, [0, 0.72, z], surfaceMaterial("metal", 0x6d7c79, { metalness: 0.62 }));
        drum.rotation.x = Math.PI / 2;
        drum.name = "roller-drum";
      }
      const beacon = addCylinder(roller, 0.055, 0.065, 0.1, 8, [0, 1.75, 0], new THREE.MeshStandardMaterial({ color: 0xffa53e, emissive: 0xff7d27, emissiveIntensity: 0.7 }));
      beacon.name = "safety-beacon";
      group.add(roller);
    }
    if (progress > 0.82) for (const z of [-1.05, -0.35, 0.35, 1.05]) addBox(group, [0.05, 0.018, 0.38], [0, 0.69, z], standardMaterial(palette.lane), false);
    return group;
  }

  const foundationProgress = Math.min(1, progress / 0.22);
  const pit = addBox(group, [2.32, 0.16, 2.24], [0, 0.53, 0], surfaceMaterial("gravel", 0x766c5c, { roughness: 1 }), false);
  pit.scale.set(1, 1, 1);
  addBox(group, [2.1, 0.16 + foundationProgress * 0.34, 2.02], [0, 0.55 + foundationProgress * 0.16, 0], concrete);

  if (progress < 0.38) {
    for (const x of [-0.78, -0.26, 0.26, 0.78]) for (const z of [-0.72, 0.72]) {
      addCylinder(group, 0.018, 0.018, 0.8 + progress, 6, [x, 1.0, z], steel);
    }
  }

  const frameProgress = THREE.MathUtils.clamp((progress - 0.16) / 0.58, 0, 1);
  const frameHeight = Math.max(0.48, targetHeight * frameProgress);
  if (progress > 0.14) {
    for (const x of [-0.83, 0.83]) for (const z of [-0.78, 0.78]) {
      addBox(group, [0.12, frameHeight, 0.12], [x, 0.7 + frameHeight / 2, z], steel);
    }
    const floorCount = Math.max(2, Math.round((cell.targetLevel + 2) * BUILDING_SIZE_SCALE));
    for (let floor = 0; floor <= floorCount; floor++) {
      const threshold = 0.18 + floor * (0.48 / Math.max(1, floorCount));
      if (progress < threshold) continue;
      const y = 0.78 + floor * (targetHeight / Math.max(1, floorCount));
      addBox(group, [1.82, 0.12, 1.72], [0, y, 0], concrete);
      for (const side of [-1, 1]) addBeamBetween(group, new THREE.Vector3(-0.82, y + 0.08, side * 0.77), new THREE.Vector3(0.82, y + 0.08, side * 0.77), 0.035, steel);
    }
  }

  if (progress > 0.5) {
    const claddingProgress = THREE.MathUtils.clamp((progress - 0.5) / 0.46, 0, 1);
    const wallHeight = targetHeight * claddingProgress;
    const facade = surfaceMaterial(cell.projectZone === "culture" ? "brick" : "stucco", buildingColors(cell.projectZone).base, { roughness: 0.7 });
    addBox(group, [1.76, wallHeight, 0.09], [0, 0.72 + wallHeight / 2, 0.82], facade);
    addBox(group, [0.09, wallHeight * 0.82, 1.58], [-0.87, 0.72 + wallHeight * 0.41, 0], facade);
    if (progress > 0.72) {
      const glazing = new THREE.MeshPhysicalMaterial({ color: 0x90cbc5, emissive: 0x5a9793, emissiveIntensity: 0.16, transparent: true, opacity: 0.82, roughness: 0.18 });
      for (let y = 1.18; y < 0.72 + wallHeight; y += 0.72) {
        for (const x of [-0.55, 0, 0.55]) addBox(group, [0.32, 0.3, 0.04], [x, y, 0.875], glazing, false).name = "window-lit";
      }
    }
  }

  const scaffoldHeight = Math.max(1.05, Math.min(targetHeight + 0.4, shownHeight + 0.7));
  for (const x of [-1.08, 1.08]) for (const z of [-1.02, 1.02]) addCylinder(group, 0.028, 0.036, scaffoldHeight, 6, [x, 0.56 + scaffoldHeight / 2, z], scaffold);
  for (let y = 1.02; y < scaffoldHeight; y += 0.66) {
    for (const z of [-1.02, 1.02]) {
      addBeamBetween(group, new THREE.Vector3(-1.08, y, z), new THREE.Vector3(1.08, y, z), 0.022, scaffold);
      addBeamBetween(group, new THREE.Vector3(-1.08, y - 0.28, z), new THREE.Vector3(1.08, y + 0.28, z), 0.016, scaffold);
      addBox(group, [2.18, 0.04, 0.28], [0, y, z], surfaceMaterial("wood", 0xad804c), false);
    }
    for (const x of [-1.08, 1.08]) addBeamBetween(group, new THREE.Vector3(x, y - 0.28, -1.02), new THREE.Vector3(x, y + 0.28, 1.02), 0.016, scaffold);
  }

  if (progress > 0.28 && progress < 0.92) {
    const tarp = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, scaffoldHeight * 0.62, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0x4f9c8f, transparent: true, opacity: 0.44, side: THREE.DoubleSide, roughness: 0.8 }),
    );
    tarp.position.set(1.105, 0.74 + scaffoldHeight * 0.35, 0);
    tarp.rotation.y = Math.PI / 2;
    tarp.name = "construction-tarp";
    tarp.userData.phase = cell.z * 0.3;
    group.add(tarp);
  }

  const craneX = -1.22;
  const craneZ = -1.18;
  const craneHeight = targetHeight + 1.7;
  for (const x of [-0.06, 0.06]) for (const z of [-0.06, 0.06]) addCylinder(group, 0.025, 0.032, craneHeight, 6, [craneX + x, 0.5 + craneHeight / 2, craneZ + z], scaffold);
  for (let y = 0.8; y < craneHeight; y += 0.42) {
    addBeamBetween(group, new THREE.Vector3(craneX - 0.07, y, craneZ - 0.07), new THREE.Vector3(craneX + 0.07, y + 0.22, craneZ - 0.07), 0.012, scaffold);
    addBeamBetween(group, new THREE.Vector3(craneX - 0.07, y + 0.22, craneZ + 0.07), new THREE.Vector3(craneX + 0.07, y, craneZ + 0.07), 0.012, scaffold);
  }
  const boom = new THREE.Group();
  boom.position.set(craneX, 0.5 + craneHeight, craneZ);
  boom.name = "crane-boom";
  addBox(boom, [3.15, 0.07, 0.07], [1.18, 0, 0], scaffold, false);
  addBeamBetween(boom, new THREE.Vector3(-0.35, 0, 0), new THREE.Vector3(1.9, 0.52, 0), 0.018, scaffold);
  addBeamBetween(boom, new THREE.Vector3(1.9, 0.52, 0), new THREE.Vector3(2.7, 0, 0), 0.018, scaffold);
  addBox(boom, [0.42, 0.28, 0.34], [-0.38, -0.03, 0], surfaceMaterial("concrete", 0x716d62), false);
  const hook = new THREE.Group();
  hook.position.set(1.55, -0.02, 0);
  hook.name = "crane-hook";
  const cableLength = 1.2 + (1 - progress) * 0.8;
  addCylinder(hook, 0.012, 0.012, cableLength, 5, [0, -cableLength / 2, 0], standardMaterial(0x333b39, { metalness: 0.6 }));
  const hookMesh = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 16, Math.PI * 1.45), standardMaterial(0x3c4946, { metalness: 0.7 }));
  hookMesh.position.y = -cableLength;
  hookMesh.rotation.z = Math.PI;
  hook.add(hookMesh);
  boom.add(hook);
  group.add(boom);
  return group;
}

function createCellObject(cell: Cell, engine: CityEngine) {
  let group: THREE.Group;
  if (cell.kind === "road") group = createRoad(cell, engine);
  else if (cell.kind === "building") group = createStandardBuilding(cell);
  else if (cell.kind === "service") group = createServiceBuilding(cell);
  else if (cell.kind === "park") group = createPark(cell);
  else if (cell.kind === "construction") group = createConstruction(cell);
  else group = new THREE.Group();
  group.position.copy(worldPosition(cell.x, cell.z, Number(group.userData.worldYOffset ?? 0)));
  group.name = `cell-${cell.id}`;
  setSelectable(group, "cell", cell.id);
  return group;
}

const npcBadgeTextureCache = new Map<NPC["role"], THREE.CanvasTexture>();

function npcBadgeTexture(npc: NPC) {
  const cached = npcBadgeTextureCache.get(npc.role);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const code: Record<NPC["role"], string> = {
    builder: "B",
    resident: "R",
    technician: "T",
    gardener: "G",
    courier: "C",
    medic: "+",
    firefighter: "F",
    teacher: "E",
    driver: "D",
  };
  context.clearRect(0, 0, 128, 128);
  context.shadowColor = "rgba(12,34,31,.42)";
  context.shadowBlur = 12;
  context.beginPath();
  context.arc(64, 64, 50, 0, Math.PI * 2);
  context.fillStyle = ROLE_CONFIG[npc.role].color;
  context.fill();
  context.shadowBlur = 0;
  context.lineWidth = 8;
  context.strokeStyle = "rgba(250,247,224,.92)";
  context.stroke();
  context.fillStyle = "#fffbea";
  context.font = "700 58px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(code[npc.role], 64, npc.role === "medic" ? 59 : 65);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  npcBadgeTextureCache.set(npc.role, texture);
  return texture;
}

function createNPCMesh(npc: NPC) {
  const group = new THREE.Group();
  const role = ROLE_CONFIG[npc.role];
  const variation = npc.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const skinColors = [0xf0c6a0, 0xdca47c, 0xb97855, 0x8e5b43, 0xe3b28b];
  const hairColors = [0x2e2824, 0x60452f, 0x9b7040, 0x493328, 0xd1b26f];
  const skinMaterial = standardMaterial(skinColors[variation % skinColors.length], { roughness: 0.82 });
  const hairMaterial = standardMaterial(hairColors[(variation * 3) % hairColors.length], { roughness: 0.88 });
  const bodyMaterial = surfaceMaterial("stucco", role.color, { roughness: 0.68 });
  const trouserMaterial = surfaceMaterial("stucco", variation % 2 ? 0x344e4b : 0x45565b, { roughness: 0.78 });
  const bootMaterial = standardMaterial(0x283735, { roughness: 0.82 });
  const darkMaterial = surfaceMaterial("metal", 0x31524e, { roughness: 0.64, metalness: 0.26 });

  const contact = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshBasicMaterial({ color: 0x12241f, transparent: true, opacity: 0.2, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.015;
  contact.name = "npc-contact-shadow";
  group.add(contact);
  const fieldHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.47, 28),
    new THREE.MeshBasicMaterial({ color: role.color, side: THREE.DoubleSide, transparent: true, opacity: 0.38, depthWrite: false }),
  );
  fieldHalo.rotation.x = -Math.PI / 2;
  fieldHalo.position.y = 0.025;
  fieldHalo.name = "field-halo";
  group.add(fieldHalo);

  const makeLeg = (name: string, x: number) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0.5, 0);
    addCylinder(pivot, 0.065, 0.075, 0.4, 7, [0, -0.19, 0], trouserMaterial);
    const boot = addBox(pivot, [0.15, 0.13, 0.24], [0, -0.43, 0.04], bootMaterial);
    boot.rotation.x = -0.05;
    group.add(pivot);
  };
  makeLeg("left-leg", -0.095);
  makeLeg("right-leg", 0.095);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 5, 10), bodyMaterial);
  body.position.y = 0.8;
  body.castShadow = true;
  body.name = "npc-torso";
  group.add(body);
  const shoulderMaterial = new THREE.MeshStandardMaterial({ color: role.taskColor, emissive: role.color, emissiveIntensity: 0.12, roughness: 0.58 });
  for (const x of [-0.2, 0.2]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), shoulderMaterial);
    shoulder.scale.set(1.2, 0.58, 1);
    shoulder.position.set(x, 1.0, 0);
    shoulder.castShadow = true;
    group.add(shoulder);
  }
  addBox(group, [0.31, 0.055, 0.025], [0, 0.78, 0.205], new THREE.MeshStandardMaterial({ color: role.taskColor, emissive: role.color, emissiveIntensity: 0.18 }), false);

  const belt = addCylinder(group, 0.2, 0.2, 0.075, 10, [0, 0.61, 0], darkMaterial);
  belt.rotation.y = variation * 0.2;

  const makeArm = (name: string, x: number) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0.98, 0);
    addCylinder(pivot, 0.05, 0.06, 0.37, 7, [0, -0.17, 0], bodyMaterial);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), skinMaterial);
    hand.position.set(0, -0.37, 0);
    hand.castShadow = true;
    pivot.add(hand);
    group.add(pivot);
  };
  makeArm("left-arm", -0.23);
  makeArm("right-arm", 0.23);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), skinMaterial);
  head.position.y = 1.25;
  head.castShadow = true;
  group.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.05), hairMaterial);
  hair.position.y = 1.315;
  hair.castShadow = true;
  group.add(hair);
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x263836 });
  for (const x of [-0.065, 0.065]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 7, 5), eyeMaterial);
    eye.position.set(x, 1.28, 0.168);
    group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.065, 6), skinMaterial);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.235, 0.19);
  group.add(nose);

  if (npc.role !== "resident") {
    addBox(group, [0.3, 0.34, 0.13], [0, 0.79, -0.19], darkMaterial);
    addBox(group, [0.28, 0.24, 0.025], [0, 0.84, 0.195], new THREE.MeshStandardMaterial({ color: role.taskColor, emissive: role.color, emissiveIntensity: 0.1, roughness: 0.72 }), false);
  }

  const gear = new THREE.Group();
  gear.name = "role-gear";
  if (npc.role === "builder") {
    const hardHat = standardMaterial(0xf0b23f, { roughness: 0.56 });
    addCylinder(gear, 0.21, 0.21, 0.045, 14, [0, 1.42, 0], hardHat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), hardHat);
    dome.position.y = 1.42;
    gear.add(dome);
    addBox(gear, [0.08, 0.28, 0.045], [0.22, 0.68, 0], standardMaterial(0x6f4a2c), false).rotation.z = -0.2;
    addBox(gear, [0.23, 0.08, 0.05], [0.2, 0.81, 0], standardMaterial(0x53635f, { metalness: 0.5 }), false).rotation.z = -0.55;
  } else if (npc.role === "technician") {
    addBox(gear, [0.34, 0.4, 0.16], [0, 0.82, -0.23], surfaceMaterial("metal", 0x557f83));
    const visor = addBox(gear, [0.27, 0.07, 0.035], [0, 1.31, 0.18], new THREE.MeshStandardMaterial({ color: 0x8ae3df, emissive: 0x53c7c2, emissiveIntensity: 0.5 }), false);
    visor.rotation.x = -0.1;
    const wrench = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI * 1.4), standardMaterial(0x9eb0ac, { metalness: 0.72 }));
    wrench.position.set(0.24, 0.62, 0.06);
    gear.add(wrench);
  } else if (npc.role === "gardener") {
    addCylinder(gear, 0.28, 0.28, 0.035, 16, [0, 1.42, 0], standardMaterial(0xcaa65d));
    addCylinder(gear, 0.12, 0.16, 0.15, 12, [0, 1.5, 0], standardMaterial(0xb88b47));
    addCylinder(gear, 0.12, 0.14, 0.24, 12, [0.29, 0.63, 0.05], standardMaterial(0x5e9e75));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 16, Math.PI), standardMaterial(0x5e9e75));
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.29, 0.76, 0.05);
    gear.add(handle);
  } else if (npc.role === "courier") {
    addBox(gear, [0.38, 0.42, 0.18], [0, 0.82, -0.24], surfaceMaterial("wood", 0xb9834e));
    addBox(gear, [0.32, 0.26, 0.32], [0, 0.73, 0.27], surfaceMaterial("wood", 0xd3a05b));
    addBox(gear, [0.34, 0.025, 0.035], [0, 0.73, 0.44], standardMaterial(0x5a4a36), false);
  } else if (npc.role === "medic") {
    addBox(gear, [0.34, 0.38, 0.16], [0, 0.82, -0.23], standardMaterial(0xf0e7d7));
    addBox(gear, [0.18, 0.055, 0.025], [0, 0.83, -0.322], standardMaterial(0xe05f57), false);
    addBox(gear, [0.055, 0.18, 0.025], [0, 0.83, -0.323], standardMaterial(0xe05f57), false);
    addBox(gear, [0.25, 0.045, 0.18], [0, 1.45, 0], standardMaterial(0xf1eee2), false);
  } else if (npc.role === "firefighter") {
    addCylinder(gear, 0.2, 0.22, 0.09, 14, [0, 1.42, 0], standardMaterial(0xe7583f));
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 7, 0, Math.PI * 2, 0, Math.PI / 1.8), standardMaterial(0xd94d37));
    helmet.position.y = 1.43;
    gear.add(helmet);
    for (const x of [-0.1, 0.1]) addCylinder(gear, 0.07, 0.07, 0.38, 10, [x, 0.85, -0.26], surfaceMaterial("metal", 0xaeb8af));
    addBox(gear, [0.33, 0.045, 0.03], [0, 0.82, 0.2], new THREE.MeshStandardMaterial({ color: 0xe8d45e, emissive: 0xc2a836, emissiveIntensity: 0.2 }), false);
  } else if (npc.role === "teacher") {
    const book = addBox(gear, [0.34, 0.06, 0.28], [-0.2, 0.68, 0.18], surfaceMaterial("stucco", 0x7d65a7), false);
    book.rotation.z = -0.2;
    addBox(gear, [0.3, 0.02, 0.24], [-0.2, 0.72, 0.18], standardMaterial(0xf1e6bd), false).rotation.z = -0.2;
  } else if (npc.role === "driver") {
    addBox(gear, [0.31, 0.04, 0.22], [0, 1.42, 0.05], standardMaterial(0x357d8b), false);
    addBox(gear, [0.28, 0.11, 0.2], [0, 1.46, -0.02], standardMaterial(0x357d8b));
  } else if (variation % 2 === 0) {
    addBox(gear, [0.2, 0.32, 0.12], [-0.18, 0.75, -0.18], surfaceMaterial("wood", 0xa2764a));
    addBeamBetween(gear, new THREE.Vector3(-0.16, 0.92, -0.1), new THREE.Vector3(0.12, 0.64, 0.12), 0.018, standardMaterial(0x7b5b3c));
  }
  group.add(gear);

  const taskMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: role.taskColor, transparent: true, opacity: 0.96 }));
  taskMarker.position.y = 1.78;
  taskMarker.name = "task-marker";
  group.add(taskMarker);
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: npcBadgeTexture(npc), transparent: true, depthWrite: false, sizeAttenuation: true }));
  badge.position.set(0, 2.02, 0);
  badge.scale.set(0.82, 0.82, 1);
  badge.name = "npc-role-badge";
  badge.renderOrder = 4;
  group.add(badge);
  for (let index = 0; index < 3; index++) {
    const spark = new THREE.Mesh(new THREE.TetrahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: role.taskColor, transparent: true, opacity: 0.9 }));
    spark.name = "work-spark";
    spark.userData.phase = index * (Math.PI * 2 / 3);
    spark.visible = false;
    group.add(spark);
  }
  const selection = new THREE.Mesh(new THREE.RingGeometry(0.49, 0.59, 32), new THREE.MeshBasicMaterial({ color: 0xffec93, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  selection.rotation.x = -Math.PI / 2;
  selection.position.y = 0.1;
  selection.name = "selection-ring";
  selection.visible = false;
  group.add(selection);
  group.scale.setScalar(NPC_WORLD_SCALE);
  group.name = `npc-${npc.id}`;
  setSelectable(group, "npc", npc.id);
  const sparks: THREE.Object3D[] = [];
  group.traverse((child) => { if (child.name === "work-spark") sparks.push(child); });
  group.userData.rig = {
    leftLeg: group.getObjectByName("left-leg"),
    rightLeg: group.getObjectByName("right-leg"),
    leftArm: group.getObjectByName("left-arm"),
    rightArm: group.getObjectByName("right-arm"),
    torso: group.getObjectByName("npc-torso"),
    contact: group.getObjectByName("npc-contact-shadow"),
    marker: group.getObjectByName("task-marker"),
    badge: group.getObjectByName("npc-role-badge"),
    halo: group.getObjectByName("field-halo") as THREE.Mesh | undefined,
    ring: group.getObjectByName("selection-ring"),
    sparks,
  } satisfies NPCRig;
  return group;
}

function disposeObject(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
    if (mesh.geometry) geometries.add(mesh.geometry);
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((item) => materials.add(item));
    else if (material) materials.add(material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  object.removeFromParent();
}

function makeTerrain(engine: CityEngine) {
  const group = new THREE.Group();
  const span = GRID_SIZE * CELL_SIZE;
  const ground = new THREE.PlaneGeometry(span, span, GRID_SIZE, GRID_SIZE);
  ground.rotateX(-Math.PI / 2);
  ground.translate(-CELL_SIZE / 2, 0, -CELL_SIZE / 2);
  const vertices = ground.getAttribute("position");
  const colors = new Float32Array(vertices.count * 3);
  const meadow = new THREE.Color(0x99ad7e);
  const moss = new THREE.Color(0x698e6b);
  const sand = new THREE.Color(0xe3d4aa);
  const color = new THREE.Color();
  for (let i = 0; i < vertices.count; i++) {
    const x = i % (GRID_SIZE + 1);
    const z = Math.floor(i / (GRID_SIZE + 1));
    let grass = 0;
    let sea = 0;
    for (const dx of [-1, 0]) for (const dz of [-1, 0]) {
      const terrain = engine.cell(x + dx, z + dz)?.terrain ?? "water";
      if (terrain === "land") grass += 0.25;
      if (terrain === "water") sea += 0.25;
    }
    const shade = 0.48 + 0.2 * Math.sin(x * 0.47 + z * 0.23) + 0.18 * Math.cos(z * 0.63 - x * 0.17);
    color.copy(meadow).lerp(moss, shade).lerp(sand, 1 - grass);
    color.toArray(colors, i * 3);
    vertices.setY(i, 0.08 + (CELL_GROUND_Y - 0.08) * grass - sea * 1.6);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const island = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ vertexColors: true, map: surfaceTexture("meadow") }));
  island.receiveShadow = true;
  group.add(island);

  // Keep the scenery tied to the same lots that the growth planner develops.
  const random = seededRandom(39173);
  const cells = engine.grid.flat();
  const trees = cells.flatMap((cell) => {
    if (cell.terrain !== "land") return [];
    const { x, z } = cell;
    const grove = (Math.sin(x * 0.54 + z * 0.24) + Math.cos(z * 0.73 - x * 0.22) + 2) / 4;
    if (random() > 0.027 + grove * grove * 0.58) return [];
    const px = (x - GRID_MID + (random() - 0.5) * 0.48) * CELL_SIZE;
    const pz = (z - GRID_MID + (random() - 0.5) * 0.48) * CELL_SIZE;
    const cypress = random() < 0.31;
    const size = 0.78 + random() * 0.58;
    return [{ cell, px, pz, size, cypress, yaw: random() * Math.PI,
      color: new THREE.Color().setHSL((cypress ? 0.37 : 0.27) + random() * 0.04, 0.24 + random() * 0.14, 0.27 + random() * 0.14, THREE.SRGBColorSpace) }];
  });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.15, 1.25, 6), new THREE.MeshLambertMaterial({ color: 0x7f6a4f }), trees.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), trees.length);
  const shadows = new THREE.InstancedMesh(makeContactShadow(), new THREE.MeshBasicMaterial({
    color: 0x243d33, vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false,
  }), trees.length + cells.length);
  crowns.castShadow = true;
  group.add(shadows, trunks, crowns);
  const pose = new THREE.Object3D();
  function place(batch: THREE.InstancedMesh, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    pose.rotation.y = yaw;
    pose.updateMatrix();
    batch.setMatrixAt(index, pose.matrix);
  }
  const syncPlanting = () => {
    let treeCount = 0;
    let shadeCount = 0;
    for (const { cell, px, pz, cypress, size, yaw, color: leaf } of trees) {
      if (cell.kind !== "empty") continue;
      const radius = (cypress ? 0.61 : 0.93) * size;
      const height = (cypress ? 1.56 : 0.95) * size;
      place(trunks, treeCount, px, CELL_GROUND_Y + 0.57 * size, pz, size, size, size);
      place(crowns, treeCount, px, CELL_GROUND_Y + 0.85 * size + height * 0.84, pz, radius, height, radius * 0.9, yaw);
      crowns.setColorAt(treeCount++, leaf);
      place(shadows, shadeCount++, px - 0.22, CELL_GROUND_Y + 0.012, pz + 0.1, radius * 1.55, 1, radius * 1.15, -0.45);
    }
    for (const cell of cells) {
      if (cell.kind !== "building" && cell.kind !== "service" && cell.kind !== "construction") continue;
      place(shadows, shadeCount++, (cell.x - GRID_MID) * CELL_SIZE - 0.36, CELL_GROUND_Y + 0.014, (cell.z - GRID_MID) * CELL_SIZE + 0.19, 2.52, 1, 2.03, -0.42);
    }
    trunks.count = crowns.count = treeCount;
    shadows.count = shadeCount;
    for (const batch of [trunks, crowns, shadows]) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      batch.computeBoundingSphere();
    }
  };

  // A striped navigation light gives the far headland a recognizable silhouette.
  const headland = cells.filter((c) => c.terrain === "shore").sort((a, b) =>
    (a.x - 10) ** 2 + (a.z - 13) ** 2 - (b.x - 10) ** 2 - (b.z - 13) ** 2)[0];
  if (headland) {
    const beacon = new THREE.Group();
    const ivory = standardMaterial(0xffe7bc);
    const clay = standardMaterial(0xb65e44);
    const iron = standardMaterial(0x344e50);
    addCylinder(beacon, 1.25, 1.65, 0.65, 10, [0, 0.18, 0], standardMaterial(0x998f78));
    addCylinder(beacon, 0.82, 1.02, 2.2, 12, [0, 1.55, 0], ivory);
    addCylinder(beacon, 0.72, 0.82, 1.15, 12, [0, 3.22, 0], clay);
    addCylinder(beacon, 0.63, 0.72, 1.25, 12, [0, 4.4, 0], ivory);
    addCylinder(beacon, 0.96, 0.79, 0.2, 12, [0, 5.11, 0], iron);
    addCylinder(beacon, 0.47, 0.47, 0.74, 8, [0, 5.56, 0], standardMaterial(0xffdc82, { emissive: 0xffa340, emissiveIntensity: 0.8 }));
    addCylinder(beacon, 0.06, 0.78, 0.63, 8, [0, 6.19, 0], clay);
    beacon.position.copy(worldPosition(headland.x, headland.z, 0.05));
    group.add(beacon);
  }
  return { group, syncPlanting };
}

function makeContactShadow() {
  const disc = new THREE.CircleGeometry(1, 12);
  disc.rotateX(-Math.PI / 2);
  const rgba = new Float32Array(disc.getAttribute("position").count * 4).fill(1);
  for (let i = 7; i < rgba.length; i += 4) rgba[i] = 0;
  disc.setAttribute("color", new THREE.BufferAttribute(rgba, 4));
  return disc;
}

function createWater() {
  const uniforms = {
    uTime: { value: 0 }, uDay: { value: 1 }, uSky: { value: new THREE.Color() },
    uCoast: { value: new THREE.Vector2(GRID_SIZE * CELL_SIZE * 0.454, GRID_SIZE * CELL_SIZE * 0.414) },
  };
  const geometry = new THREE.PlaneGeometry(1800, 1800);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vSea;
      varying float vDistance;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vSea = vec2(position.x, -position.y);
        vDistance = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uDay;
      uniform vec2 uCoast;
      uniform vec3 uSky;
      varying vec2 vSea;
      varying float vDistance;
      void main() {
        float radius = length((vSea + vec2(1.6)) / uCoast);
        float shallows = 1.0 - smoothstep(.95, 1.22, radius);
        float wave = sin(radius * 172.0 + sin(vSea.x * .17 + vSea.y * .09) - uTime * 1.35);
        float foam = smoothstep(.74, .99, wave) * shallows * smoothstep(.95, 1.025, radius);
        float wind = sin(vSea.y * 1.23 + sin(vSea.x * .32 + uTime * .57) + uTime * .61);
        float glint = smoothstep(.91, .995, wind) * smoothstep(.36, .96, cos(vSea.x * .67 - vSea.y * .19 + uTime * .32));
        vec3 water = mix(vec3(.033,.21,.25), vec3(.16,.52,.46), shallows);
        water += vec3(.06,.12,.11) * glint * (1.0 - smoothstep(65.0, 145.0, vDistance));
        water = mix(water, vec3(.73,.87,.75), foam * .64);
        water *= .26 + .74 * uDay;
        gl_FragColor = vec4(mix(water, uSky, smoothstep(100.0, 300.0, vDistance)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.12;
  mesh.receiveShadow = true;
  return { mesh, uniforms };
}

export const CityScene = forwardRef<CitySceneHandle, Props>(function CityScene(
  { engineRef, selection, onSelect, onPulse, graphicsQuality },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef(selection);
  const selectRef = useRef(onSelect);
  const pulseRef = useRef(onPulse);
  const qualityRef = useRef(graphicsQuality);
  const apiRef = useRef<SceneAPI | null>(null);
  selectionRef.current = selection;
  selectRef.current = onSelect;
  pulseRef.current = onPulse;
  qualityRef.current = graphicsQuality;

  useImperativeHandle(ref, () => ({
    resetCamera: () => apiRef.current?.resetCamera(),
    topView: () => apiRef.current?.topView(),
    freeCamera: () => apiRef.current?.freeCamera(),
    focusCell: (id) => apiRef.current?.focusCell(id),
    followNPC: (id) => apiRef.current?.followNPC(id),
  }), []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const initialProfile = GRAPHICS_PROFILES[qualityRef.current];
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: initialProfile.detailTier > 0, powerPreference: "high-performance", alpha: false });
    } catch {
      const message = document.createElement("p");
      message.textContent = "3D is unavailable on this device. Open City atlas to explore Aurelia.";
      message.setAttribute("role", "status");
      message.style.cssText = "position:absolute;top:40%;left:8%;right:8%;margin:0 auto;max-width:30ch;text-align:center;color:#27463c;background:#f4f3e6;border-radius:.75rem;padding:1rem;";
      host.appendChild(message);
      let lastTick = performance.now();
      const timer = window.setInterval(() => {
        const now = performance.now();
        const step = Math.min((now - lastTick) / 3000, 0.08);
        for (let i = 0; i < 3; i++) engineRef.current.update(step);
        lastTick = now;
        pulseRef.current();
      }, 150);
      return () => { window.clearInterval(timer); message.remove(); };
    }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbedddd);
    scene.fog = new THREE.FogExp2(0xbedddd, 0.0054);
    const camera = new THREE.PerspectiveCamera(43, host.clientWidth / Math.max(1, host.clientHeight), 0.1, 1000);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initialProfile.maxPixelRatio) * initialProfile.resolutionScale);
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = initialProfile.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 8;
    controls.maxDistance = 400;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2.03;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xdff4ef, 0x40574b, 1.4));
    const sun = new THREE.DirectionalLight(0xffe7bd, 3.15);
    sun.position.set(42, 62, 18);
    sun.castShadow = initialProfile.shadows;
    sun.shadow.mapSize.set(initialProfile.shadowSize, initialProfile.shadowSize);
    sun.shadow.camera.left = -112;
    sun.shadow.camera.right = 112;
    sun.shadow.camera.top = 112;
    sun.shadow.camera.bottom = -112;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 310;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x79c8c4, 0.72);
    fill.position.set(-35, 22, -28);
    scene.add(fill);

    const { mesh: water, uniforms: waterUniforms } = createWater();
    scene.add(water);
    let terrain = makeTerrain(engineRef.current);
    scene.add(terrain.group);
    const worldGroup = new THREE.Group();
    const npcGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    const reserveGroup = new THREE.Group();
    scene.add(worldGroup, reserveGroup, npcGroup, routeGroup);
    const cellObjects = new Map<string, THREE.Group>();
    const cellSignatures = new Map<string, string>();
    const npcObjects = new Map<string, THREE.Group>();
    let worldSeen = -1;
    let terrainSeen = engineRef.current.terrainVersion;
    let lastPulse = 0;
    let followNPC: string | null = null;
    let routeSignature = "";
    let reserveSignature = "";
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pointerStart = { x: 0, y: 0 };
    const keys = new Set<string>();
    let activeQuality = qualityRef.current;
    let animatedWorldObjects: THREE.Object3D[] = [];
    const positionScratch = new THREE.Vector3();
    const targetScratch = new THREE.Vector3();
    const deltaScratch = new THREE.Vector3();
    const forwardScratch = new THREE.Vector3();
    const rightScratch = new THREE.Vector3();
    const moveScratch = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const skyDay = new THREE.Color(0xb5d9d7);
    const skyNight = new THREE.Color(0x293f54);
    const sky = new THREE.Color();

    const refreshAnimatedWorldObjects = () => {
      animatedWorldObjects = [];
      const seenMaterials = new Set<THREE.Material>();
      worldGroup.traverse((object) => {
        if (!ANIMATED_WORLD_NAMES.has(object.name)) return;
        if (EMISSIVE_WORLD_NAMES.has(object.name)) {
          const material = (object as THREE.Mesh).material;
          if (!material || Array.isArray(material) || seenMaterials.has(material)) return;
          seenMaterials.add(material);
        }
        animatedWorldObjects.push(object);
      });
    };

    const applyObjectQuality = (root: THREE.Object3D) => {
      const profile = GRAPHICS_PROFILES[activeQuality];
      root.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) {
          if (mesh.userData.qualityCastShadow === undefined) mesh.userData.qualityCastShadow = mesh.castShadow;
          mesh.castShadow = profile.shadows && Boolean(mesh.userData.qualityCastShadow);
          if (mesh.material) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material) => {
              const map = (material as THREE.MeshStandardMaterial).map;
              if (map) {
                const anisotropy = activeQuality === "high" ? 8 : activeQuality === "medium" ? 2 : 1;
                if (map.anisotropy !== anisotropy) {
                  map.anisotropy = anisotropy;
                  map.needsUpdate = true;
                }
              }
            });
          }
        }
        if (object.name === "npc-role-badge") object.visible = profile.showBadges;
        if (object.name === "field-halo") object.visible = profile.showHalos;
        if (object.name === "work-spark" || object.name === "dust-puff") object.visible = profile.showParticles;
        if (LOW_DETAIL_OBJECTS.has(object.name)) object.visible = profile.detailTier > 0;
      });
    };

    const applyGraphicsQuality = () => {
      const profile = GRAPHICS_PROFILES[activeQuality];
      const pixelRatio = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio) * profile.resolutionScale;
      renderer.setPixelRatio(pixelRatio);
      renderer.shadowMap.enabled = profile.shadows;
      sun.castShadow = profile.shadows;
      renderer.shadowMap.needsUpdate = profile.shadows;
      if (sun.shadow.mapSize.x !== profile.shadowSize) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
      }
      camera.far = profile.farPlane;
      camera.updateProjectionMatrix();
      applyObjectQuality(terrain.group);
      applyObjectQuality(worldGroup);
      applyObjectQuality(npcGroup);
    };

    const cellSignature = (cell: Cell) => [cell.kind, cell.zone, cell.level, cell.service, cell.projectType, Math.floor(cell.progress * 12), Math.floor(cell.health / 10)].join("|");

    const syncCells = () => {
      const engine = engineRef.current;
      let layoutChanged = worldSeen === -1;
      const live = new Set<string>();
      engine.grid.flat().forEach((cell) => {
        if (cell.kind === "empty") return;
        live.add(cell.id);
        const signature = cellSignature(cell);
        if (cellSignatures.get(cell.id) === signature) return;
        const existing = cellObjects.get(cell.id);
        if (!existing || existing.userData.lotKind !== cell.kind) layoutChanged = true;
        if (existing) disposeObject(existing);
        const object = createCellObject(cell, engine);
        object.userData.lotKind = cell.kind;
        applyObjectQuality(object);
        worldGroup.add(object);
        cellObjects.set(cell.id, object);
        cellSignatures.set(cell.id, signature);
      });
      [...cellObjects.entries()].forEach(([id, object]) => {
        if (live.has(id)) return;
        layoutChanged = true;
        disposeObject(object);
        cellObjects.delete(id);
        cellSignatures.delete(id);
      });
      if (layoutChanged) terrain.syncPlanting();
      refreshAnimatedWorldObjects();
      worldSeen = engine.worldVersion;
    };

    const syncRoadReserves = () => {
      const engine = engineRef.current;
      const cells = [...engine.reservedRoadTargets()]
        .map((id) => engine.cellById(id))
        .filter((cell): cell is Cell => Boolean(cell && cell.kind === "empty"));
      const signature = cells.map((cell) => cell.id).sort().join("|");
      if (signature === reserveSignature) return;
      [...reserveGroup.children].forEach(disposeObject);
      reserveSignature = signature;
      cells.forEach((cell, index) => {
        const marker = new THREE.Group();
        marker.position.copy(worldPosition(cell.x, cell.z, 0.58));
        marker.name = "road-reserve-pulse";
        marker.userData.phase = index * 0.8;
        const wash = new THREE.Mesh(
          new THREE.PlaneGeometry(CELL_SIZE * 0.68, CELL_SIZE * 0.68),
          new THREE.MeshBasicMaterial({ color: 0x68c9c1, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
        );
        wash.rotation.x = -Math.PI / 2;
        marker.add(wash);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(CELL_SIZE * 0.24, CELL_SIZE * 0.29, 28),
          new THREE.MeshBasicMaterial({ color: 0xa5eee1, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.018;
        marker.add(ring);
        const stakeMaterial = new THREE.MeshStandardMaterial({ color: 0x6ec7bc, emissive: 0x4fa79f, emissiveIntensity: 0.28, roughness: 0.5 });
        for (const [x, z] of [[-0.72, -0.72], [0.72, 0.72]] as Array<[number, number]>) {
          addCylinder(marker, 0.025, 0.035, 0.38, 7, [x, 0.2, z], stakeMaterial);
          addBox(marker, [0.16, 0.08, 0.035], [x, 0.36, z], stakeMaterial, false);
        }
        reserveGroup.add(marker);
      });
    };

    const syncNPCs = (time: number) => {
      const engine = engineRef.current;
      const profile = GRAPHICS_PROFILES[activeQuality];
      const live = new Set(engine.npcs.map((npc) => npc.id));
      engine.npcs.forEach((npc, index) => {
        let object = npcObjects.get(npc.id);
        if (!object) {
          object = createNPCMesh(npc);
          applyObjectQuality(object);
          npcObjects.set(npc.id, object);
          npcGroup.add(object);
        }
        const rig = object.userData.rig as NPCRig;
        const walking = npc.path.length > 0 && (npc.status === "traveling" || npc.status === "responding");
        const working = npc.status === "working" || (npc.status === "responding" && !npc.path.length);
        const gait = Math.sin(time * 0.013 + index * 1.7);
        positionScratch.set((npc.x - GRID_MID) * CELL_SIZE, 0.55 + (walking ? Math.abs(gait) * 0.012 : Math.sin(time * 0.003 + index) * 0.006), (npc.z - GRID_MID) * CELL_SIZE);
        object.position.lerp(positionScratch, 0.42);
        if (rig.leftLeg) rig.leftLeg.rotation.x = walking ? gait * 0.72 : 0;
        if (rig.rightLeg) rig.rightLeg.rotation.x = walking ? -gait * 0.72 : 0;
        if (rig.leftArm) rig.leftArm.rotation.x = walking ? -gait * 0.58 : working ? -0.48 + Math.sin(time * 0.019 + index) * 0.35 : 0.04;
        if (rig.rightArm) rig.rightArm.rotation.x = walking ? gait * 0.58 : working ? -0.62 - Math.sin(time * 0.019 + index) * 0.35 : -0.04;
        if (rig.torso) rig.torso.rotation.z = walking ? gait * 0.035 : 0;
        if (rig.contact) rig.contact.scale.setScalar(walking ? 0.9 + Math.abs(gait) * 0.12 : 1);
        const marker = rig.marker;
        if (marker) {
          marker.visible = profile.showBadges && npc.status !== "idle" && npc.status !== "resting";
          if (marker.visible) {
            marker.rotation.y += 0.035;
            marker.position.y = 1.78 + Math.sin(time * 0.006 + index) * 0.08;
          }
        }
        const badge = rig.badge;
        if (badge) {
          badge.visible = profile.showBadges;
          if (badge.visible) {
            const badgeScale = 0.82 + (npc.status === "idle" || npc.status === "resting" ? 0 : (Math.sin(time * 0.005 + index) + 1) * 0.045);
            badge.scale.set(badgeScale, badgeScale, 1);
            badge.position.y = 2.02 + Math.sin(time * 0.004 + index) * 0.045;
          }
        }
        const halo = rig.halo;
        if (halo) {
          halo.visible = profile.showHalos;
          if (halo.visible) {
            halo.rotation.z = time * 0.0007 + index;
            if (halo.material instanceof THREE.MeshBasicMaterial) halo.material.opacity = working ? 0.62 : walking ? 0.48 : 0.28;
          }
        }
        if (profile.showParticles) {
          rig.sparks.forEach((child, sparkIndex) => {
            const phase = child.userData.phase ?? sparkIndex * 2;
            child.visible = working;
            child.position.set(
              Math.cos(time * 0.006 + phase) * 0.34,
              0.74 + ((time * 0.0018 + phase) % 1) * 0.68,
              Math.sin(time * 0.006 + phase) * 0.24,
            );
            child.rotation.x += 0.08;
            child.rotation.y += 0.06;
          });
        }
        const ring = rig.ring;
        if (ring) ring.visible = selectionRef.current?.kind === "npc" && selectionRef.current.id === npc.id;
        if (npc.path.length) {
          object.lookAt((npc.path[0].x - GRID_MID) * CELL_SIZE, object.position.y, (npc.path[0].z - GRID_MID) * CELL_SIZE);
        }
      });
      [...npcObjects.entries()].forEach(([id, object]) => {
        if (live.has(id)) return;
        disposeObject(object);
        npcObjects.delete(id);
      });
    };

    const syncRoute = () => {
      const selected = selectionRef.current;
      const npc = selected?.kind === "npc" ? engineRef.current.npcs.find((item) => item.id === selected.id) : null;
      const cell = selected?.kind === "cell" ? engineRef.current.cellById(selected.id) : null;
      const signature = npc
        ? `${npc.id}|${npc.path.map((point) => `${point.x}:${point.z}`).join(",")}`
        : cell
          ? `cell:${cell.id}|${cell.kind}|${cell.service}|${cell.projectService}`
          : "";
      if (signature === routeSignature) return;
      [...routeGroup.children].forEach(disposeObject);
      routeSignature = signature;

      if (cell) {
        const selectionRing = new THREE.Mesh(
          new THREE.RingGeometry(CELL_SIZE * 0.46, CELL_SIZE * 0.57, 40),
          new THREE.MeshBasicMaterial({
            color: 0xffe891,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
          }),
        );
        selectionRing.rotation.x = -Math.PI / 2;
        selectionRing.position.copy(worldPosition(cell.x, cell.z, 0.68));
        routeGroup.add(selectionRing);

        const service = cell.service ?? cell.projectService;
        if (service) {
          const coverageRing = new THREE.Mesh(
            new THREE.RingGeometry(CELL_SIZE * 2.2, CELL_SIZE * 2.26, 64),
            new THREE.MeshBasicMaterial({
              color: SERVICE_CONFIG[service].color,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.34,
              depthWrite: false,
            }),
          );
          coverageRing.rotation.x = -Math.PI / 2;
          coverageRing.position.copy(worldPosition(cell.x, cell.z, 0.58));
          routeGroup.add(coverageRing);
        }
        return;
      }

      if (!npc || !npc.path.length) return;
      const points = [worldPosition(npc.x, npc.z, 0.62), ...npc.path.map((point) => worldPosition(point.x, point.z, 0.62))];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineDashedMaterial({ color: ROLE_CONFIG[npc.role].taskColor, dashSize: 0.5, gapSize: 0.28, transparent: true, opacity: 0.82 });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      routeGroup.add(line);
    };

    const cityFrame = () => {
      const cells = engineRef.current.grid.flat().filter((cell) => cell.kind !== "empty");
      if (!cells.length) return { target: new THREE.Vector3(), extent: 24 };
      const minX = Math.min(...cells.map((cell) => cell.x));
      const maxX = Math.max(...cells.map((cell) => cell.x));
      const minZ = Math.min(...cells.map((cell) => cell.z));
      const maxZ = Math.max(...cells.map((cell) => cell.z));
      return {
        target: worldPosition((minX + maxX) / 2, (minZ + maxZ) / 2, 2.1),
        extent: Math.max(maxX - minX + 1, maxZ - minZ + 1) * CELL_SIZE,
      };
    };
    const resetCamera = () => {
      followNPC = null;
      const frame = cityFrame();
      const aspect = Math.max(0.5, camera.aspect);
      const distance = THREE.MathUtils.clamp((frame.extent * 1.24 + 13) / Math.min(1, aspect), 40, 245);
      controls.target.copy(frame.target);
      camera.position.copy(frame.target).add(new THREE.Vector3(distance * 0.65, distance * 0.44, distance * 0.70));
      controls.update();
    };
    const topView = () => {
      followNPC = null;
      const frame = cityFrame();
      const aspect = Math.max(0.55, host.clientWidth / Math.max(1, host.clientHeight));
      const height = THREE.MathUtils.clamp(Math.max(82, frame.extent * 1.16 / aspect), 82, 350);
      controls.target.copy(frame.target);
      camera.position.copy(frame.target).add(new THREE.Vector3(0.01, height, 0.01));
      controls.update();
    };
    const freeCamera = () => { followNPC = null; };
    const focusCell = (id: string) => {
      followNPC = null;
      const cell = engineRef.current.cellById(id);
      if (!cell) return;
      const target = worldPosition(cell.x, cell.z, 0.8);
      const offset = camera.position.clone().sub(controls.target).setLength(Math.min(42, camera.position.distanceTo(controls.target)));
      controls.target.copy(target);
      camera.position.copy(target.clone().add(offset));
    };
    const followNPCAction = (id: string) => {
      followNPC = id;
      const npc = engineRef.current.npcs.find((item) => item.id === id);
      if (npc) {
        const target = worldPosition(npc.x, npc.z, 0.76);
        controls.target.copy(target);
        camera.position.copy(target.clone().add(new THREE.Vector3(3.2, 2.35, 3.2)));
      }
    };
    apiRef.current = { resetCamera, topView, freeCamera, focusCell, followNPC: followNPCAction };

    const onPointerDown = (event: PointerEvent) => { pointerStart.x = event.clientX; pointerStart.y = event.clientY; };
    const onPointerUp = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets = [...cellObjects.values(), ...npcObjects.values()];
      const hit = raycaster.intersectObjects(targets, true)[0];
      if (!hit) { selectRef.current(null); return; }
      let object: THREE.Object3D | null = hit.object;
      while (object && !object.userData.selectionType) object = object.parent;
      if (object?.userData.selectionType === "npc") selectRef.current({ kind: "npc", id: object.userData.selectionId });
      else if (object?.userData.selectionType === "cell") selectRef.current({ kind: "cell", id: object.userData.selectionId });
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
          (event.target instanceof Element && event.target.closest("button, input, select, textarea, a, [contenteditable=true], [role=radio], [role=tab]")) ||
          document.querySelector("dialog[open], [role=dialog]:not([hidden])")) return;
      if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) {
        keys.add(event.key.toLowerCase());
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const clearKeys = () => keys.clear();
    window.addEventListener("blur", clearKeys);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      const profile = GRAPHICS_PROFILES[activeQuality];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio) * profile.resolutionScale);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const clock = new THREE.Clock();
    let frame = 0;
    let lastRenderedAt = 0;
    let nextRouteSyncAt = 0;
    let renderedFrames = 0;
    const animate = (time: number) => {
      if (qualityRef.current !== activeQuality) {
        activeQuality = qualityRef.current;
        applyGraphicsQuality();
        lastRenderedAt = 0;
      }
      const profile = GRAPHICS_PROFILES[activeQuality];
      const targetFps = engineRef.current.paused ? Math.min(15, profile.targetFps) : profile.targetFps;
      if (time - lastRenderedAt < 1000 / targetFps) {
        frame = requestAnimationFrame(animate);
        return;
      }
      lastRenderedAt = time;
      const dt = Math.min(clock.getDelta(), 0.06);
      const engine = engineRef.current;
      engine.update(dt);
      waterUniforms.uTime.value = time * (activeQuality === "low" ? 0.00055 : 0.001);
      const hour = engine.minute / 60;
      const daylight = THREE.MathUtils.clamp(Math.sin(((hour - 6) / 24) * Math.PI * 2) * 0.7 + 0.45, 0.08, 1);
      waterUniforms.uDay.value = daylight;
      sky.copy(skyNight).lerp(skyDay, daylight);
      waterUniforms.uSky.value.copy(sky);
      scene.background = sky;
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(sky);
      const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      sun.position.set(Math.cos(sunAngle) * 56, 14 + daylight * 54, Math.sin(sunAngle) * 38);
      sun.intensity = 0.35 + daylight * 3.1;
      renderer.toneMappingExposure = 0.64 + daylight * 0.48;

      if (terrainSeen !== engine.terrainVersion) {
        disposeObject(terrain.group);
        terrain = makeTerrain(engine);
        applyObjectQuality(terrain.group);
        scene.add(terrain.group);
        terrainSeen = engine.terrainVersion;
        cellObjects.forEach(disposeObject);
        cellObjects.clear();
        cellSignatures.clear();
        worldSeen = -1;
      }
      if (worldSeen !== engine.worldVersion) {
        syncCells();
        syncRoadReserves();
      }
      syncNPCs(time);
      if (time >= nextRouteSyncAt) {
        syncRoute();
        nextRouteSyncAt = time + (activeQuality === "low" ? 240 : 140);
      }

      if (activeQuality !== "low") animatedWorldObjects.forEach((object) => {
        if (object.name === "crane-boom") object.rotation.y = time * 0.00038;
        if (object.name === "crane-hook") object.position.y = -0.04 + Math.sin(time * 0.0014) * 0.08;
        if (object.name === "roller-drum") object.rotation.x = time * 0.005;
        if (object.name === "road-roller") object.position.x = (object.userData.baseX ?? 0) + Math.sin(time * 0.0012 + object.position.z) * 0.12;
        if (object.name === "construction-tarp") {
          object.rotation.z = Math.sin(time * 0.0024 + (object.userData.phase ?? 0)) * 0.018;
          object.scale.x = 1 + Math.sin(time * 0.003 + (object.userData.phase ?? 0)) * 0.018;
        }
        if (object.name === "dust-puff") {
          if (!object.visible) return;
          const phase = object.userData.phase ?? 0;
          object.position.y = (object.userData.baseY ?? 0.7) + (Math.sin(time * 0.0018 + phase) + 1) * 0.09;
          object.scale.setScalar(0.82 + (Math.sin(time * 0.0014 + phase) + 1) * 0.17);
          const mesh = object as THREE.Mesh;
          if (mesh.material instanceof THREE.MeshStandardMaterial) mesh.material.opacity = 0.12 + (Math.sin(time * 0.0018 + phase) + 1) * 0.07;
        }
        if (["window-lit", "street-lamp", "service-sign", "safety-beacon"].includes(object.name)) {
          const mesh = object as THREE.Mesh;
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            const base = object.name === "safety-beacon" ? 0.7 + Math.sin(time * 0.01) * 0.45 : 0.12;
            mesh.material.emissiveIntensity = base + (1 - daylight) * (object.name === "street-lamp" ? 2.4 : 1.15);
          }
        }
        if (object.name === "alert-ring") {
          const pulse = 1 + Math.sin(time * 0.006) * 0.08;
          object.scale.setScalar(pulse);
        }
      });
      if (activeQuality !== "low") reserveGroup.children.forEach((marker) => {
        const phase = marker.userData.phase ?? 0;
        const pulse = 1 + Math.sin(time * 0.0025 + phase) * 0.045;
        marker.scale.setScalar(pulse);
      });

      if (followNPC) {
        const npc = engine.npcs.find((item) => item.id === followNPC);
        if (npc) {
          targetScratch.set((npc.x - GRID_MID) * CELL_SIZE, 0.72, (npc.z - GRID_MID) * CELL_SIZE);
          deltaScratch.copy(targetScratch).sub(controls.target);
          controls.target.lerp(targetScratch, 0.12);
          camera.position.add(deltaScratch.multiplyScalar(0.12));
        }
      }

      if (keys.size) {
        followNPC = null;
        forwardScratch.copy(controls.target).sub(camera.position);
        forwardScratch.y = 0;
        forwardScratch.normalize();
        rightScratch.crossVectors(forwardScratch, upAxis).normalize();
        moveScratch.set(0, 0, 0);
        if (keys.has("w") || keys.has("arrowup")) moveScratch.add(forwardScratch);
        if (keys.has("s") || keys.has("arrowdown")) moveScratch.sub(forwardScratch);
        if (keys.has("d") || keys.has("arrowright")) moveScratch.add(rightScratch);
        if (keys.has("a") || keys.has("arrowleft")) moveScratch.sub(rightScratch);
        if (moveScratch.lengthSq()) {
          moveScratch.normalize().multiplyScalar(dt * 18);
          camera.position.add(moveScratch);
          controls.target.add(moveScratch);
        }
        const yaw = (keys.has("q") ? 1 : 0) - (keys.has("e") ? 1 : 0);
        if (yaw) {
          deltaScratch.copy(camera.position).sub(controls.target).applyAxisAngle(upAxis, yaw * dt * 0.9);
          camera.position.copy(targetScratch.copy(controls.target).add(deltaScratch));
        }
      }

      controls.update();
      renderedFrames++;
      if (profile.shadows && renderedFrames % 6 === 0) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (time - lastPulse > profile.uiPulseMs) {
        pulseRef.current();
        lastPulse = time;
      }
      frame = requestAnimationFrame(animate);
    };

    resetCamera();
    applyGraphicsQuality();
    syncCells();
    syncRoadReserves();
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      controls.dispose();
      renderer.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
        else mesh.material?.dispose();
      });
      host.removeChild(renderer.domElement);
      apiRef.current = null;
    };
  }, [engineRef]);

  return <div ref={hostRef} className="three-host" aria-label="Free-roam 3D view of Aurelia" />;
});
