/**
 * @file Custom Leaflet SVG marker icon factory.
 * Extracted into a dedicated utility so shared map components do not pull
 * the full Colleges module into the initial bundle.
 */
import L from 'leaflet'

/** Builds a color-coded Leaflet `divIcon` pin for colleges, accommodations, and Pune services. */
export const getCustomMapIcon = (type: string) => {
  const t = (type || '').toLowerCase()
  let markerClass = 'marker-service'
  let svgContent = ''

  if (t === 'college' || t === 'campus') {
    markerClass = 'marker-college'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`
  } else if (t === 'hostel') {
    markerClass = 'marker-hostel'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/></svg>`
  } else if (t === 'pg' || t === 'flat') {
    markerClass = 'marker-hostel'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
  } else if (t === 'mess' || t === 'food' || t === 'tiffin') {
    markerClass = 'marker-mess'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"/><path d="M15 2v18"/><path d="M7 2v20"/><path d="M4 2v6a3 3 0 0 0 3 3h0a3 3 0 0 0 3-3V2"/></svg>`
  } else if (t === 'laundry') {
    markerClass = 'marker-laundry'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`
  } else if (t === 'medical' || t === 'clinic' || t === 'hospital') {
    markerClass = 'marker-medical'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14h-4v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h4V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1z"/></svg>`
  } else if (t === 'grocery' || t === 'store' || t === 'mart') {
    markerClass = 'marker-grocery'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`
  } else if (t === 'salon') {
    markerClass = 'marker-salon'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`
  } else if (t === 'library' || t === 'study' || t === 'abhyasika') {
    markerClass = 'marker-library'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  } else {
    markerClass = 'marker-service'
    svgContent = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`
  }

  return L.divIcon({
    className: 'custom-map-marker-container',
    html: `
      <div class="custom-marker-wrapper ${markerClass}">
        <div class="custom-marker-bubble">
          ${svgContent}
        </div>
        <div class="custom-marker-tip"></div>
      </div>
    `,
    iconSize: [34, 40],
    iconAnchor: [17, 40],
    popupAnchor: [0, -40],
    tooltipAnchor: [0, -42]
  })
}
