import type { ReactNode } from "react";

const paths = {
  plan: <><path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13m6-10v13"/></>,
  people: <><circle cx="10" cy="8" r="3.2"/><path d="M3 20a7 7 0 0 1 14 0m-1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/></>,
  activity: <><path d="M3 5h18M3 12h13M3 19h9"/><circle cx="19" cy="17" r="3"/></>,
  settings: <><path d="M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>,
  balanced: <><path d="M3 20h18M5 20v-8h5v8m0-12 4-4 4 4v12M13 12h2m-2 4h2M3 11l4-4 3 3"/></>,
  growth: <><path d="M3 20h18M5 20V9h6v11M11 5h7v15M7.5 12v2M14 8h1m-1 4h1m-1 4h1"/></>,
  services: <><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V5h8v3m-4 3v6m-3-3h6"/></>,
  ecology: <><path d="M5 17C3 8 10 4 20 4c0 10-5 15-13 13m-3 4L16 9"/></>,
  project: <><path d="M5 21V4l14 5H3m7 0v12M6 13h4m-4 4h4m7-8v5m-1 0v1a1 1 0 0 0 2 0"/></>,
  isometric: <><path d="m12 3 9 5-9 5-9-5zM3 8v9l9 5 9-5V8m-9 5v9"/></>,
  top: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
  plus: <path d="M5 12h14M12 5v14"/>,
  minus: <path d="M5 12h14"/>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></>,
  focus: <><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  pause: <><path d="M8 5v14m8-14v14" strokeWidth="4"/></>,
  play: <path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>,
  check: <path d="m4 12 5 5L20 6"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>,
  moon: <path d="M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15Z"/>,
  chevron: <path d="m9 5 7 7-7 7"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/></>,
  cursor: <path d="m4 3 15 9-7 1-3 7z"/>,
  save: <><path d="M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6"/></>,
} satisfies Record<string, ReactNode>;

export function CityIcon({ name }: { name: keyof typeof paths }) {
  return <svg className="city-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
