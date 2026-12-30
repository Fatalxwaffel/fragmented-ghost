"use client";

import { useEffect, useRef, useState } from "react";
import { CityScene, type CitySceneHandle, type GraphicsQuality, type SceneSelection } from "./city/CityScene";
import { CityAtlas } from "./city/CityAtlas";
import { CityIcon as Icon } from "./city/CityIcon";
import { CITY_SAVE_KEY, CityEngine, DIRECTIVES, ROLE_CONFIG, SERVICE_CONFIG, type Directive, type NPC } from "./city/engine";

type Panel = "Plan" | "People" | "Activity";
const PANELS = ["Plan", "People", "Activity"] as const;
const PANEL_ICONS = { Plan: "plan", People: "people", Activity: "activity" } as const;
const PHASES = ["Founding settlement", "Garden village", "Connected district", "Living borough", "Aurelia city", "Regional capital", "Growing metropolis", "Complete metropolis"];
const GRAPHICS_KEY = "aurelia-graphics-quality";
const AUTO_KEY = CITY_SAVE_KEY + "-autosave";
const QUALITIES = ["low", "medium", "high"] as const;
const QUALITY_DETAILS = { low: "30 FPS · reduced resolution", medium: "45 FPS · sharper detail and resident badges", high: "60 FPS · full detail, shadows and effects" };
const clock = (minute: number) => [Math.floor(minute / 60) % 24, Math.floor(minute % 60)].map((part) => String(part).padStart(2, "0")).join(":");
const statusText: Record<NPC["status"], string> = { traveling: "On the way", responding: "Responding", working: "Working", resting: "Between tasks", idle: "Ready" };
const working = (npc: NPC) => ["working", "responding", "traveling"].includes(npc.status);

function Meter({ value, color }: { value: number; color?: string }) {
  return <span className="meter" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(value, 100)) + "%", background: color }} /></span>;
}

