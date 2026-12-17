import React from'react';
import{createRoot}from'react-dom/client';
import App from'./App';
import'./styles/variables.css';
import'./styles/global.css';
import'./ui/glass.css';
import'maplibre-gl/dist/maplibre-gl.css';

// MapLibre GL JS 5 bundles its worker; Vite does not need a separate worker import.
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
