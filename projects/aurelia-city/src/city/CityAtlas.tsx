"use client";

import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { mapPoint, frontage, GRID_SIZE, SERVICE_CONFIG, type Cell, type CityEngine, type CitySnapshot } from "./engine";
import "./atlas.css";

type AtlasProps = {
  engine: CityEngine;
  snapshot: CitySnapshot;
  onSelectCell: (id: string) => void;
  onClose: () => void;
};

const mapKey = [
  ["service", "Civic services", "#19655b"],
  ["habitat", "Housing", "#c46c58"],
  ["work", "Workplaces", "#806394"],
  ["park", "Gardens", "#6a8f48"],
  ["construction", "Construction", "#bf882f"],
  ["road", "Streets", "#50665c"],
] as const;

type MapCategory = (typeof mapKey)[number][0];

function mapCategory(cell: Cell) {
  if (cell.kind === "building") return cell.zone === "habitat" ? "habitat" : "work";
  return cell.kind;
}

function terrainPaths(engine: CityEngine, seed:number) {
  const coord=(x:number,z:number)=>{
    const p=mapPoint(x-.5,z-.5,seed);
    return (p.x+.5).toFixed(2)+","+(p.z+.5).toFixed(2);
  };
  const paths = { land: "", shore: "" };
  for (let z = 0; z < GRID_SIZE; z++) {
    let x = 0;
    while (x < GRID_SIZE) {
      const start = x;
      const terrain = engine.terrainAt(x,z);
      while (x < GRID_SIZE && engine.terrainAt(x,z) === terrain) x++;
      if(terrain!=="water"){
        const loop:string[]=[];
        for(let i=start;i<=x;i++)loop.push(coord(i,z));
        for(let i=x;i>=start;i--)loop.push(coord(i,z+1));
        paths[terrain]+="M"+loop.join("L")+"Z";
      }
    }
  }
  return paths;
}

function districtBounds(places: Cell[]) {
  if (!places.length) return `0 0 ${GRID_SIZE} ${GRID_SIZE}`;
  const xs = places.map((cell) => cell.x);
  const zs = places.map((cell) => cell.z);
  const left = Math.min(...xs), right = Math.max(...xs) + 1;
  const top = Math.min(...zs), bottom = Math.max(...zs) + 1;
  const size = Math.min(GRID_SIZE, Math.max(15, right - left + 6, bottom - top + 6));
  const clamp = (origin: number) => Math.max(0, Math.min(GRID_SIZE - size, origin));
  return `${clamp((left + right - size) / 2)} ${clamp((top + bottom - size) / 2)} ${size} ${size}`;
}

