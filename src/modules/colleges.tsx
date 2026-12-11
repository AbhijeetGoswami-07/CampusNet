/**
 * @file Colleges & Nearby Places hub (Module 6).
 * Renders Pune college cards with loading/network-error fallbacks and an adaptive 2–3 km
 * proximity explorer across verified Hostels/PGs, Messes, Laundries, Medical stores, and Marts.
 */
import { GoogleMapView, type GoogleMapMarker } from '../components/google-map-view'
import { useState, useEffect } from 'react'
import {
  MapPin, Users, ExternalLink, Building2, BookOpen, ArrowRight, Star, Utensils,
  Phone, Clock, GraduationCap, Home, Shirt, HeartPulse, Store, ArrowDown,
  ArrowUpRight, Sparkles, Scissors, ShoppingBag, Calculator, UserCheck, Loader2, WifiOff
} from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer, Circle, Tooltip, useMap } from 'react-leaflet'
import type { LatLngExpression } from 'leaflet'
import L from 'leaflet'
import { puneColleges, puneListings, puneServices, type College } from '../data-pune'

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

function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * 111.32
  const dLon = (lon2 - lon1) * 111.32 * Math.cos(lat1 * (Math.PI / 180))
  return Math.sqrt(dLat * dLat + dLon * dLon)
}

type AdaptiveRadiusResult<T> = {
  items: Array<T & { calcDist: number }>;
  radiusKm: number;
  expandedTo3Km: boolean;
  usedNearestFallback: boolean;
}

/** Filters `pool` around `college` starting at `baseRadiusKm` (2 km), expanding to `expandedRadiusKm` (3 km) or nearest `minOptions` if needed. */
function getNearbyWithAdaptiveRadius<T extends { latitude: number; longitude: number }>(
  pool: T[],
  college: College | null,
  minOptions = 4,
  baseRadiusKm = 2.0,
  expandedRadiusKm = 3.0
): AdaptiveRadiusResult<T> {
  if (!college) {
    return { items: [], radiusKm: baseRadiusKm, expandedTo3Km: false, usedNearestFallback: false }
  }
  const sorted = pool
    .map(item => ({ ...item, calcDist: calcDistanceKm(college.latitude, college.longitude, item.latitude, item.longitude) }))
    .sort((a, b) => a.calcDist - b.calcDist)

  const within2Km = sorted.filter(item => item.calcDist <= baseRadiusKm)
  if (within2Km.length >= minOptions) {
    return { items: within2Km, radiusKm: baseRadiusKm, expandedTo3Km: false, usedNearestFallback: false }
  }

  const within3Km = sorted.filter(item => item.calcDist <= expandedRadiusKm)
  if (within3Km.length >= minOptions) {
    return { items: within3Km, radiusKm: expandedRadiusKm, expandedTo3Km: true, usedNearestFallback: false }
  }

  // Fallback for outer campuses (e.g. Lavale / Charholi): always guarantee at least 4 nearest options
  const nearest = sorted.slice(0, Math.min(minOptions, sorted.length))
  return {
    items: nearest,
    radiusKm: expandedRadiusKm,
    expandedTo3Km: true,
    usedNearestFallback: nearest.length > within3Km.length
  }
}

function formatRadiusLabel(res: AdaptiveRadiusResult<unknown>, shortName: string): string {
  if (res.usedNearestFallback) {
    return `nearest ${res.items.length} options around ${shortName} (expanded past 3 km)`
  }
  if (res.expandedTo3Km) {
    return `within 3 km of ${shortName} (expanded from 2 km)`
  }
  return `within 2 km of ${shortName}`
}

