/**
 * @file Essential Student Services directory (Module 3).
 * Filters Pune mess, laundry, library, medical, and grocery services by category,
 * campus proximity (2–3 km adaptive radius), and verified Google Maps real photos.
 */
import { GoogleMapView } from '../components/google-map-view'
import { useEffect, useState } from 'react'
import { MapPin, Phone, Clock, Star, Search, ExternalLink, GraduationCap, Camera } from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer, Tooltip } from 'react-leaflet'
import type { LatLngExpression } from 'leaflet'
import { isRealPhone, puneServices, puneColleges, type Service } from '../data-pune'
import { getCustomMapIcon } from '../utils/map-icons'

const CATEGORY_LABELS: Record<string, string> = {
  mess: '🍽️ Mess & Tiffin',
  laundry: '👕 Laundry & Dry Cleaning',
  library: '📚 Libraries & Abhyasikas',
  medical: '🏥 Medical & Hospitals',
  grocery: '🛒 Grocery & Supermarket',
  salon: '✂️ Salons & Grooming'
}

const CATEGORY_COLORS: Record<string, string> = {
  mess: '#e67555',
  laundry: '#06b6d4',
  library: '#6366f1',
  medical: '#ef4444',
  grocery: '#4a9e7d',
  salon: '#8b5cf6'
}

function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * 111.32
  const dLon = (lon2 - lon1) * 111.32 * Math.cos(lat1 * (Math.PI / 180))
  return Math.sqrt(dLat * dLat + dLon * dLon)
}

