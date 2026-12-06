# Fragmented Ghost

Static site for [fragmentedghost.com](https://fragmentedghost.com), with audio tools, simulations, and Android downloads.

## Edit and preview

Edit project descriptions and links in `scripts/projects.mjs`, page templates in `scripts/build-hub.mjs`, or shared styles in `assets/site.css`. Regenerate and serve from the repository root:

```sh
node scripts/build-hub.mjs
python -m http.server 8000
```

The generator writes the homepage, directory pages, and project detail pages as static HTML. The web apps have separate entry points under `apps/`.

## Deploy

Vercel publishes the production site from `main`. Commit the regenerated HTML alongside any template or catalog changes.

- `/apps/` lists simulations, worlds, and interactive tools.
- `/audio/` lists GhostPhase 3D and Spectral Studio.
- `/downloads/` lists the Android release files.
- `projects/aurelia-city/` and `projects/spectral-studio/` contain source for their respective browser builds.