function ServiceThumbnail({ image, name, category }: { image?: string; name: string; category: string }) {
  const [failed, setFailed] = useState(false)
  const hasImg = Boolean(image && image.trim().length > 0 && !failed)
  if (hasImg) {
    return (
      <img
        src={image}
        alt={name}
        style={{ width: 68, height: 68, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }
  const emoji = category === 'mess' ? '🍽️' : category === 'laundry' ? '👕' : category === 'medical' ? '🏥' : category === 'grocery' ? '🛒' : '📚'
  return (
    <div
      style={{
        width: 68,
        height: 68,
        borderRadius: 8,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 24,
        flexShrink: 0
      }}
      aria-label={name}
    >
      {emoji}
    </div>
  )
}

type ServiceWithDist = {
  id: string;
  name: string;
  category: string;
  address: string;
  timing: string;
  phone: string;
  rating: number;
  priceRange: string;
  description?: string;
  source?: string;
  image?: string;
  calcDist: number;
}

function NearbyServiceCard({ service }: { service: ServiceWithDist }) {
  const isMedical = service.category === 'medical'
  const isMart = service.category === 'grocery'
  const isMess = service.category === 'mess'
  const isDMart = service.name.toLowerCase().includes('dmart')
  const isJioMart = service.name.toLowerCase().includes('jiomart') || service.name.toLowerCase().includes('smart')
  const is24h = service.timing.toLowerCase().includes('24')

  return (
    <div
      className="nearby-service-row"
      style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12, marginBottom: 0, justifyContent: 'space-between' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, minWidth: 0 }}>
        <ServiceThumbnail image={service.image} name={service.name} category={service.category} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <strong style={{ margin: 0 }}>{service.name}</strong>
            {isMart && (
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontWeight: 700,
                  background: isDMart ? '#dcfce7' : '#dbeafe',
                  color: isDMart ? '#15803d' : '#1d4ed8'
                }}
              >
                {isDMart ? 'DMart' : isJioMart ? 'JioMart' : 'Store'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '6px 8px', alignItems: 'center', margin: '6px 0', flexWrap: 'wrap' }}>
            <span className="nearby-badge nearby-badge-dist">
              <MapPin size={11} /> {service.calcDist.toFixed(1)} km from campus
            </span>
            {isMedical ? (
              <span style={{ fontSize: 11, color: is24h ? '#dc2626' : '#0f2942', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {is24h ? '24/7 Open' : 'Verified Pharmacy'}
              </span>
            ) : (
              <span style={{ fontSize: 12.5, color: 'var(--ink)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {service.priceRange}
              </span>
            )}
            {isMess && (
              <span style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                <Star size={11} fill="#e67555" color="#e67555" style={{ display: 'inline' }} /> {service.rating}
              </span>
            )}
          </div>

          <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>
            <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
            {service.timing} · {service.address}
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          paddingTop: 10,
          borderTop: '1px solid #f1f5f9',
          flexWrap: 'wrap'
        }}
      >
        <div>
          {service.source && (
            <span style={{ fontSize: 10.5, background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '2px 7px', borderRadius: 6, fontWeight: 600, whiteSpace: 'nowrap' }}>
              ✓ {service.source}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <a
            href={`tel:${service.phone}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12,
              fontWeight: 700,
              padding: '6px 12px',
              borderRadius: 8,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              background: isMedical ? '#ef4444' : '#ffffff',
              color: isMedical ? '#ffffff' : '#0f2942',
              border: isMedical ? '1px solid #ef4444' : '1px solid #e2e8f0'
            }}
          >
            <Phone size={12} /> {isMedical ? 'Emergency' : 'Call'}
          </a>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${service.name}, ${service.address}, Pune`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-action"
            style={{ fontSize: 12, whiteSpace: 'nowrap' }}
          >
            Maps ↗
          </a>
        </div>
      </div>
    </div>
  )
}

function MapFlyController({ center, zoom }: { center: LatLngExpression; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.1 })
  }, [center, zoom, map])
  return null
}

function CollegeCard({
  college,
  onSelect,
  selected
}: {
  college: College;
  onSelect: (c: College) => void;
  selected: boolean;
}) {
  const [imgStatus, setImgStatus] = useState<'loading' | 'loaded' | 'error'>(() =>
    college.image && college.image.trim().length > 0 ? 'loading' : 'error'
  )
  const [retryKey, setRetryKey] = useState(0)
  const gmapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${college.name}, ${college.area}, Pune`)}`
  const hasImgSrc = Boolean(college.image && college.image.trim().length > 0)
  const imgSrc = hasImgSrc
    ? retryKey > 0
      ? `${college.image}${college.image.includes('?') ? '&' : '?'}retry=${retryKey}`
      : college.image
    : ''

  return (
    <article
      className={`college-card ${selected ? 'college-card-selected' : ''}`}
      onClick={() => onSelect(college)}
    >
      <div className="college-card-img" style={{ position: 'relative', background: '#f1f5f9' }}>
        {imgStatus === 'loading' && hasImgSrc && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              background: '#f8fafc',
              color: '#64748b',
              fontSize: 12,
              fontWeight: 600,
              zIndex: 1
            }}
          >
            <Loader2 size={20} color="#0F2942" className="animate-spin" />
            <span>Loading campus photo...</span>
          </div>
        )}

        {hasImgSrc && imgStatus !== 'error' ? (
          <img
            key={`${college.id}-${retryKey}`}
            src={imgSrc}
            alt={college.name}
            loading="lazy"
            style={{
              opacity: imgStatus === 'loaded' ? 1 : 0,
              transition: 'opacity 0.25s ease'
            }}
            onLoad={() => setImgStatus('loaded')}
            onError={() => setImgStatus('error')}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              minHeight: 160,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '16px 14px',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              textAlign: 'center',
              color: '#475569'
            }}
          >
            <WifiOff size={22} color="#64748b" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0F2942' }}>
              Image not loaded due to network
            </span>
            <span style={{ fontSize: 11, color: '#64748b' }}>
              {college.shortName} campus photo unavailable
            </span>
            {hasImgSrc && (
              <button
                type="button"
                className="outline-button"
                style={{ fontSize: 11, padding: '4px 10px', marginTop: 2 }}
                onClick={(e) => {
                  e.stopPropagation()
                  setImgStatus('loading')
                  setRetryKey((k) => k + 1)
                }}
              >
                Retry image
              </button>
            )}
          </div>
        )}
        <span className="college-type-badge" style={{ zIndex: 2 }}>{college.type.split('&')[0].trim()}</span>
      </div>
      <div className="college-card-body">
        <div className="college-shortname">{college.shortName}</div>
        <h3>{college.name}</h3>
        <p className="college-meta">
          <MapPin size={12} /> {college.area}, Pune · Est. {college.established}
        </p>
        <p className="college-meta">
          <Users size={12} /> {college.students.toLocaleString('en-IN')} students · {college.affiliated}
        </p>
        <div className="college-card-footer">
          <button
            className="solid-button"
            style={{ padding: '8px 14px', fontSize: 12 }}
            onClick={e => {
              e.stopPropagation()
              onSelect(college)
            }}
          >
            <Building2 size={13} /> View 2–3 km Places <ArrowRight size={13} />
          </button>
          <a
            href={gmapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-action"
            style={{ fontSize: 12 }}
            onClick={e => e.stopPropagation()}
            title="Open campus in Google Maps"
          >
            Google Maps <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </article>
  )
}

