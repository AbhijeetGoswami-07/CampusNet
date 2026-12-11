/**
 * @file Application entry point.
 * Configures global Leaflet default marker icon URLs for Vite bundling
 * and mounts the root React application inside StrictMode.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import App from './App'

// Fix standard Vite / Leaflet default marker icon URLs
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
