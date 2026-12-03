import { MAP_CONFIG } from '@/src/constants/map';
import type { MapPoint } from '@/src/hooks/use-map-points';

function serializeForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

const mapScript = `
const config = window.MAP_CONFIG;
const map = L.map('map').setView([config.center.lat, config.center.lng], config.zoom);
L.tileLayer(config.tileUrl, { maxZoom: config.maxZoom }).addTo(map);

function createPopup(point) {
  const popup = document.createElement('div');
  const title = document.createElement('b');
  title.textContent = point.title || '';
  popup.appendChild(title);
  if (point.description) {
    popup.appendChild(document.createElement('br'));
    popup.appendChild(document.createTextNode(point.description));
  }
  return popup;
}

for (const point of window.MAP_POINTS) {
  L.marker([point.lat, point.lng]).addTo(map).bindPopup(createPopup(point));
}
`;

export function buildMapHtml(points: MapPoint[]): string {
  const leafletUrl = `https://unpkg.com/leaflet@${MAP_CONFIG.leafletVersion}/dist`;

  return `<!DOCTYPE html>
<html>
  <head>
    <link rel="stylesheet" href="${leafletUrl}/leaflet.css" />
    <script src="${leafletUrl}/leaflet.js"></script>
    <style>
      body { margin: 0; padding: 0; background: ${MAP_CONFIG.background}; }
      #map { width: 100vw; height: 100vh; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script>
      window.MAP_CONFIG = ${serializeForScript(MAP_CONFIG)};
      window.MAP_POINTS = ${serializeForScript(points)};
    </script>
    <script>${mapScript}</script>
  </body>
</html>`;
}