export default function Home() {
  const engineRef = useRef<CityEngine>(null!);
  if (!engineRef.current) engineRef.current = new CityEngine();
  const engine = engineRef.current;
  const scene = useRef<CitySceneHandle>(null);
  const [snapshot, setSnapshot] = useState(() => engine.computeMetrics());
  const [selection, setSelection] = useState<SceneSelection>(null);
  const [panel, setPanel] = useState<Panel>("Plan");
  const [drawer, setDrawer] = useState(false);
  const [plannerHidden, setPlannerHidden] = useState(false);
  const [atlas, setAtlas] = useState(false);
  const [settings, setSettings] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [quality, setQuality] = useState<GraphicsQuality>("low");
  const [notice, setNotice] = useState("");
  const [driversOnly,setDriversOnly]=useState(false);
  const [peopleFilter, setPeopleFilter] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutosave = useRef(0);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const panelScroll = useRef<HTMLDivElement>(null);
  const plannerNav = useRef<HTMLElement>(null);
  const plannerButton = useRef<HTMLButtonElement>(null);

  function announce(message: string) {
    if (timer.current) clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(""), 3300);
  }

  useEffect(() => {
    try {
      const savedQuality = localStorage.getItem(GRAPHICS_KEY);
      if (savedQuality === "balanced") setQuality("medium");
      else if (savedQuality === "ultra") setQuality("high");
      else if (QUALITIES.some((level) => level === savedQuality)) setQuality(savedQuality as GraphicsQuality);
      else if (matchMedia("(min-width: 900px) and (pointer: fine)").matches) setQuality("medium");
      const raw = localStorage.getItem(AUTO_KEY) || localStorage.getItem(CITY_SAVE_KEY);
      if (raw) {
        engine.restore(raw);
        lastAutosave.current = engine.cycle;
        setSnapshot(engine.computeMetrics());
        scene.current?.resetCamera();
      } else {
        engine.reset();
        setSnapshot(engine.computeMetrics());
        scene.current?.resetCamera();
        localStorage.setItem(AUTO_KEY, engine.serialize());
      }
    } catch { announce("Device storage unavailable or the saved city could not be loaded."); }
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [engine]);

  useEffect(() => {
    if (settings) settingsDialog.current?.showModal();
  }, [settings]);

  function openPanel(next: Panel) {
    setPanel(next);
    panelScroll.current?.scrollTo(0, 0);
  }

  function setPlannerVisible(visible: boolean) {
    if (matchMedia("(max-width: 850px)").matches) setDrawer(visible);
    else setPlannerHidden(!visible);
    requestAnimationFrame(() => {
      if (visible) plannerNav.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
      else plannerButton.current?.focus();
    });
  }

  function save(key: string) {
    try { localStorage.setItem(key, engine.serialize()); return true; }
    catch { announce("City could not be saved. Check available browser storage."); return false; }
  }

  function onPulse() {
    setSnapshot(engine.computeMetrics());
    if (engine.cycle >= lastAutosave.current + 30) {
      lastAutosave.current = engine.cycle;
      save(AUTO_KEY);
    }
  }

  function selectPlace(id: string) {
    setSelection({ kind: "cell", id });
    setDrawer(false);
    setAtlas(false);
    scene.current?.focusCell(id);
  }

  function selectPerson(id: string) {
    setSelection({ kind: "npc", id });
    setDrawer(false);
    scene.current?.followNPC(id);
  }

  function closeInspector() { setSelection(null); scene.current?.freeCamera(); }
  function closeSettings() { settingsDialog.current?.close(); }
  function changeQuality(next: GraphicsQuality) {
    setQuality(next);
    try { localStorage.setItem(GRAPHICS_KEY, next); }
    catch { announce("Graphics updated for this session."); }
  }

  function restoreCity() {
    try {
      const raw = localStorage.getItem(CITY_SAVE_KEY) || localStorage.getItem(AUTO_KEY);
      if (!raw) { announce("There is no saved city on this device yet."); return; }
      engine.restore(raw);
      lastAutosave.current = engine.cycle;
      closeInspector();
      scene.current?.resetCamera();
      setSnapshot(engine.computeMetrics());
      save(AUTO_KEY);
      closeSettings();
      announce("Saved city restored.");
    } catch { announce("The saved city could not be restored."); }
  }

  function newCity() {
    engine.reset();
    lastAutosave.current = 0;
    closeInspector();
    scene.current?.resetCamera();
    setSnapshot(engine.computeMetrics());
    save(AUTO_KEY);
    closeSettings();
    announce("A new settlement has been founded.");
  }

  const phase = Math.max(0, PHASES.indexOf(snapshot.phase));
  const nextPhase = PHASES[phase + 1];
  const projects = engine.activeProjects();
  const cell = selection?.kind === "cell" ? engine.cellById(selection.id) : null;
  const person = selection?.kind === "npc" ? engine.npcs.find((resident) => resident.id === selection.id) : null;
  const districts = snapshot.servicesStatus.filter((service) => service.online).length;
  const filteredPeople = panel === "People" ? [...engine.npcs].filter((resident) =>
    (!driversOnly||resident.life?.goal) && (resident.name + " " + ROLE_CONFIG[resident.role].label + " " + resident.taskLabel).toLowerCase().includes(peopleFilter.trim().toLowerCase())
  ).sort((a, b) => Number(!!b.life?.goal)-Number(!!a.life?.goal) || Number(working(b)) - Number(working(a)) || a.name.localeCompare(b.name)) : [];
  const vitals = [{ label: "Power", value: snapshot.power, color: "#bc892a" }, { label: "Water", value: snapshot.water, color: "#4b929e" }, { label: "Ecology", value: snapshot.ecology, color: "#608361" }];

  return (
    <main className="city-shell">
      <header className="masthead">
        <div className="wordmark"><img src="/favicon.svg" alt="" /><h1>Aurelia</h1><span>Living City</span></div>
        <dl className="city-metrics">
          <div><dt>Residents</dt><dd>{snapshot.population.toLocaleString("en-US")}</dd></div>
          <div><dt>Buildings</dt><dd>{snapshot.buildings}</dd></div>
          <div><dt>Services</dt><dd>{districts}<small> / {snapshot.servicesStatus.length}</small></dd></div>
          <div><dt>Wellbeing</dt><dd>{snapshot.happiness}<small>%</small></dd></div>
        </dl>
        <button className="settings-button" aria-label="City settings" title="City settings" onClick={() => setSettings(true)}><Icon name="settings"/></button>
      </header>

      <div className="workspace">
        <aside id="city-controls" className={`control-rail ${drawer ? "is-open" : ""} ${plannerHidden ? "is-collapsed" : ""}`} aria-label="City controls"
          onKeyDown={(event) => { if (event.key === "Escape") setPlannerVisible(false); }}>
          <nav ref={plannerNav} className="rail-nav" aria-label="City panels">
            {PANELS.map((name) => <button key={name} aria-pressed={panel === name} onClick={() => openPanel(name)}><Icon name={PANEL_ICONS[name]}/>{name}</button>)}
            <button className="drawer-close" onClick={() => setPlannerVisible(false)} aria-label="Hide city controls" title="Hide city controls"><Icon name="close"/></button>
          </nav>
          <div className="rail-scroll" ref={panelScroll}>
            <h2 className="rail-title">{panel === "Plan" ? "City planner" : panel === "People" ? "City residents" : "City activity"}</h2>
            {panel === "Plan" && <>
              <section className="rail-section first">
                <h3 className="section-label">Growth directive</h3>
                <div className="directives" role="group" aria-label="Growth directive">
                  {(Object.keys(DIRECTIVES) as Directive[]).map((key) => <button key={key} aria-pressed={snapshot.directive === key} className={`directive ${key}`} onClick={() => { engine.setDirective(key); setSnapshot(engine.computeMetrics()); }}>
                    <span className="directive-icon"><Icon name={key}/></span><span><strong>{DIRECTIVES[key].label}</strong><small>{DIRECTIVES[key].detail}</small></span><span className="choice-mark">{snapshot.directive === key && <Icon name="check"/>}</span>
                  </button>)}
                </div>
              </section>
              <section className="rail-section">
                <div className="section-line"><h3>Build queue</h3><span className="count">{projects.length}</span></div>
                {projects.length ? projects.map((project) => <button className="project-row" key={project.id} onClick={() => selectPlace(project.id)}>
                  <span className="project-glyph"><Icon name="project"/></span><span><strong>{project.name}</strong><Meter value={project.progress}/></span><b>{project.progress}%</b>
                </button>) : <p className="section-note">AURA is surveying sites for the next project.</p>}
              </section>
              <section className="rail-section">
                <div className="section-line"><h3>City services</h3><span className="secondary">{districts}/{snapshot.servicesStatus.length} online</span></div>
                {snapshot.servicesStatus.map((service) => {
                  const locked = snapshot.population < service.unlockPopulation;
                  const active = service.online > 0 || service.planned > 0;
                  return <button className="service-row" key={service.type} disabled={!active} onClick={() => {
                    const found = engine.parcels.find((lot) => lot.service === service.type || lot.projectService === service.type);
                    if (found) selectPlace(found.id);
                  }}><i style={{ background: active ? service.color : "#bcc1b4" }}/><span><strong>{service.label}</strong><small>{service.online ? service.coverage + "% coverage" : service.planned ? "Under construction" : locked ? "Unlocks at " + service.unlockPopulation + " residents" : "Ready for construction"}</small></span>{active && <Icon name="chevron"/>}</button>;
                })}
              </section>
            </>}
            {panel === "People" && <>
              <div className="drive-filter"><button aria-pressed={!driversOnly} onClick={()=>setDriversOnly(false)}>Everyone · {snapshot.npcs}</button><button aria-pressed={driversOnly} onClick={()=>setDriversOnly(true)}>Driving · {engine.activeDrivers().length}</button></div>
              <p className="panel-summary">Select a resident or a moving car to follow the trip.</p>
              <label className="search-label">Find a resident<input type="search" placeholder="Search name or role" value={peopleFilter} onChange={(event) => setPeopleFilter(event.target.value)}/></label>
              <div className="resident-list">{filteredPeople.map((resident) => <button key={resident.id} className="resident-row" onClick={() => selectPerson(resident.id)}>
                <span className="avatar" style={{ borderColor: ROLE_CONFIG[resident.role].color }}>{resident.name.slice(0, 1)}</span><span><strong>{resident.name}</strong><small>{resident.life?resident.taskLabel:ROLE_CONFIG[resident.role].label+" · "+statusText[resident.status]}</small></span><Icon name="focus"/>
              </button>)}{!filteredPeople.length && <p className="section-note">{driversOnly&&!peopleFilter?"No one is driving right now. Check again during commuting hours.":"No residents match that search."}</p>}</div>
            </>}
            {panel === "Activity" && <>
              <section className="rail-section first"><h3 className="section-label">Service tests</h3><div className="incident-tools">{([["outage", "Grid outage"], ["medical", "Medical call"], ["fire", "Building fire"]] as const).map(([type,label]) => <button key={type} disabled={engine.incident.type !== "none"} onClick={() => { engine.triggerIncident(type); setSnapshot(engine.computeMetrics()); }}>{label}</button>)}</div></section>
              <section className="rail-section"><div className="section-line"><h3>City journal</h3><Icon name="activity"/></div><ol className="journal">{engine.events.map((event) => <li className={event.tone} key={event.id}><p>{event.message}</p><small>Cycle {event.cycle}</small></li>)}</ol></section>
            </>}
          </div>
          <section className="vitals"><h3 className="section-label">City vitals</h3><div>{vitals.map((item) => <div key={item.label}><span>{item.label}</span><b>{item.value}%</b><Meter value={item.value} color={item.color}/></div>)}</div></section>
        </aside>

        <section className="map-workspace" aria-label="City view and simulation clock">
          <div className="map-window">
            <CityScene ref={scene} engineRef={engineRef} selection={selection} onSelect={setSelection} onPulse={onPulse} graphicsQuality={quality}/>
            <div className="map-head">
              <div className="phase-card">
                <div className="phase-index">Settlement phase <span aria-label={`Phase ${phase + 1} of ${PHASES.length}`}>{phase + 1} / {PHASES.length}</span></div>
                <h2>{snapshot.phase}</h2>
                <div className="phase-track" aria-hidden="true">{PHASES.map((name, i) => <i className={i < phase ? "reached" : i === phase ? "current" : ""} key={name}/>)}</div>
                {nextPhase && <p className="phase-next"><span>Up next</span> {nextPhase}</p>}
              </div>
              <button className="atlas-launch" onClick={() => setAtlas(true)}><Icon name="plan"/> City atlas</button>
            </div>
            {(cell || person) && <section className="inspector" aria-label="Selection details">
              <div className="inspect-header"><span className="section-label">{person ? "Resident" : "Place"} inspector</span><button aria-label="Close inspector" onClick={closeInspector}><Icon name="close"/></button></div>
              <h2>{person?.name || cell?.name}</h2>
              {person?.life && <>
                <p className="driver-state">{person.taskLabel}</p>
                <ol className="itinerary">
                  {([["home","Home",person.homeId],["work","Work",person.workplaceId],["shop","Shopping",person.life.shop]] as const).map(([key,label,id])=>
                    <li key={key} className={(person.life!.goal??person.life!.stage)===key?"current":""}>
                      <span>{label}</span><strong>{engine.cellById(id)?.name??"Awaiting a shop"}</strong>
                    </li>)}
                </ol>
                <div className="trip-info">{person.life.goal?"Driving to "+(person.life.goal==="shop"?"the shop":person.life.goal):"Next departure "+clock(person.life.next)} · {person.life.trips} {person.life.trips===1?"trip":"trips"}</div>
                <button className="inspect-focus" onClick={()=>scene.current?.followNPC(person.id)}><Icon name="focus"/>Follow {person.name.split(" ")[0]}</button>
              </>}
              {person && !person.life && <><p>{ROLE_CONFIG[person.role].label} · {statusText[person.status]}</p><div className="inspect-task">{person.taskLabel}</div><dl className="inspect-data"><div><dt>Experience</dt><dd>Level {person.experience + 1}</dd></div><div><dt>Route</dt><dd>{person.path.length} stops</dd></div></dl><button className="inspect-focus" onClick={() => scene.current?.followNPC(person.id)}><Icon name="focus"/>Follow {person.name.split(" ")[0]}</button></>}
              {cell && <><p>{cell.service ? SERVICE_CONFIG[cell.service].short : [cell.kind, cell.zone === "none" ? "" : cell.zone].filter(Boolean).join(" · ")}</p><dl className="inspect-data">{[["Health", Math.round(cell.health) + "%"], ["Level", Math.max(1, cell.level)], ["Residents", cell.residents], ["Jobs", cell.jobs]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{cell.kind === "construction" && <div className="inspect-task">{Math.round(cell.progress * 100)}% built<Meter value={cell.progress * 100}/></div>}<button className="inspect-focus" onClick={() => scene.current?.focusCell(cell.id)}><Icon name="focus"/>Focus camera</button></>}
            </section>}
            {engine.incident.type !== "none" && <div className="incident-alert" role="status"><strong>{engine.incident.label}</strong><span>{engine.tasks.find((task) => task.priority === 10)?.assignedTo ? "Responder en route" : "Waiting for service"}</span></div>}
            <div className="camera-tools camera-zoom" role="group" aria-label="Camera zoom and framing">
              <button aria-label="Zoom in" title="Zoom in" onClick={() => scene.current?.zoomIn()}><Icon name="plus"/></button>
              <button aria-label="Zoom out" title="Zoom out" onClick={() => scene.current?.zoomOut()}><Icon name="minus"/></button>
              <button aria-label="Fit city view" title="Fit city view" onClick={() => scene.current?.fitView()}><Icon name="focus"/></button>
            </div>
            <div className="map-bottom">
              <div className="camera-tools camera-views" role="group" aria-label="Camera views">
                <button onClick={() => scene.current?.resetCamera()}><Icon name="isometric"/><span>Isometric</span></button>
                <button onClick={() => scene.current?.topView()}><Icon name="top"/><span>Top-down</span></button>
              </div>
              <span className="map-hint"><Icon name="cursor"/>Drag to orbit · Scroll to zoom</span>
              <button ref={plannerButton} className="control-launch" aria-controls="city-controls" aria-expanded={false} onClick={() => setPlannerVisible(true)}><Icon name="panel"/>City controls</button>
            </div>
          </div>
          <footer className="clockbar">
            <div className="time-display"><Icon name={snapshot.minute < 360 || snapshot.minute > 1100 ? "moon" : "sun"}/><strong>{clock(snapshot.minute)}</strong><span>Day {snapshot.day}</span></div>
            <div className="playback" role="group" aria-label="Simulation playback"><button aria-label={snapshot.paused ? "Resume city" : "Pause city"} className="play-button" onClick={() => { engine.togglePause(); setSnapshot(engine.computeMetrics()); }}><Icon name={snapshot.paused ? "play" : "pause"}/></button>{[1, 3, 8].map((speed) => <button key={speed} className="speed" aria-pressed={snapshot.speed === speed} onClick={() => { engine.setSpeed(speed); setSnapshot(engine.computeMetrics()); }}>{speed}×</button>)}</div>
            <span className={`running ${snapshot.paused ? "is-paused" : ""}`}><i/>{snapshot.paused ? "Paused" : "Live simulation"}</span>
          </footer>
        </section>
      </div>
      {atlas && <CityAtlas engine={engine} snapshot={snapshot} onSelectCell={selectPlace} onClose={() => setAtlas(false)}/>}
      {settings && <dialog ref={settingsDialog} className="settings-dialog" aria-labelledby="settings-title" onClose={() => { setSettings(false); setConfirmNew(false); }} onClick={(event) => { if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeSettings(); } }}>
        <div className="dialog-heading"><h2 id="settings-title">{confirmNew ? "Found a new city?" : "City settings"}</h2><button aria-label="Close settings" onClick={closeSettings}><Icon name="close"/></button></div>
        {confirmNew ? <><p>Start a new island with winding streets, roadside homes and residents who drive to work and shops. Your last manual save will still be available in Restore.</p><div className="settings-actions"><button onClick={() => setConfirmNew(false)}>Keep playing</button><button onClick={newCity}>Generate random city</button></div></> : <>
          <h3 className="section-label">Graphics quality</h3><div className="quality-choices" role="group" aria-label="Graphics quality">{QUALITIES.map((level) => <button key={level} aria-pressed={level === quality} onClick={() => changeQuality(level)}>{level}</button>)}</div><p>{QUALITY_DETAILS[quality]}</p>
          <h3 className="section-label">City saves</h3><p>Your city autosaves on this device. Save a checkpoint here to return to it later.</p><div className="settings-actions"><button onClick={() => { if (save(CITY_SAVE_KEY)) { save(AUTO_KEY); closeSettings(); announce("City checkpoint saved on this device."); } }}><Icon name="save"/>Save city</button><button onClick={restoreCity}>Restore</button><button onClick={() => setConfirmNew(true)}>New city</button></div>
          <h3 className="section-label">Regional map</h3>
          {engine.regional ? <>
            <p>Willow Avenue opens at 6 developed lots, Meridian Highway at 22 with its connecting streets. Visit the bridges or watch traffic merge at Meridian Interchange.</p>
            <div className="settings-actions">
              <button onClick={() => { closeSettings(); closeInspector(); scene.current?.fitView(); }}>Fit region</button>
              {engine.routes[1]?.open && [engine.routes[1].junction,engine.routes[1].second].map(junction=>{
                if(!junction)return null;
                const center=engine.routes[1].nodes[junction.center];
                return <button key={center.id} onClick={()=>{
                  closeSettings();closeInspector();
                  scene.current?.focusCell(center.id);
                }}>{center.name}</button>;
              })}
              {engine.routes.filter(route => route.open && !route.connector).map(route => {
                const spans = route.nodes.filter(c => c.bridge);
                const crossing = spans[Math.floor(spans.length / 2)];
                return crossing && <button key={crossing.id} onClick={() => {
                  closeSettings();
                  closeInspector();
                  scene.current?.focusCell(crossing.id);
                }}>{crossing.name}</button>;
              })}
            </div>
          </> : <p>Your existing streets and buildings are preserved. Choose New city to generate a river, bridges and highway.</p>}
          <details className="shortcuts"><summary>Camera controls</summary><p>Drag to orbit, right-drag to pan, and scroll to zoom. On touchscreens, use two fingers to pan or pinch to zoom. Use the map buttons to zoom or fit the city in either view. Use WASD to roam and Q or E to rotate. Select a person or place to inspect it.</p></details>
        </>}
        {notice && <p className="dialog-notice" role="status">{notice}</p>}
      </dialog>}
      {notice && !settings && <div className="notice" role="status">{notice}</div>}
    </main>
  );
}
