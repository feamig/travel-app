# Atlas / travel-app

Modular React + Vite + TypeScript map shell, prepared for Vercel and future Capacitor. Mock places and presentation only; no travel business logic.

## Run
```bash
npm install
npm run dev
npm run build
npm run preview
```

## Vercel
Import this repository. Framework Vite; build `npm run build`; output `dist`.

## Configuration
Change product name and map endpoint in `src/config.ts`. The public style JSON files live in `public/styles`; MapLibre rewrites source/glyph URLs from config. Default tiles use public OpenFreeMap, so this is not a self-hosted/offline map.

## Style inspection
Inspected Positron before authoring these local derivatives. Source `openmaptiles`; source layers include `landcover`, `landuse`, `water`, `waterway`, `building`, `transportation`, `transportation_name`, `boundary`, `place`, `water_name` and `poi`. Original label layer ids include `label_city`, `label_country_1/2/3`, `label_state`, `label_town`, `label_village`, `water_name_point_label` and `water_name_line_label`; label font stacks use Noto Sans Regular/Bold/Italic and name fields `name:latin`, `name_en`, `name`. The custom local styles retain the same vector source schema with requested colors.

## Architecture
- `src/map`: MapLibre, layers, theme, markers, clusters and location; no UI/features imports.
- `src/ui/panel/ExplorePanel`: one content component reused by desktop SidePanel and mobile BottomSheet.
- `src/ui/layout`, `src/ui/controls`: shell, navigation and controls.
- `src/features`, `src/services`: reserved extension points.
- `src/data/places.mock.ts`: local sample places.

## Attribution and licenses
Attribution displays OpenFreeMap, © OpenMapTiles and © OpenStreetMap contributors. OpenMapTiles and OSM data are under ODbL. Review current OpenFreeMap terms before production use. Application code is MIT (see LICENSE).

## Capacitor
The Vite dist bundle and safe-area-aware viewport are suitable for a future Capacitor WebView. Native plugins are not included.
