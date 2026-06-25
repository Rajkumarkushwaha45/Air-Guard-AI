import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icon issue in React
// @ts-expect-error Leaflet type missing _getIconUrl
delete (L.Icon.Default.prototype)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom neon icon updated to read CSS variables for light/dark mode transitions
const customMarker = new L.DivIcon({
  className: 'custom-div-icon',
  html: `<div style="background-color: var(--color-accent-blue-val); width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 15px var(--color-accent-blue-val); transition: background-color 0.3s ease;"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

// Hook to transition view dynamically
function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 11, {
      duration: 1.5,
      easeLinearity: 0.25
    });
  }, [center, map]);
  return null;
}

interface MapAreaProps {
  theme: 'light' | 'dark';
  lat: number;
  lon: number;
  cityName: string;
}

export function MapArea({ theme, lat, lon, cityName }: MapAreaProps) {
  const position: [number, number] = [lat, lon];
  const tileUrl = theme === 'dark'
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

  return (
    <div className="absolute inset-0 z-0 h-full w-full">
      {/* Vignette overlay over the map reading CSS variables */}
      <div className="absolute inset-0 z-[1] pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--color-base-bg-val)_100%)] opacity-80 transition-all duration-300" />
      <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-b from-[var(--color-base-bg-val)] via-transparent to-[var(--color-base-bg-val)] opacity-50 transition-all duration-300" />
      
      <MapContainer 
        center={position} 
        zoom={11} 
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={false}
        attributionControl={false}
      >
        <ChangeView center={position} />
        
        <TileLayer
          url={tileUrl}
          key={theme} // Force re-render of TileLayer when theme changes
        />
        
        <Marker position={position} icon={customMarker}>
          <Popup className="glass-popup">
            <div className="text-gray-900 font-bold">{cityName}</div>
            <div className="text-xs text-slate-600">ISRO Preprocessing Hub</div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