export function CollegesNearbyPage({ go }: { go: (page: string) => void }) {
  const [selected, setSelected] = useState<College | null>(puneColleges[0])
  // Allow choosing one option category at a time instead of dumping all at once
  const [activeTab, setActiveTab] = useState<'hostels' | 'messes' | 'laundry' | 'medical' | 'marts' | 'other_options'>('hostels')
  const [mapEngine, setMapEngine] = useState<'google' | 'leaflet'>('google')

  const handleSelectCollege = (c: College) => {
    setSelected(c)
    setTimeout(() => {
      const el = document.getElementById('college-map-section')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 60)
  }

  // Separate housing accommodations from Mess/Laundry entries in puneListings so Hostels & PGs map only shows housing
  const housingPool = puneListings.filter(l => l.category === 'Hostel' || l.category === 'PG' || l.category === 'Flat')
  const extraMessFromListings = puneListings
    .filter(l => l.category === 'Mess')
    .map(l => ({
      id: l.id,
      name: l.title,
      category: 'mess' as const,
      address: l.address || `${l.locality}, Pune`,
      locality: l.locality,
      timing: '7:30 AM - 10:00 PM',
      phone: l.phoneNumber || '+91 20 2550 0100',
      rating: l.rating || 4.5,
      latitude: l.latitude,
      longitude: l.longitude,
      priceRange: `₹${l.price.toLocaleString('en-IN')}/mo`,
      description: `Student mess in ${l.locality}, Pune`,
      collegeName: l.collegeName,
      source: l.source || 'Google Maps Verified',
      image: l.image || ''
    }))
  const extraLaundryFromListings = puneListings
    .filter(l => l.category === 'Laundry')
    .map(l => ({
      id: l.id,
      name: l.title,
      category: 'laundry' as const,
      address: l.address || `${l.locality}, Pune`,
      locality: l.locality,
      timing: '8:30 AM - 9:30 PM',
      phone: l.phoneNumber || '+91 20 2550 0100',
      rating: l.rating || 4.5,
      latitude: l.latitude,
      longitude: l.longitude,
      priceRange: '₹40–60/kg',
      description: `Laundry service in ${l.locality}, Pune`,
      collegeName: l.collegeName,
      source: l.source || 'Google Maps Verified',
      image: l.image || ''
    }))

  const realServices = puneServices.filter(
    s => Boolean(s.image && s.image.trim().length > 0 && s.hasRealPhoto !== false)
  )
  const messPool = [
    ...realServices.filter(s => s.category === 'mess'),
    ...extraMessFromListings.filter(m => Boolean(m.image && m.image.trim().length > 0))
  ]
  const laundryPool = [
    ...realServices.filter(s => s.category === 'laundry'),
    ...extraLaundryFromListings.filter(l => Boolean(l.image && l.image.trim().length > 0))
  ]

  // Adaptive radius: check 2.0 km first; if fewer than 4 options, expand to 3.0 km (and nearest 4 fallback if needed)
  const hostelsResult = getNearbyWithAdaptiveRadius(housingPool, selected, 4, 2.0, 3.0)
  const messesResult = getNearbyWithAdaptiveRadius(messPool, selected, 4, 2.0, 3.0)
  const laundryResult = getNearbyWithAdaptiveRadius(laundryPool, selected, 4, 2.0, 3.0)
  const medicalResult = getNearbyWithAdaptiveRadius(realServices.filter(s => s.category === 'medical'), selected, 4, 2.0, 3.0)
  const martsResult = getNearbyWithAdaptiveRadius(realServices.filter(s => s.category === 'grocery'), selected, 4, 2.0, 3.0)

  const nearbyListings = hostelsResult.items
  const nearbyMesses = messesResult.items
  const nearbyLaundry = laundryResult.items
  const nearbyMedical = medicalResult.items
  const nearbyMarts = martsResult.items

  const activeRadiusKm =
    activeTab === 'hostels'
      ? hostelsResult.radiusKm
      : activeTab === 'messes'
      ? messesResult.radiusKm
      : activeTab === 'laundry'
      ? laundryResult.radiusKm
      : activeTab === 'medical'
      ? medicalResult.radiusKm
      : activeTab === 'marts'
      ? martsResult.radiusKm
      : Math.max(hostelsResult.radiusKm, messesResult.radiusKm, laundryResult.radiusKm, medicalResult.radiusKm)

  const googleMarkers: GoogleMapMarker[] = selected
    ? [
        {
          id: selected.id,
          position: { lat: selected.latitude, lng: selected.longitude },
          title: selected.name,
          category: 'college',
          infoHtml: `
            <div style="font-weight: 800; color: #4f46e5; font-size: 11px; text-transform: uppercase;">University Campus</div>
            <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${selected.name}</div>
            <div style="color: #64748b; font-size: 12px;">${selected.area}, Pune</div>
            <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;">${selected.students.toLocaleString('en-IN')} students</div>
            <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selected.name}, ${selected.area}, Pune`)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #4f46e5; color: #ffffff; padding: 6px 12px; border-radius: 6px; text-decoration: none; font-size: 12px; font-weight: 600;">Open Campus in Google Maps ↗</a>
          `
        },
        ...((activeTab === 'hostels' || activeTab === 'other_options')
          ? nearbyListings.map(l => ({
              id: l.id,
              position: { lat: l.latitude, lng: l.longitude },
              title: l.title,
              category: 'hostel',
              infoHtml: `
                <div style="font-weight: 800; color: #e67555; font-size: 11px; text-transform: uppercase;">${l.category} Accommodation</div>
                <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${l.title}</div>
                <div style="color: #64748b; font-size: 12px;">${l.roomType} · ₹${l.price.toLocaleString('en-IN')}/mo</div>
                <div style="color: #059669; font-weight: 600; font-size: 12px; margin: 2px 0 8px;">${l.calcDist.toFixed(1)} km from ${selected.shortName}</div>
                <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.title}, ${l.locality}, Pune`)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #e67555; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
              `
            }))
          : []),
        ...((activeTab === 'messes' || activeTab === 'other_options')
          ? nearbyMesses.map(m => ({
              id: m.id,
              position: { lat: m.latitude, lng: m.longitude },
              title: m.name,
              category: 'mess',
              infoHtml: `
                <div style="font-weight: 800; color: #d97706; font-size: 11px; text-transform: uppercase;">Mess & Tiffin</div>
                <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${m.name}</div>
                <div style="color: #64748b; font-size: 12px;">${m.priceRange} · ${m.address}</div>
                <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;"><strong>${m.calcDist.toFixed(1)} km</strong> from ${selected.shortName}</div>
                <div style="display: flex; gap: 6px;">
                  <a href="tel:${m.phone}" style="background: #f1f5f9; color: #1e293b; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">📞 Call</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${m.name}, ${m.address}, Pune`)}" target="_blank" rel="noopener noreferrer" style="background: #d97706; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
                </div>
              `
            }))
          : []),
        ...((activeTab === 'laundry' || activeTab === 'other_options')
          ? nearbyLaundry.map(s => ({
              id: s.id,
              position: { lat: s.latitude, lng: s.longitude },
              title: s.name,
              category: 'laundry',
              infoHtml: `
                <div style="font-weight: 800; color: #0891b2; font-size: 11px; text-transform: uppercase;">Laundromat</div>
                <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${s.name}</div>
                <div style="color: #64748b; font-size: 12px;">${s.priceRange} · ${s.address}</div>
                <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;"><strong>${s.calcDist.toFixed(1)} km</strong> from ${selected.shortName}</div>
                <div style="display: flex; gap: 6px;">
                  <a href="tel:${s.phone}" style="background: #f1f5f9; color: #1e293b; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">📞 Call</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}" target="_blank" rel="noopener noreferrer" style="background: #0891b2; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
                </div>
              `
            }))
          : []),
        ...((activeTab === 'medical' || activeTab === 'other_options')
          ? nearbyMedical.map(s => ({
              id: s.id,
              position: { lat: s.latitude, lng: s.longitude },
              title: s.name,
              category: 'medical',
              infoHtml: `
                <div style="font-weight: 800; color: #dc2626; font-size: 11px; text-transform: uppercase;">Medical & Emergency</div>
                <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${s.name}</div>
                <div style="color: #64748b; font-size: 12px;">${s.priceRange} · ${s.timing}</div>
                <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;"><strong>${s.calcDist.toFixed(1)} km</strong> from ${selected.shortName}</div>
                <div style="display: flex; gap: 6px;">
                  <a href="tel:${s.phone}" style="background: #dc2626; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">📞 Emergency Call</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}" target="_blank" rel="noopener noreferrer" style="background: #f1f5f9; color: #1e293b; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
                </div>
              `
            }))
          : []),
        ...((activeTab === 'marts' || activeTab === 'other_options')
          ? nearbyMarts.map(s => ({
              id: s.id,
              position: { lat: s.latitude, lng: s.longitude },
              title: s.name,
              category: 'mart',
              infoHtml: `
                <div style="font-weight: 800; color: #16a34a; font-size: 11px; text-transform: uppercase;">Supermarket / Mart</div>
                <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${s.name}</div>
                <div style="color: #64748b; font-size: 12px;">${s.address}</div>
                <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;"><strong>${s.calcDist.toFixed(1)} km</strong> from ${selected.shortName} · ${s.timing}</div>
                <div style="display: flex; gap: 6px;">
                  <a href="tel:${s.phone}" style="background: #f1f5f9; color: #1e293b; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">📞 Call</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}" target="_blank" rel="noopener noreferrer" style="background: #16a34a; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
                </div>
              `
            }))
          : [])
      ]
    : []

  const mapCenter: LatLngExpression = selected
    ? [selected.latitude, selected.longitude]
    : [18.5204, 73.8567]

  return (
    <section className="page-section">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MODULE 6 · COLLEGE & 2–3 KM PROXIMITY ZONE</p>
          <h1>Pune University & College Hubs</h1>
          <p>
            Explore verified student accommodations, messes, and daily services within <strong>2.0 km</strong> — automatically expanding to <strong>3.0 km</strong> whenever fewer than 4 options exist so every campus shows at least 4 choices per service.
          </p>
        </div>
        {selected && (
          <button
            className="outline-button"
            onClick={() => {
              const el = document.getElementById('all-colleges-list')
              el?.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            Browse all {puneColleges.length} colleges <ArrowDown size={14} />
          </button>
        )}
      </div>

      {/* Quick Campus Switch Bar */}
      <div className="campus-quick-bar">
        <span className="campus-quick-label">
          <GraduationCap size={15} color="var(--coral)" /> Quick Campus Select:
        </span>
        <div className="campus-quick-chips">
          {puneColleges.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`campus-chip ${selected?.id === c.id ? 'campus-chip-active' : ''}`}
              onClick={() => handleSelectCollege(c)}
            >
              <GraduationCap size={13} style={{ display: 'inline', marginRight: 4 }} />
              {c.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="colleges-layout">
        {selected && (
          <div id="college-map-section" className="colleges-nearby-panel" style={{ scrollMarginTop: 85 }}>
            <div className="nearby-header">
              <div>
                <p className="eyebrow">ACTIVE CAMPUS FOCUS · {activeRadiusKm.toFixed(1)} KM RADIUS (MIN 4 OPTIONS PER SERVICE)</p>
                <h2 style={{ fontSize: 24, margin: '2px 0 6px' }}>{selected.name} ({selected.shortName})</h2>
                <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} color="var(--coral)" /> {selected.area}, Pune · {selected.type} · Est. {selected.established}
                </p>
              </div>
              <button
                className="outline-button"
                style={{ fontSize: 12, padding: '6px 12px' }}
                onClick={() => {
                  const el = document.getElementById('all-colleges-list')
                  el?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                Change Campus <ArrowDown size={13} />
              </button>
            </div>

            {/* Interactive Category & Map Pin Legend (click any chip to filter map pins & list below) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div className="college-map-legend" style={{ margin: 0 }}>
                <span className="legend-chip legend-college">
                  <span className="legend-icon-badge badge-college">
                    <GraduationCap size={13} color="#ffffff" />
                  </span>
                  <strong>Campus</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('hostels')}
                  className={`legend-chip legend-hostel ${activeTab === 'hostels' ? 'legend-active-hostel' : ''}`}
                  title="Show Hostel & PG pins on map"
                >
                  <span className="legend-icon-badge badge-hostel">
                    <Home size={13} color="#ffffff" />
                  </span>
                  <strong>Hostel / PG ({nearbyListings.length})</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('messes')}
                  className={`legend-chip legend-mess ${activeTab === 'messes' ? 'legend-active-mess' : ''}`}
                  title="Show all Mess & Tiffin pins on map"
                >
                  <span className="legend-icon-badge badge-mess">
                    <Utensils size={13} color="#ffffff" />
                  </span>
                  <strong>Mess & Tiffin ({nearbyMesses.length})</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('laundry')}
                  className={`legend-chip legend-laundry ${activeTab === 'laundry' ? 'legend-active-laundry' : ''}`}
                  title="Show all Laundry pins on map"
                >
                  <span className="legend-icon-badge badge-laundry">
                    <Shirt size={13} color="#ffffff" />
                  </span>
                  <strong>Laundry ({nearbyLaundry.length})</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('medical')}
                  className={`legend-chip legend-medical ${activeTab === 'medical' ? 'legend-active-medical' : ''}`}
                  title="Show all Medical pins on map"
                >
                  <span className="legend-icon-badge badge-medical">
                    <HeartPulse size={13} color="#ffffff" />
                  </span>
                  <strong>Medical / 24h ({nearbyMedical.length})</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('marts')}
                  className={`legend-chip legend-grocery ${activeTab === 'marts' ? 'legend-active-grocery' : ''}`}
                  title="Show all Mart & Grocery pins on map"
                >
                  <span className="legend-icon-badge badge-grocery">
                    <ShoppingBag size={13} color="#ffffff" />
                  </span>
                  <strong>Marts ({nearbyMarts.length})</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('other_options')}
                  className={`legend-chip legend-all ${activeTab === 'other_options' ? 'legend-active-all' : ''}`}
                  title="Show all category pins together on the map"
                >
                  <strong>All Pins</strong>
                </button>
              </div>

            <div className="map-engine-switcher">
              <button
                type="button"
                className={`map-engine-btn ${mapEngine === 'google' ? 'active' : ''}`}
                onClick={() => setMapEngine('google')}
                title="Google Maps JavaScript API with Satellite & Street View"
              >
                🗺️ Google Maps (Precise)
              </button>
              <button
                type="button"
                className={`map-engine-btn ${mapEngine === 'leaflet' ? 'active' : ''}`}
                onClick={() => setMapEngine('leaflet')}
                title="OpenStreetMap Standard Tiles"
              >
                🌍 OpenStreetMap
              </button>
            </div>
          </div>

            <div className="nearby-map-wrap">
              {mapEngine === 'google' ? (
                <GoogleMapView
                  center={{ lat: selected.latitude, lng: selected.longitude }}
                  zoom={14}
                  circle={{
                    center: { lat: selected.latitude, lng: selected.longitude },
                    radius: activeRadiusKm * 1000,
                    strokeColor: activeRadiusKm > 2 ? '#f97316' : '#4f46e5',
                    fillColor: activeRadiusKm > 2 ? '#fb923c' : '#6366f1'
                  }}
                  markers={googleMarkers}
                  className="leaflet-map"
                />
              ) : (
              <MapContainer center={mapCenter} zoom={14} scrollWheelZoom className="leaflet-map">
                <MapFlyController center={[selected.latitude, selected.longitude]} zoom={14} />
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* College Marker */}
                <Marker position={[selected.latitude, selected.longitude]} icon={getCustomMapIcon('college')}>
                  <Tooltip direction="top" offset={[0, -22]}>
                    🎓 {selected.shortName} Campus
                  </Tooltip>
                  <Popup>
                    <div className="map-popup">
                      <span style={{ fontSize: 10, color: '#4f46e5', fontWeight: 800 }}>UNIVERSITY CAMPUS</span>
                      <strong>{selected.name}</strong>
                      <span>{selected.area}, Pune</span>
                      <span>{selected.students.toLocaleString('en-IN')} students</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selected.name}, ${selected.area}, Pune`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="google-maps-btn"
                        style={{ marginTop: 8 }}
                      >
                        Open Campus on Google Maps ↗
                      </a>
                    </div>
                  </Popup>
                </Marker>

                {/* Proximity Zone Circle Indicator (2.0 km default, expands to 3.0 km if < 4 options) */}
                <Circle
                  center={[selected.latitude, selected.longitude]}
                  radius={activeRadiusKm * 1000}
                  pathOptions={{
                    color: activeRadiusKm > 2 ? '#f97316' : '#4f46e5',
                    fillColor: activeRadiusKm > 2 ? '#fb923c' : '#6366f1',
                    fillOpacity: 0.08,
                    weight: 2,
                    dashArray: '6, 6'
                  }}
                />

                {/* Hostels & PGs (Visible when hostels or other_options is active) */}
                {(activeTab === 'hostels' || activeTab === 'other_options') && nearbyListings.map(l => (
                  <Marker
                    key={l.id}
                    position={[l.latitude, l.longitude]}
                    icon={getCustomMapIcon(l.category)}
                  >
                    <Tooltip direction="top" offset={[0, -22]}>
                      {l.title} ({l.calcDist.toFixed(1)} km)
                    </Tooltip>
                    <Popup>
                      <div className="map-popup">
                        <span style={{ fontSize: 10, color: 'var(--coral)', fontWeight: 800 }}>
                          {l.category.toUpperCase()} · HOSTEL / PG
                        </span>
                        <strong>{l.title}</strong>
                        <span>{l.roomType} · ₹{l.price.toLocaleString('en-IN')}/mo</span>
                        <span>{l.available} of {l.total} spots available</span>
                        <span><strong>{l.calcDist.toFixed(1)} km</strong> from {selected.shortName}</span>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button className="text-action" onClick={() => go(`listing/${l.id}`)}>
                            View details <ArrowRight size={13} />
                          </button>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.title}, ${l.locality}, Pune`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="google-maps-btn"
                          >
                            Google Maps ↗
                          </a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Messes (Visible when messes or other_options is active) */}
                {(activeTab === 'messes' || activeTab === 'other_options') && nearbyMesses.map(m => (
                  <Marker
                    key={m.id}
                    position={[m.latitude, m.longitude]}
                    icon={getCustomMapIcon('mess')}
                  >
                    <Tooltip direction="top" offset={[0, -22]}>
                      {m.name} ({m.calcDist.toFixed(1)} km)
                    </Tooltip>
                    <Popup>
                      <div className="map-popup">
                        <span style={{ fontSize: 10, color: '#d97706', fontWeight: 800 }}>
                          STUDENT MESS & TIFFIN
                        </span>
                        <strong>{m.name}</strong>
                        <span>{m.priceRange}</span>
                        <span>{m.timing}</span>
                        <span><strong>{m.calcDist.toFixed(1)} km</strong> from {selected.shortName}</span>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <a href={`tel:${m.phone}`} style={{ color: 'var(--coral)', fontWeight: 600, fontSize: 12 }}>
                            📞 {m.phone}
                          </a>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${m.name}, ${m.address}, Pune`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="google-maps-btn"
                          >
                            Google Maps ↗
                          </a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Laundry Services */}
                {(activeTab === 'laundry' || activeTab === 'other_options') && nearbyLaundry.map(s => (
                  <Marker
                    key={s.id}
                    position={[s.latitude, s.longitude]}
                    icon={getCustomMapIcon('laundry')}
                  >
                    <Tooltip direction="top" offset={[0, -22]}>
                      {s.name} ({s.calcDist.toFixed(1)} km)
                    </Tooltip>
                    <Popup>
                      <div className="map-popup">
                        <span style={{ fontSize: 10, color: '#06b6d4', fontWeight: 800 }}>LAUNDROMAT & DRY CLEAN</span>
                        <strong>{s.name}</strong>
                        <span>{s.priceRange} · {s.timing}</span>
                        <span><strong>{s.calcDist.toFixed(1)} km</strong> from {selected.shortName}</span>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <a href={`tel:${s.phone}`} style={{ color: 'var(--coral)', fontWeight: 600, fontSize: 12 }}>📞 Call</a>
                          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}`} target="_blank" rel="noopener noreferrer" className="google-maps-btn">Google Maps ↗</a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Medical Services */}
                {(activeTab === 'medical' || activeTab === 'other_options') && nearbyMedical.map(s => (
                  <Marker
                    key={s.id}
                    position={[s.latitude, s.longitude]}
                    icon={getCustomMapIcon('medical')}
                  >
                    <Tooltip direction="top" offset={[0, -22]}>
                      {s.name} ({s.calcDist.toFixed(1)} km)
                    </Tooltip>
                    <Popup>
                      <div className="map-popup">
                        <span style={{ fontSize: 10, color: '#ef4444', fontWeight: 800 }}>MEDICAL & EMERGENCY</span>
                        <strong>{s.name}</strong>
                        <span>{s.priceRange} · {s.timing}</span>
                        <span><strong>{s.calcDist.toFixed(1)} km</strong> from {selected.shortName}</span>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <a href={`tel:${s.phone}`} style={{ color: 'var(--coral)', fontWeight: 600, fontSize: 12 }}>📞 Emergency Call</a>
                          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}`} target="_blank" rel="noopener noreferrer" className="google-maps-btn">Google Maps ↗</a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* DMart & JioMart Supermarts */}
                {(activeTab === 'marts' || activeTab === 'other_options') && nearbyMarts.map(s => {
                  const isDMart = s.name.toLowerCase().includes('dmart');
                  const isJioMart = s.name.toLowerCase().includes('jiomart') || s.name.toLowerCase().includes('smart');
                  return (
                    <Marker
                      key={s.id}
                      position={[s.latitude, s.longitude]}
                      icon={getCustomMapIcon('mart')}
                    >
                      <Tooltip direction="top" offset={[0, -22]}>
                        🛒 {s.name} ({s.calcDist.toFixed(1)} km)
                      </Tooltip>
                      <Popup>
                        <div className="map-popup">
                          <span style={{ fontSize: 10, color: isDMart ? '#059669' : isJioMart ? '#2563eb' : '#10b981', fontWeight: 800 }}>
                            {isDMart ? '🛒 OFFICIAL DMART' : isJioMart ? '🛍️ JIOMART / SMART' : 'SUPERMARKET'}
                          </span>
                          <strong>{s.name}</strong>
                          <span>{s.address}</span>
                          <span>{s.timing}</span>
                          <span><strong>{s.calcDist.toFixed(1)} km</strong> from {selected.shortName}</span>
                          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <a href={`tel:${s.phone}`} style={{ color: 'var(--coral)', fontWeight: 600, fontSize: 12 }}>📞 Call</a>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="google-maps-btn"
                            >
                              Google Maps ↗
                            </a>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
              )}
            </div>

            {/* Content Area - Displays One Category Cleanly Instead of Everything at the Same Time */}
            <div style={{ marginTop: 24 }}>

              {/* TAB 1: Hostels & PGs Only */}
              {activeTab === 'hostels' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 18, margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Home size={19} color="var(--coral)" />
                      Verified Hostels & PGs {formatRadiusLabel(hostelsResult, selected.shortName)} ({nearbyListings.length})
                    </h3>
                    <button className="text-action" onClick={() => setActiveTab('other_options')} style={{ fontSize: 13 }}>
                      See other options <ArrowRight size={14} />
                    </button>
                  </div>
                  {nearbyListings.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 14 }}>
                      {nearbyListings.map(l => (
                        <div key={l.id} className="nearby-listing-row" onClick={() => go(`listing/${l.id}`)}>
                          {l.hasRealPhotos && l.image ? (
                            <img
                              src={l.image}
                              alt={l.title}
                              className="nearby-listing-img"
                              loading="lazy"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="nearby-listing-fallback-icon">
                              {l.category === 'Hostel' ? '🏢' : l.category === 'Flat' ? '🏠' : l.category === 'Mess' ? '🍽️' : l.category === 'Laundry' ? '🧺' : '🛏️'}
                            </div>
                          )}
                          <div className="listing-info">
                            <strong>{l.title}</strong>
                            <div className="listing-meta-tags">
                              <span className="nearby-badge nearby-badge-dist">
                                <MapPin size={11} /> {l.calcDist.toFixed(1)} km from campus
                              </span>
                              <span>{l.locality}</span>
                              <span>·</span>
                              <span>{l.roomType}</span>
                              {l.source && (
                                <span style={{ fontSize: 10, background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                                  ✓ {l.source}
                                </span>
                              )}
                            </div>
                            <div className="listing-price-row">
                              <span style={{ color: 'var(--coral)', fontWeight: 800 }}>
                                ₹{l.price.toLocaleString('en-IN')}<small style={{ fontWeight: 500, color: 'var(--muted)' }}>/mo</small>
                              </span>
                              <span className="nearby-badge nearby-badge-spots">
                                <Users size={11} /> {l.available} spots open
                              </span>
                            </div>
                          </div>
                          <ArrowRight size={17} style={{ marginLeft: 'auto', color: 'var(--coral)', flexShrink: 0 }} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)', fontSize: 14, padding: '24px 0', textAlign: 'center' }}>
                      No verified hostels recorded within 2 km of {selected.shortName}.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 2: Student Messes Only */}
              {activeTab === 'messes' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 18, margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Utensils size={19} color="#d97706" />
                      Student Messes & Daily Tiffins {formatRadiusLabel(messesResult, selected.shortName)} ({nearbyMesses.length})
                    </h3>
                    <button className="text-action" onClick={() => setActiveTab('other_options')} style={{ fontSize: 13 }}>
                      See other options <ArrowRight size={14} />
                    </button>
                  </div>
                  {nearbyMesses.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
                      {nearbyMesses.map(m => (
                        <NearbyServiceCard key={m.id} service={m} />
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)', fontSize: 14, padding: '24px 0', textAlign: 'center' }}>
                      No recorded student messes within 3 km of {selected.shortName}.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 3: Laundry Services Only */}
              {activeTab === 'laundry' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 18, margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Shirt size={19} color="#06b6d4" />
                      Laundromats & Dry Cleaning {formatRadiusLabel(laundryResult, selected.shortName)} ({nearbyLaundry.length})
                    </h3>
                    <button className="text-action" onClick={() => setActiveTab('other_options')} style={{ fontSize: 13 }}>
                      See other options <ArrowRight size={14} />
                    </button>
                  </div>
                  {nearbyLaundry.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
                      {nearbyLaundry.map(s => (
                        <NearbyServiceCard key={s.id} service={s} />
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)', fontSize: 14, padding: '24px 0', textAlign: 'center' }}>
                      No laundromats recorded within 3 km of {selected.shortName}.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 4: Medical Clinics Only */}
              {activeTab === 'medical' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 18, margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <HeartPulse size={19} color="#ef4444" />
                      Medical Clinics & Emergency Care {formatRadiusLabel(medicalResult, selected.shortName)} ({nearbyMedical.length})
                    </h3>
                    <button className="text-action" onClick={() => setActiveTab('other_options')} style={{ fontSize: 13 }}>
                      See other options <ArrowRight size={14} />
                    </button>
                  </div>
                  {nearbyMedical.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
                      {nearbyMedical.map(s => (
                        <NearbyServiceCard key={s.id} service={s} />
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)', fontSize: 14, padding: '24px 0', textAlign: 'center' }}>
                      No medical clinics recorded within 3 km of {selected.shortName}.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 5: DMart & JioMart Supermarts Only */}
              {activeTab === 'marts' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 18, margin: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <ShoppingBag size={19} color="#10b981" />
                      DMart, Marts & Groceries {formatRadiusLabel(martsResult, selected.shortName)} ({nearbyMarts.length})
                    </h3>
                    <button className="text-action" onClick={() => setActiveTab('other_options')} style={{ fontSize: 13 }}>
                      See other options <ArrowRight size={14} />
                    </button>
                  </div>
                  {nearbyMarts.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
                      {nearbyMarts.map(s => (
                        <NearbyServiceCard key={s.id} service={s} />
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)', fontSize: 14, padding: '24px 0', textAlign: 'center' }}>
                      No DMart or JioMart stores recorded within 3 km of {selected.shortName}.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 5: "See Other Options" - Comprehensively Explains ALL Student Options */}
              {activeTab === 'other_options' && (
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <p className="eyebrow">COMPREHENSIVE STUDENT ECOSYSTEM</p>
                    <h3 style={{ fontSize: 20, margin: '4px 0 6px' }}>
                      All Student Living Options for {selected.name}
                    </h3>
                    <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>
                      Showing at least 4 verified options per service (checking 2 km first, then expanding to 3 km if needed).
                    </p>
                  </div>

                  <div className="see-other-options-grid">
                    {/* Option 0: DMart & JioMart Supermarts */}
                    <div className="see-other-card" onClick={() => setActiveTab('marts')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                          <ShoppingBag size={22} />
                        </div>
                        <div>
                          <h4>DMart & JioMart Supermarts</h4>
                          <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>{nearbyMarts.length} supermarkets nearby</span>
                        </div>
                      </div>
                      <p>
                        Official DMart Ready, DMart Superstores, and Reliance JioMart stores for groceries, daily essentials, and snacks.
                      </p>
                      <div className="see-other-card-footer">
                        <span>Wholesale student pricing</span>
                        <span>Open Marts <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 1: Hostels & PGs */}
                    <div className="see-other-card" onClick={() => setActiveTab('hostels')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #e67555)' }}>
                          <Home size={22} />
                        </div>
                        <div>
                          <h4>Hostels & PGs</h4>
                          <span style={{ fontSize: 12, color: 'var(--coral)', fontWeight: 600 }}>{nearbyListings.length} verified stays nearby</span>
                        </div>
                      </div>
                      <p>
                        Verified student accommodation, private & twin-sharing rooms with Wi-Fi, food, zero brokerage, and security deposits.
                      </p>
                      <div className="see-other-card-footer">
                        <span>Average ₹7,200 – ₹9,000/mo</span>
                        <span>Open Option <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 2: Student Messes & Tiffins */}
                    <div className="see-other-card" onClick={() => setActiveTab('messes')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                          <Utensils size={22} />
                        </div>
                        <div>
                          <h4>Messes & Daily Tiffins</h4>
                          <span style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>{nearbyMesses.length} dining options</span>
                        </div>
                      </div>
                      <p>
                        Authentic Maharashtrian & North Indian unlimited thalis, monthly meal cards, Sunday feasts, and hostel doorstep tiffin delivery.
                      </p>
                      <div className="see-other-card-footer">
                        <span>₹1,500 – ₹2,800/month</span>
                        <span>Open Option <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 3: Laundry & Laundromats */}
                    <div className="see-other-card" onClick={() => setActiveTab('laundry')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #06b6d4, #0891b2)' }}>
                          <Shirt size={22} />
                        </div>
                        <div>
                          <h4>Laundry & Dry Clean</h4>
                          <span style={{ fontSize: 12, color: '#06b6d4', fontWeight: 600 }}>{nearbyLaundry.length} services nearby</span>
                        </div>
                      </div>
                      <p>
                        Per-kilogram automatic wash and steam fold, quick 4-hour express student turnaround, and monthly laundry subscriptions.
                      </p>
                      <div className="see-other-card-footer">
                        <span>₹40 – ₹60/kg express</span>
                        <span>Open Option <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 4: Medical & Emergency */}
                    <div className="see-other-card" onClick={() => setActiveTab('medical')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                          <HeartPulse size={22} />
                        </div>
                        <div>
                          <h4>Medical & Emergency Care</h4>
                          <span style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>{nearbyMedical.length} clinics & pharmacies</span>
                        </div>
                      </div>
                      <p>
                        24/7 round-the-clock pharmacies, student health clinics, emergency ambulance contacts, and subsidized college medical centres.
                      </p>
                      <div className="see-other-card-footer">
                        <span>24/7 Emergency Support</span>
                        <span>Open Option <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 5: Flatmate Matching */}
                    <div className="see-other-card" onClick={() => go('flatmates')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}>
                          <Users size={22} />
                        </div>
                        <div>
                          <h4>Flatmate Matching</h4>
                          <span style={{ fontSize: 12, color: '#8b5cf6', fontWeight: 600 }}>Verified Student Profiles</span>
                        </div>
                      </div>
                      <p>
                        Find roommates from {selected.shortName} who match your budget, sleep schedule, study habits, and dietary preferences.
                      </p>
                      <div className="see-other-card-footer">
                        <span>Module 2 · Matching Tool</span>
                        <span>Find Flatmate <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>

                    {/* Option 6: Student Expense Estimator */}
                    <div className="see-other-card" onClick={() => go('expense-estimator')}>
                      <div className="see-other-card-header">
                        <div className="see-other-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                          <Calculator size={22} />
                        </div>
                        <div>
                          <h4>Campus Expense Estimator</h4>
                          <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>Real Pune Costs</span>
                        </div>
                      </div>
                      <p>
                        Simulate total recurring monthly budget for {selected.shortName} including rent, mess, laundry, Wi-Fi, and daily travel expenses.
                      </p>
                      <div className="see-other-card-footer">
                        <span>Module 4 · Budget Tool</span>
                        <span>Estimate Costs <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div id="all-colleges-list" className="colleges-list" style={{ scrollMarginTop: 85 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 16px' }}>All Pune Campuses & Institutions</h2>
          <div className="college-grid">
            {puneColleges.map(c => (
              <CollegeCard
                key={c.id}
                college={c}
                onSelect={handleSelectCollege}
                selected={selected?.id === c.id}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
