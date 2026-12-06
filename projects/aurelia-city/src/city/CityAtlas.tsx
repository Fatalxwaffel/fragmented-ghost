"use client";

import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { GRID_SIZE, SERVICE_CONFIG, type Cell, type CityEngine, type CitySnapshot } from "./engine";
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

function mapCategory(cell: Cell) {
  if (cell.kind === "building") return cell.zone === "habitat" ? "habitat" : "work";
  return cell.kind;
}

function terrainPaths(grid: Cell[][]) {
  const paths = { land: "", shore: "" };
  for (let z = 0; z < GRID_SIZE; z++) {
    let x = 0;
    while (x < GRID_SIZE) {
      const start = x;
      const terrain = grid[x][z].terrain;
      while (x < GRID_SIZE && grid[x][z].terrain === terrain) x++;
      if (terrain !== "water") paths[terrain] += `M${start} ${z}h${x - start}v1H${start}Z`;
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
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [extent, setExtent] = useState<"island" | "district">("island");
  const [selection, setSelection] = useState<string | null>(null);
  const { grid, worldVersion } = engine;
  const terrain = useMemo(() => terrainPaths(grid), [grid]);
  const parcels = useMemo(() => {
    const places = grid.flat().filter((cell) => cell.kind !== "empty");
    return {
      groups: mapKey.map(([kind, label, color]) => ({
        kind, label, color,
        cells: places.filter((cell) => mapCategory(cell) === kind)
          .sort((a, b) => a.name.localeCompare(b.name) || a.x - b.x || a.z - b.z),
      })),
      bounds: districtBounds(places),
      first: places.find((cell) => cell.service === "civic") ?? places[0],
    };
  }, [grid, worldVersion]);
  const current = engine.cellById(selection);
  const place = current && current.kind !== "empty" ? current : parcels.first;
  const service = place?.service ? SERVICE_CONFIG[place.service] : null;
  const category = parcels.groups.find((group) => place && group.kind === mapCategory(place));
  const mapSize = extent === "island" ? GRID_SIZE + 2 : Number(parcels.bounds.split(" ")[2]);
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
    const cell = engine.cell(Math.floor(point.x), Math.floor(point.y));
    if (cell && cell.kind !== "empty") setSelection(cell.id);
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
            role="img" aria-label="Live city map. Choose a parcel on the map or use the place index." onClick={selectFromMap}>
            <defs>
              <pattern id={`${prefix}-sea`} patternUnits="userSpaceOnUse" width="3.8" height="2.6">
                <path d="M.2.8h.75m1.4 1h.44" fill="none" stroke="#73a8ae" strokeWidth=".09" />
              </pattern>
              <pattern id={`${prefix}-grid`} patternUnits="userSpaceOnUse" width="4" height="4">
                <path d="M0 4V0h4" fill="none" stroke="#60775d" strokeOpacity=".24" strokeWidth=".07" />
              </pattern>
            </defs>
            <rect x="-1" y="-1" width={GRID_SIZE + 2} height={GRID_SIZE + 2} fill="#bad9d9" />
            <rect x="-1" y="-1" width={GRID_SIZE + 2} height={GRID_SIZE + 2} fill={`url(#${prefix}-sea)`} />
            <path d={terrain.shore} fill="#ecdcb1" />
            <path d={terrain.land} fill="#d5dfbb" />
            <path d={terrain.land} fill={`url(#${prefix}-grid)`} />
            {parcels.groups.map(({ kind, color, cells }) => <g key={kind} fill={color}>
              {cells.map((cell) => {
                if (kind === "road") {
                  const east = engine.cell(cell.x + 1, cell.z)?.kind === "road";
                  const south = engine.cell(cell.x, cell.z + 1)?.kind === "road";
                  return <g key={cell.id} transform={`translate(${cell.x} ${cell.z})`}>
                    <rect x=".28" y=".28" width={east ? 1.44 : .44} height=".44" />
                    {south && <rect x=".28" y=".28" width=".44" height="1.44" />}
                  </g>;
                }
                return <g key={cell.id} transform={`translate(${cell.x} ${cell.z})`} className="atlas-parcel">
                  {kind === "park" ? <circle cx=".5" cy=".5" r=".43" /> :
                    <rect x=".08" y=".08" width=".84" height=".84" rx={kind === "service" ? .23 : .05} />}
                  {kind === "service" && <path d="M.5.23v.54M.23.5h.54" stroke="white" strokeWidth=".1" />}
                  {kind === "construction" && <path d="m.16.65.5-.5m-.3.7.5-.5" stroke="#fff1bd" strokeWidth=".09" />}
                </g>;
              })}
            </g>)}
            {place && <g transform={`translate(${place.x + .5} ${place.z + .5})`} pointerEvents="none" fill="none">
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
          <label htmlFor={`${prefix}-places`}>Place index</label>
          <select id={`${prefix}-places`} value={place?.id ?? ""} onChange={(event) => setSelection(event.target.value)}>
            {parcels.groups.filter((group) => group.cells.length).map(({ label, cells }) => <optgroup key={label} label={label}>
              {cells.map((cell) => <option key={cell.id} value={cell.id}>{cell.name} · {cell.x}, {cell.z}</option>)}
            </optgroup>)}
          </select>
          {place && <div className="atlas-fact">
            <p className="atlas-coords">Parcel {place.x}, {place.z}</p>
            <h3>{place.name}</h3>
            <p className="atlas-type">{service?.short ?? (place.kind === "construction" ? `${Math.round(place.progress * 100)}% built` : category?.label)}</p>
            <button className="atlas-locate" type="button" onClick={() => { onClose(); onSelectCell(place.id); }}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="5.5" /><path d="M10 1v5m0 8v5M1 10h5m8 0h5" /></svg>Locate in 3D
            </button>
          </div>}
          <div className="atlas-legend"><h3>Map key</h3><ul>{mapKey.map(([kind, label, color]) => <li key={kind}>
            <i aria-hidden="true" className={`atlas-swatch-${kind}`} style={{ backgroundColor: color }} />{label}
          </li>)}</ul></div>
        </aside>
      </div>
    </dialog>
  );
}
