import React from'react';
import{createRoot}from'react-dom/client';
import{setWorkerUrl}from'maplibre-gl';
import workerUrl from'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import App from'./App';
import'./styles/variables.css';
import'./styles/global.css';
import'./ui/glass.css';
import'maplibre-gl/dist/maplibre-gl.css';

// Explicit worker URL is required by the official MapLibre + Vite setup.
setWorkerUrl(workerUrl);
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