export function CityAtlas({ engine, snapshot, onClose, onSelectCell }: AtlasProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [extent, setExtent] = useState<"island" | "district">("island");
  const [filter, setFilter] = useState<MapCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<string | null>(null);
  const { terrainVersion, worldVersion } = engine;
  const terrain = useMemo(() => terrainPaths(engine,engine.seed), [terrainVersion,engine]);
  const parcels = useMemo(() => {
    const places = engine.parcels.filter((cell) => cell.kind !== "empty");
    return {
      groups: mapKey.map(([kind, label, color]) => ({
        kind, label, color,
        cells: places.filter((cell) => mapCategory(cell) === kind)
          .sort((a, b) => a.name.localeCompare(b.name) || a.x - b.x || a.z - b.z),
      })),
      bounds: districtBounds(places),
      founder: places.find((cell) => cell.service === "civic"),
    };
  }, [engine, worldVersion]);
  const search = query.trim().toLowerCase();
  const filtered = filter !== "all" || Boolean(search);
  const matches = useMemo(() => {
    const coordinates = /^(\d+)(?:\s*[, :]\s*)(\d+)$/.exec(search);
    const terms = search ? search.split(/\s+/) : [];
    const groups = parcels.groups.filter(({ kind }) => filter === "all" || filter === kind)
      .map(({ kind, label, cells }) => ({
        kind, label, cells: cells.filter((cell) => {
          if (coordinates) return Math.round(cell.x) === Number(coordinates[1]) && Math.round(cell.z) === Number(coordinates[2]);
          const service = cell.service ?? cell.projectService;
          const description = `${cell.name} ${label} ${service ? SERVICE_CONFIG[service].short : ""} ${cell.x}, ${cell.z}`.toLowerCase();
          return terms.every((term) => description.includes(term));
        }),
      })).filter(({ cells }) => cells.length > 0);
    const places = groups.flatMap(({ cells }) => cells);
    return { groups, places, ids: new Set(places.map((cell) => cell.id)) };
  }, [filter, parcels.groups, search]);
  const current = selection && matches.ids.has(selection) ? engine.cellById(selection) : null;
  const founder = parcels.founder;
  const place = current ?? (founder && matches.ids.has(founder.id) ? founder : matches.places[0]);
  const service = place?.service ? SERVICE_CONFIG[place.service] : null;
  const category = place && mapKey.find(([kind]) => kind === mapCategory(place));
  const mapSize = extent === "island" ? GRID_SIZE + 2 : Number(parcels.bounds.split(" ")[2]);
  const location=(c:Cell)=>c.kind==="road"?mapPoint(c.x,c.z,engine.seed):frontage(c,engine);
  const xy=(c:{x:number;z:number})=>[c.x+.5,c.z+.5].join(",");
  const project=(c:{x:number;z:number})=>xy(mapPoint(c.x,c.z,engine.seed));
  const scaleWidth = 500 / mapSize;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  function selectFromMap(event: MouseEvent<SVGSVGElement>) {
    const transform = event.currentTarget.getScreenCTM();
    if (!transform) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    let best=.94;
    let selected:Cell|undefined;
    for(const c of matches.places){
      const p=location(c);
      const d=Math.hypot(p.x+.5-point.x,p.z+.5-point.y);
      if(d<best){best=d;selected=c;}
    }
    if(selected)setSelection(selected.id);
  }

  function dismissBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }

  return (
    <dialog ref={dialogRef} className="city-atlas" aria-labelledby={`${prefix}-title`}
      onClick={dismissBackdrop} onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="atlas-heading">
        <div><p>Aurelia · Day {snapshot.day}</p><h2 id={`${prefix}-title`}>City atlas</h2></div>
        <button type="button" className="atlas-close" aria-label="Close city atlas" onClick={onClose}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      <div className="atlas-body">
        <div className={`atlas-map atlas-map--${extent}`}>
          <svg className="atlas-drawing" viewBox={extent === "island" ? `-1 -1 ${GRID_SIZE + 2} ${GRID_SIZE + 2}` : parcels.bounds}
            role="img" aria-label="Live city map with matching places highlighted. Use the place index to select by keyboard." onClick={selectFromMap}>
            <defs>
              <pattern id={`${prefix}-sea`} patternUnits="userSpaceOnUse" width="3.8" height="2.6">
                <path d="M.2.8h.75m1.4 1h.44" fill="none" stroke="#73a8ae" strokeWidth=".09" />
              </pattern>
            </defs>
            <rect x="-1" y="-1" width={GRID_SIZE + 2} height={GRID_SIZE + 2} fill="#bad9d9" />
            <rect x="-1" y="-1" width={GRID_SIZE + 2} height={GRID_SIZE + 2} fill={`url(#${prefix}-sea)`} />
            <path d={terrain.shore} fill="#ecdcb1" />
            <path d={terrain.land} fill="#d5dfbb" />

            {engine.routes.map((route,i) => route.open && <g key={i} opacity={filtered && !route.nodes.some(n=>matches.ids.has(n.id)) ? .25 : 1}>
              {[route.junction,route.second].map(j=>{
                if(!j)return null;
                const c=route.nodes[j.center];
                return <g key={c.id} stroke="#ba5732" strokeWidth=".33" fill="none">
                  {[-1,1].flatMap(side=>[-1,1].map(dir=>
                    <path key={side+":"+dir} d={`M${project({x:c.x+j.dx*side*2.4,z:c.z+j.dz*side*2.4})} Q${project({x:c.x+j.dx*side,z:c.z+j.dz*side})} ${project(route.nodes[j.center+dir*4])}`} />
                  ))}
                </g>;
              })}
              <polyline points={route.points.map(project).join(" ")}
                stroke={route.highway ? "#ba5732" : "#45605b"} strokeWidth={route.highway ? 1.25 : .68} fill="none" strokeLinecap="round"/>
              <polyline points={route.points.map(project).join(" ")}
                stroke="#fff1cb" strokeDasharray={route.highway ? undefined : ".4 .45"} strokeWidth=".1" fill="none"/>
            </g>)}
            {parcels.groups.map(({ kind, color, cells }) => <g key={kind} fill={color}>
              {cells.map((cell) => {
                const parcelClass = matches.ids.has(cell.id) ? "atlas-parcel" : "atlas-parcel is-muted";
                if (kind === "road") {
                  if (cell.route !== undefined) return null;
                  const d=engine.neighbors(cell).filter(n=>n.kind==="road").map(n=>"M"+project(cell)+"L"+project(n)).join("");
                  return <path key={cell.id} d={d} className={parcelClass} stroke={color} fill="none" strokeWidth=".46" strokeLinecap="round"/>;
                }
                const lot=frontage(cell,engine);
                return <g key={cell.id} transform={`translate(${xy(lot)}) rotate(${-lot.yaw*180/Math.PI}) scale(${lot.scale}) translate(-.5 -.5)`} className={parcelClass}>
                  {kind === "park" ? <circle cx=".5" cy=".5" r=".43" /> :
                    <rect x=".08" y=".08" width=".84" height=".84" rx={kind === "service" ? .23 : .05} />}
                  {kind === "service" && <path d="M.5.23v.54M.23.5h.54" stroke="white" strokeWidth=".1" />}
                  {kind === "construction" && <path d="m.16.65.5-.5m-.3.7.5-.5" stroke="#fff1bd" strokeWidth=".09" />}
                </g>;
              })}
            </g>)}
            {engine.activeDrivers().map(n=><circle key={n.id} cx={n.x+.5} cy={n.z+.5} r=".24" fill="#fec558" stroke="#56391e" strokeWidth=".076"/>)}
            {place && <g transform={`translate(${xy(location(place))})`} pointerEvents="none" fill="none">
              <circle r=".95" stroke="#fcf9ee" strokeWidth=".34" /><circle r=".95" stroke="#a23e29" strokeWidth=".15" />
            </g>}
          </svg>
          <div className="atlas-extents" role="group" aria-label="Map extent">
            {(["island", "district"] as const).map((view) => <button key={view} type="button"
              aria-pressed={extent === view} onClick={() => setExtent(view)}>{view === "island" ? "Island" : "District"}</button>)}
          </div>
          <span className="atlas-north" aria-label="North is up">N<svg viewBox="0 0 12 18" aria-hidden="true"><path d="M6 1 11 17 6 13 1 17Z" /></svg></span>
          <div className="atlas-scale" style={{ width: `${scaleWidth}%` }} aria-hidden="true"><span>5 plots</span><i /></div>
        </div>
        <aside className="atlas-index">
          <div className="atlas-lookup">
            <label htmlFor={`${prefix}-search`}>Find a place</label>
            <input ref={searchRef} id={`${prefix}-search`} type="search" placeholder="Name or coordinates" value={query}
              onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
          </div>
          <div className="atlas-legend" role="group" aria-labelledby={`${prefix}-key`}>
            <div className="atlas-legend-head">
              <h3 id={`${prefix}-key`}>Map key</h3>
              <button className="atlas-all-types" type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All types</button>
            </div>
            <ul>{mapKey.map(([kind, label, color]) => <li key={kind}>
              <button type="button" aria-pressed={filter === kind} onClick={() => setFilter(filter === kind ? "all" : kind)}>
                <i aria-hidden="true" className={`atlas-swatch-${kind}`} style={{ backgroundColor: color }} />{label}
              </button>
            </li>)}</ul>
          </div>
          <div className="atlas-results">
            <div className="atlas-results-head">
              <label htmlFor={`${prefix}-places`}>Place index</label>
              <p role="status">{matches.places.length} {matches.places.length === 1 ? "place" : "places"}</p>
            </div>
            <select id={`${prefix}-places`} value={place?.id ?? ""} onChange={(event) => setSelection(event.target.value)} disabled={!place}>
              {!place && <option value="">No matching places</option>}
              {matches.groups.map(({ label, cells }) => <optgroup key={label} label={label}>
                {cells.map((cell) => <option key={cell.id} value={cell.id}>{cell.name} · {Math.round(cell.x)}, {Math.round(cell.z)}</option>)}
              </optgroup>)}
            </select>
          </div>
          {place && <div className="atlas-fact">
            <p className="atlas-coords">{place.access ? engine.cellById(place.access)?.name : place.name} · {Math.round(place.x)}, {Math.round(place.z)}</p>
            <h3>{place.name}</h3>
            <p className="atlas-type">{service?.short ?? (place.kind === "construction" ? `${Math.round(place.progress * 100)}% built` : category?.[1])}</p>
            <button className="atlas-locate" type="button" onClick={() => { onClose(); onSelectCell(place.id); }}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="5.5" /><path d="M10 1v5m0 8v5M1 10h5m8 0h5" /></svg>Locate in 3D
            </button>
          </div>}
          {!place && filtered && <button className="atlas-clear" type="button" onClick={() => { setFilter("all"); setQuery(""); searchRef.current?.focus(); }}>Clear filters</button>}
        </aside>
      </div>
    </dialog>
  );
}