/** Renders an individual verified service card with image fallback, campus badge, and Maps/call links. */
function ServiceCard({
  service,
  distanceKm,
  campusShortName,
}: {
  service: Service
  distanceKm?: number
  campusShortName?: string
}) {
  const [imgError, setImgError] = useState(false)
  const hasImage = Boolean(
    service.image &&
    service.image.trim().length > 0 &&
    service.hasRealPhoto !== false &&
    !imgError
  )
  return (
    <article className="service-detail-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ position: 'relative', width: '100%', height: 160, background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {hasImage ? (
          <img
            src={service.image}
            alt={service.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '16px', color: '#475569' }}>
            <span style={{ fontSize: 30, display: 'block', marginBottom: 4 }}>
              {service.category === 'mess' ? '🍽️' : service.category === 'laundry' ? '👕' : service.category === 'library' ? '📚' : service.category === 'medical' ? '🏥' : '🛒'}
            </span>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#0F2942', display: 'block' }}>
              {imgError ? 'Image not loaded due to network' : service.locality || 'Pune'}
            </span>
          </div>
        )}
        <span
          className="service-cat-badge"
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(4px)',
            color: CATEGORY_COLORS[service.category] || '#4f46e5',
            fontWeight: 700,
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
          }}
        >
          {CATEGORY_LABELS[service.category] || service.category}
        </span>
        {service.rating !== null && service.rating > 0 && (
          <span
            className="service-rating"
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(4px)',
              padding: '3px 8px',
              borderRadius: 14,
              fontWeight: 700,
              boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
            }}
          >
            <Star size={12} fill="#d97706" color="#d97706" /> {service.rating}
          </span>
        )}
      </div>

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}>
        <h3 style={{ margin: 0 }}>{service.name}</h3>

        {(service.collegeName || distanceKm !== undefined) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '2px 0 4px', flexWrap: 'wrap' }}>
            {distanceKm !== undefined && campusShortName ? (
              <span style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#1e40af',
                background: '#eff6ff',
                border: '1px solid #dbeafe',
                padding: '2px 8px',
                borderRadius: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}>
                <MapPin size={11} /> {distanceKm.toFixed(1)} km from {campusShortName}
              </span>
            ) : service.collegeName ? (
              <span style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#4338ca',
                background: '#eef2ff',
                padding: '2px 8px',
                borderRadius: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}>
                <GraduationCap size={12} /> Near {service.collegeName}
              </span>
            ) : null}
            {service.source && (
              <span style={{
                fontSize: 10,
                fontWeight: 600,
                color: '#15803d',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                padding: '1px 6px',
                borderRadius: 4
              }}>
                ✓ {service.source}
              </span>
            )}
          </div>
        )}

        <p className="service-address" style={{ margin: 0 }}><MapPin size={13} /> {service.address}</p>
        <p className="service-timing" style={{ margin: 0 }}><Clock size={13} /> {service.timing}</p>
        <p className="service-desc" style={{ margin: '4px 0 0', flex: 1 }}>{service.description}</p>
        <div className="service-footer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 10, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <span className="service-price">{service.priceRange}</span>
          <div style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'center' }}>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${service.name}, ${service.address}, Pune`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="outline-button shrink-0 whitespace-nowrap"
              style={{ fontSize: 12, padding: '7px 12px' }}
              title="Open on Google Maps"
            >
              🗺️ Maps <ExternalLink size={11} />
            </a>
            {isRealPhone(service.phone) ? (
              <a
                href={`tel:${service.phone}`}
                className="outline-button service-call flex-1 justify-center whitespace-nowrap"
                style={{ fontSize: 12, padding: '7px 12px' }}
              >
                <Phone size={13} className="shrink-0" /> {service.phone}
              </a>
            ) : (
              <span
                className="outline-button service-call flex-1 cursor-default justify-center whitespace-nowrap text-slate-400 opacity-80"
                style={{ fontSize: 12, padding: '7px 12px' }}
                title="Phone number not listed"
              >
                <Phone size={13} className="shrink-0" /> Not available
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export function EnhancedServicesPage({ initialCategory = '' }: { initialCategory?: string }) {
  const categories = ['all', 'mess', 'laundry', 'library', 'medical', 'grocery', 'salon']
  const [activeCategory, setActiveCategory] = useState<string>(
    initialCategory && categories.includes(initialCategory.toLowerCase())
      ? initialCategory.toLowerCase()
      : 'all'
  )
  const [selectedCollege, setSelectedCollege] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [realPhotosOnly, setRealPhotosOnly] = useState(true)
  const [showMap, setShowMap] = useState(false)
  const [mapEngine, setMapEngine] = useState<'google' | 'leaflet'>('google')

  useEffect(() => {
    const next = initialCategory?.toLowerCase() || ''
    if (next && categories.includes(next)) {
      setActiveCategory(next)
    } else if (!next) {
      setActiveCategory('all')
    }
  }, [initialCategory])

  const selectedCampus = selectedCollege !== 'all'
    ? puneColleges.find(c => c.name === selectedCollege) || null
    : null

  const hasVerifiedImage = (s: Service) =>
    Boolean(s.image && s.image.trim().length > 0 && s.hasRealPhoto !== false)

  const validServices = puneServices.filter(s =>
    ['mess', 'laundry', 'library', 'medical', 'grocery', 'salon'].includes(s.category)
  )

  const totalRealPhotoCount = validServices.filter(hasVerifiedImage).length

  const baseMatches = validServices.filter(s => {
    if (realPhotosOnly && !hasVerifiedImage(s)) return false
    if (activeCategory !== 'all' && s.category !== activeCategory) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        s.name.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        (s.collegeName && s.collegeName.toLowerCase().includes(q))
      )
    }
    return true
  })

  const filteredWithDist: Array<Service & { calcDist?: number }> = selectedCampus
    ? (() => {
        const sorted = baseMatches
          .map(s => ({
            ...s,
            calcDist: calcDistanceKm(selectedCampus.latitude, selectedCampus.longitude, s.latitude, s.longitude)
          }))
          .sort((a, b) => a.calcDist - b.calcDist)
        const within2Km = sorted.filter(s => s.calcDist <= 2.0)
        if (within2Km.length >= 4) return within2Km
        const within3Km = sorted.filter(s => s.calcDist <= 3.0)
        if (within3Km.length >= 4) return within3Km
        return sorted.slice(0, Math.min(4, sorted.length))
      })()
    : baseMatches

  const filtered = filteredWithDist
  const mapCenter: LatLngExpression = selectedCampus
    ? [selectedCampus.latitude, selectedCampus.longitude]
    : [18.5204, 73.8567]

  return (
    <section className="page-section">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MODULE 3 · ESSENTIAL SERVICES</p>
          <h1>Everyday Student Services across Pune</h1>
          <p>Verified tiffin services, laundromats, 24/7 study libraries (abhyasikas), pharmacies, and groceries near colleges.</p>
        </div>
        <div className="college-category-tabs" role="group" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`college-tab-btn ${!showMap ? 'active' : ''}`}
            onClick={() => setShowMap(false)}
          >
            List View ({filtered.length})
          </button>
          <button
            type="button"
            className={`college-tab-btn ${showMap ? 'active' : ''}`}
            onClick={() => setShowMap(true)}
          >
            Map View
          </button>
        </div>
      </div>

      {/* College Proximity Filter Bar */}
      <div style={{
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        padding: '10px 16px',
        borderRadius: 14,
        marginBottom: 16,
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#334155' }}>
          <GraduationCap size={17} color="#4f46e5" /> Filter by Campus Proximity:
        </div>
        <select
          value={selectedCollege}
          onChange={e => setSelectedCollege(e.target.value)}
          style={{
            padding: '7px 14px',
            borderRadius: 20,
            border: '1px solid #cbd5e1',
            fontSize: 13,
            fontWeight: 500,
            background: '#ffffff',
            color: '#1e293b',
            cursor: 'pointer',
            minWidth: 260
          }}
        >
          <option value="all">📍 All Colleges & Pune City (Show All)</option>
          {puneColleges.map(c => (
            <option key={c.id} value={c.name}>{c.shortName} — {c.name}</option>
          ))}
        </select>
        {selectedCollege !== 'all' && (
          <button
            type="button"
            className="outline-button"
            style={{ fontSize: 12, padding: '5px 12px', borderRadius: 16 }}
            onClick={() => setSelectedCollege('all')}
          >
            Clear Campus Filter ✕
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
        <div className="services-category-tabs" style={{ marginBottom: 0, flex: 1 }}>
          {categories.map(cat => (
            <button
              key={cat}
              className={`service-tab ${activeCategory === cat ? 'service-tab-active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === 'all' ? '✨ All Services' : CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRealPhotosOnly(prev => !prev)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 20,
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            border: realPhotosOnly ? '1px solid #059669' : '1px solid #cbd5e1',
            background: realPhotosOnly ? '#ecfdf5' : '#ffffff',
            color: realPhotosOnly ? '#047857' : '#475569',
            whiteSpace: 'nowrap'
          }}
          title="Filter services with verified Google Maps photos"
        >
          <Camera size={14} />
          {realPhotosOnly ? `Real Photos Only (${totalRealPhotoCount})` : `All Services (${validServices.length})`}
        </button>
        <div style={{ position: 'relative', minWidth: 240 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--muted)' }} />
          <input
            type="text"
            placeholder="Search service, area, college..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              padding: '8px 12px 8px 32px',
              border: '1px solid var(--line)',
              borderRadius: 20,
              fontSize: 13,
              width: '100%',
              background: '#fff'
            }}
          />
        </div>
      </div>

      {showMap && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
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
      )}

      {showMap ? (
        <div className="services-map-wrap">
          {mapEngine === 'google' ? (
            <GoogleMapView
              center={{ lat: mapCenter[0], lng: mapCenter[1] }}
              zoom={13}
              onSwitchToOsm={() => setMapEngine('leaflet')}
              markers={filtered.map(s => {
                const isDMart = s.name.toLowerCase().includes('dmart');
                const isJioMart = s.name.toLowerCase().includes('jiomart') || s.name.toLowerCase().includes('smart');
                const badgeColor = isDMart ? '#059669' : isJioMart ? '#2563eb' : (CATEGORY_COLORS[s.category] || '#0891b2');
                const badgeText = isDMart ? '🛒 OFFICIAL DMART' : isJioMart ? '🛍️ JIOMART / SMART' : (CATEGORY_LABELS[s.category] || s.category);
                return {
                  id: s.id,
                  position: { lat: s.latitude, lng: s.longitude },
                  title: s.name,
                  category: isDMart || isJioMart ? 'mart' : s.category,
                  infoHtml: `
                    <div style="font-weight: 800; color: ${badgeColor}; font-size: 11px; text-transform: uppercase;">${badgeText}</div>
                    <div style="font-weight: 700; font-size: 14px; margin: 3px 0 2px;">${s.name}</div>
                    <div style="color: #64748b; font-size: 12px;">${s.address}</div>
                    <div style="color: #475569; font-size: 12px; margin: 2px 0 8px;"><strong>${s.priceRange}</strong>${s.rating !== null && s.rating > 0 ? ` · ⭐ ${s.rating}` : ''} · ${s.timing}</div>
                    <div style="display: flex; gap: 6px;">
                      ${isRealPhone(s.phone) ? `<a href="tel:${s.phone}" style="background: #f1f5f9; color: #1e293b; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">📞 Call</a>` : `<span style="background: #f8fafc; color: #94a3b8; padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 600;">Phone not available</span>`}
                      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}" target="_blank" rel="noopener noreferrer" style="background: ${badgeColor}; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">Google Maps ↗</a>
                    </div>
                  `
                };
              })}
              className="leaflet-map services-full-map"
            />
          ) : (
          <MapContainer center={mapCenter} zoom={13} scrollWheelZoom className="leaflet-map services-full-map">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {filtered.map(s => (
              <Marker key={s.id} position={[s.latitude, s.longitude]} icon={getCustomMapIcon(s.category)}>
                <Tooltip direction="top" offset={[0, -22]}>
                  {s.name}
                </Tooltip>
                <Popup>
                  <div className="map-popup">
                    <strong>{s.name}</strong>
                    <span>{CATEGORY_LABELS[s.category] || s.category}</span>
                    <span>{s.address}</span>
                    <span>{s.timing}</span>
                    <span><strong>{s.priceRange}</strong>{s.rating !== null && s.rating > 0 ? ` · ⭐ ${s.rating}` : ''}</span>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      {isRealPhone(s.phone) ? (
                        <a href={`tel:${s.phone}`} style={{ color: 'var(--coral)', fontWeight: 600, fontSize: 12 }}>
                          📞 Call {s.phone}
                        </a>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: 12 }}>Phone not available</span>
                      )}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, Pune`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="google-maps-btn"
                      >
                        🗺️ Maps
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          )}
        </div>
      ) : (
        <div className="services-grid">
          {filteredWithDist.length ? (
            filteredWithDist.map(s => (
              <ServiceCard
                key={s.id}
                service={s}
                distanceKm={s.calcDist}
                campusShortName={selectedCampus?.shortName}
              />
            ))
          ) : (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <p>No services found matching your criteria. Try switching category tabs or clearing your search / college filter.</p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
