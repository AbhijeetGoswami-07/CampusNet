/**
 * @file Shared CampusNest UI components.
 * Includes Navbar, Footer, SearchBar, CategorySelector, ListingCard, FilterSidebar,
 * ComparisonTable, CostBreakdown, ImageGallery, MapView, and Enquiry/Report modals.
 */
import { Component, ErrorInfo, ReactNode, useEffect, useRef, useState } from 'react'
import { ArrowRight, BadgeCheck, Building2, Camera, CheckCircle2, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Command as CommandIcon, Expand, ExternalLink, Heart, LogOut, MapPin, Menu, Phone, Plus, Scale, Search, ShieldCheck, Square, Star, User, Wifi, X } from 'lucide-react'
import { isListingCompared, isListingSaved, notifyToast, normalizeIndianPhone, requestPhoneOtpChallenge, toggleComparedListing, toggleCompareWithToast, toggleSaved, verifyPhoneOtpChallenge, getComparedListings, clearComparedListings, findLocalListingById, getProviderDraftListings } from './data'
import { MapContainer, Marker, Popup, TileLayer, Tooltip as LeafletTooltip } from 'react-leaflet'
import type { LatLngExpression } from 'leaflet'
import { puneListings } from './data-pune'
import { getCustomMapIcon } from './utils/map-icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { QuickSearchCommand } from '@/components/quick-search-command'
import PillNav, { type PillNavItem } from '@/components/PillNav'

export type LegalVerificationInfo = {
  ownerLegalName: string;
  ownershipRole: string;
  contactPhone: string;
  registrationType: string;
  registrationNumber: string;
  policeVerification: boolean;
  fireSafetyNoc: boolean;
  agreementType: string;
  noticePeriodDays: number;
  depositRefundDays: number;
  proofFileName?: string;
  declarationAccepted: boolean;
  verificationTier?: 'admin_verified' | 'documents_submitted' | 'pending_review';
  submittedAt?: string;
}

/** Masks sensitive middle digits of registration/tax IDs for public student & parent viewing. */
export function maskLegalRef(value?: string): string {
  const clean = String(value || '').trim()
  if (!clean) return 'On file'
  if (clean.length <= 5) return `${clean.slice(0, 2)}***`
  return `${clean.slice(0, 4)}${'*'.repeat(Math.min(6, clean.length - 8))}${clean.slice(-4)}`
}

export type Listing = {
  id: string;
  title: string;
  category: string;
  locality: string;
  city: string;
  latitude: number;
  longitude: number;
  price: number;
  foodCost: number | null;
  electricityCost: number | null;
  wifiCost: number | null;
  laundryCost: number | null;
  maintenanceCost: number | null;
  travelCost: number | null;
  securityDeposit: number | null;
  distance: number | null;
  rating: number | null;
  lastVerifiedAt: string | null;
  available: number;
  total: number;
  roomType: string;
  genderPreference: string;
  image: string;
  images?: string[];
  hasRealPhotos?: boolean;
  mapsUrl?: string;
  phoneNumber?: string;
  address?: string;
  userRatingCount?: number;
  verified: boolean;
  verificationStatus?: string;
  legalInfo?: LegalVerificationInfo;
  description?: string;
  food: boolean;
  laundry: boolean;
  wifi: boolean;
  collegeName?: string;
  source?: string;
}

export const sampleListings: Listing[] = puneListings.map(p => ({
  ...p,
  source: p.source || 'Google Maps Verified',
  collegeName: p.collegeName,
  hasRealPhotos: Boolean(p.hasRealPhotos && p.images && p.images.length > 0),
  images: p.images || (p.image ? [p.image] : []),
  image: (p.images && p.images[0]) || p.image || '',
  mapsUrl: p.mapsUrl || (p.latitude && p.longitude ? `https://www.google.com/maps?q=${p.latitude},${p.longitude}+(${encodeURIComponent(p.title)})` : undefined),
  phoneNumber: p.phoneNumber,
  address: p.address,
  userRatingCount: p.userRatingCount
}))

export { findLocalListingById, getProviderDraftListings }

export function Navbar({ onNavigate, active = 'home', signedIn = false, role, onLogout }: { onNavigate: (page: string) => void; active?: string; signedIn?: boolean; role?: 'student' | 'provider' | 'admin' | null; onLogout?: () => void }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [comparedCount, setComparedCount] = useState(() => {
    try {
      const raw = localStorage.getItem('campusnet_compared_listings')
      return raw ? JSON.parse(raw).length : 0
    } catch {
      return 0
    }
  })

  useEffect(() => {
    const handleCompareSync = () => {
      try {
        const raw = localStorage.getItem('campusnet_compared_listings')
        setComparedCount(raw ? JSON.parse(raw).length : 0)
      } catch {
        setComparedCount(0)
      }
    }
    window.addEventListener('campusnet_compare_change', handleCompareSync)
    return () => window.removeEventListener('campusnet_compare_change', handleCompareSync)
  }, [])

  const navTo = (page: string) => {
    setMobileMenuOpen(false)
    onNavigate(page)
  }

  const navItems = [
    { key: 'search', label: 'Find a home' },
    { key: 'compare', label: 'Compare', badge: comparedCount },
    { key: 'flatmates', label: 'Flatmates' },
    { key: 'services', label: 'Services' },
    { key: 'expense-estimator', label: 'Expenses' },
    { key: 'map', label: 'Map' },
    { key: 'colleges', label: 'Colleges' },
    { key: 'safety', label: 'Safety' },
    { key: 'about', label: 'About' },
  ]

  const pillItems: PillNavItem[] = navItems.map((item) => ({
    label: item.badge ? `${item.label} (${item.badge})` : item.label,
    href: `#${item.key}`,
  }))
  const normalizedActive = active === 'expenses' ? 'expense-estimator' : active
  const activeHref = navItems.some((item) => item.key === normalizedActive)
    ? `#${normalizedActive}`
    : ''

  return (
    <>
      <QuickSearchCommand
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onNavigate={navTo}
        listings={sampleListings}
      />

      <header className="site-nav">
        <button className="wordmark" onClick={() => navTo('home')}>
          <span className="wordmark-mark">CN</span>Campus<span>Nest</span>
        </button>

        <div className="pill-nav-desktop-wrap">
          <PillNav
            items={pillItems}
            activeHref={activeHref}
            onItemClick={(item, _idx, event) => {
              event.preventDefault()
              const target = (item.href || '').replace(/^#/, '')
              if (target) navTo(target)
            }}
            theme="light"
            layout="joined"
            itemStyle="pill"
            hoverEffect="fill"
            indicator="dot"
            surface="glass"
            size="sm"
            highlightColor="#F97316"
            highlightTextColor="#FFFFFF"
            barColor="rgba(241, 245, 249, 0.88)"
            textColor="#0F2942"
            collapse="auto"
            ariaLabel="Main navigation"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-slate-200 bg-slate-50/90 px-2.5 text-xs font-semibold text-[#0F2942] shadow-sm hover:border-slate-300 hover:bg-white sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5 text-[#F97316]" />
                <span className="hidden xl:inline">Quick jump</span>
                <kbd className="inline-flex h-5 items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 font-mono text-[10px] font-semibold text-slate-500">
                  <CommandIcon className="h-2.5 w-2.5" />K
                </kbd>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Quick search campuses, localities & homes (Ctrl+K)</TooltipContent>
          </Tooltip>

          {signedIn ? (
            <div className="nav-account">
              <button
                className="nav-role-badge"
                onClick={() => navTo(`${role ?? 'student'}-dashboard`)}
                title={`Open ${role ? role.charAt(0).toUpperCase() + role.slice(1) : 'Student'} Workspace`}
              >
                <User size={13} />
                <span style={{ textTransform: 'capitalize' }}>{role ?? 'Student'}</span>
                <ChevronRight size={12} style={{ opacity: 0.6 }} />
              </button>
              <button
                className="nav-logout-btn"
                onClick={onLogout}
                title="Log out of your account"
              >
                <LogOut size={13} />
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <button className="nav-login" onClick={() => navTo('login')}>Sign in <ArrowRight size={15} /></button>
          )}

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="mobile-nav-toggle h-9 w-9 rounded-lg border-slate-200 bg-white text-[#0F2942]"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] border-l border-slate-200 bg-white p-6">
              <SheetHeader className="border-b border-slate-100 pb-4 text-left">
                <SheetTitle className="flex items-center gap-2 font-heading text-lg font-extrabold text-[#0F2942]">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F2942] text-xs font-extrabold text-white">CN</span>
                  Campus<span className="text-[#F97316]">Nest</span>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-4 flex flex-col gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setCommandOpen(true)
                  }}
                  className="mb-2 w-full justify-start gap-2 border-slate-200 bg-slate-50 text-slate-700"
                >
                  <Search className="h-4 w-4 text-[#F97316]" />
                  <span>Quick search Pune...</span>
                </Button>

                {navItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navTo(item.key)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                      normalizedActive === item.key
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-[#0F2942]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge ? (
                      <Badge className="bg-[#F97316] text-white hover:bg-[#F97316]">{item.badge}</Badge>
                    ) : null}
                  </button>
                ))}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                {signedIn ? (
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      onClick={() => navTo(`${role ?? 'student'}-dashboard`)}
                      className="w-full bg-[#0F2942] text-white hover:bg-[#1E3A5F]"
                    >
                      <User className="h-4 w-4" />
                      <span className="capitalize">{role ?? 'Student'} Workspace</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        onLogout?.()
                      }}
                      className="w-full border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    onClick={() => navTo('login')}
                    className="w-full bg-[#F97316] font-bold text-white hover:bg-[#EA580C]"
                  >
                    Sign in <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </>
  )
}
export function Footer({ onNavigate }: { onNavigate: (page: string) => void }) {
  return (
    <footer className="site-footer">
      <button className="wordmark" onClick={() => onNavigate('home')}>
        <span className="wordmark-mark">CN</span>Campus<span>Nest</span>
      </button>
      <div>
        <button onClick={() => onNavigate('search')}>Accommodations</button>
        <button onClick={() => onNavigate('compare')}>Compare Homes</button>
        <button onClick={() => onNavigate('flatmates')}>Flatmates</button>
        <button onClick={() => onNavigate('services')}>Services</button>
        <button onClick={() => onNavigate('expense-estimator')}>Expenses</button>
        <button onClick={() => onNavigate('map')}>Map</button>
        <button onClick={() => onNavigate('colleges')}>Colleges</button>
        <button onClick={() => onNavigate('about')}>About</button>
        <button onClick={() => onNavigate('safety')}>Safety guidelines</button>
        <button onClick={() => onNavigate('register')}>List a property</button>
      </div>
      <small>© 2025 CampusNest Pune. Verified living, transparent decisions.</small>
    </footer>
  )
}
export function SearchBar({
  onSearch,
  defaultValue = ''
}: {
  onSearch?: (value: string) => void;
  defaultValue?: string;
}) {
  const [val, setVal] = useState(defaultValue)

  useEffect(() => {
    setVal(defaultValue)
  }, [defaultValue])

  return (
    <form
      className="proptech-search-bar component-search"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch?.(val)
      }}
    >
      <div className="search-input-field">
        <MapPin size={20} className="search-pin-icon" />
        <div className="search-input-text-wrap">
          <span className="search-input-label">CAMPUS OR LOCALITY</span>
          <input
            name="location"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            aria-label="Search by college or locality in Pune"
            placeholder="COEP, MIT-WPU, Symbiosis, Kothrud, Viman Nagar..."
          />
        </div>
      </div>
      <button aria-label="Search" type="submit" className="proptech-search-btn">
        <Search size={18} />
        <span>Search</span>
      </button>
    </form>
  )
}
export function VerificationBadge({ verified = true, status }: { verified?: boolean; status?: string }) {
  if (!verified && (status === 'documents_submitted' || status === 'address_verified')) {
    return (
      <span
        className="verification-badge"
        style={{ background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' }}
      >
        <ShieldCheck size={15} /> Legal Docs Submitted · Pending Admin
      </span>
    )
  }
  if (!verified) {
    return (
      <span
        className="verification-badge"
        style={{ background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1' }}
      >
        <ShieldCheck size={15} /> Pending Verification
      </span>
    )
  }
  return <span className="verification-badge"><BadgeCheck size={15} /> Verified</span>
}
export function VacancyStatus({ available, total }: { available: number; total: number }) { return <span className={available ? 'vacancy-status' : 'vacancy-status sold'}><span /> {available ? `${available} spot${available > 1 ? 's' : ''} available` : 'Currently full'} <small>of {total}</small></span> }
export function VacancyFreshness({ lastVerifiedAt }: { lastVerifiedAt: string | null }) { if (!lastVerifiedAt) return <span className="freshness-status outdated"><span /> Outdated <small>No confirmation yet</small></span>; const days = Math.floor((Date.now() - new Date(lastVerifiedAt).getTime()) / 86400000); const status = days <= 3 ? 'recent' : days <= 14 ? 'needs' : 'outdated'; const label = status === 'recent' ? 'Verified recently' : status === 'needs' ? 'Needs confirmation' : 'Outdated'; return <span className={`freshness-status ${status}`}><span /> {label} <small>Last confirmed {new Date(lastVerifiedAt).toLocaleDateString()}</small></span> }
export function RatingStars({
  rating,
  userRatingCount,
  source,
}: {
  rating?: number | null
  userRatingCount?: number | null
  source?: string
}) {
  if (rating === null || rating === undefined || rating <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Star size={13} /> No verified rating yet
      </span>
    )
  }
  return (
    <span className="rating-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={14} fill={star <= Math.round(rating) ? 'currentColor' : 'none'} />
      ))}
      <b>{rating}</b>
      {userRatingCount ? <small className="font-normal text-slate-500">({userRatingCount})</small> : null}
      {source ? <small className="font-normal text-slate-400">· {source}</small> : null}
    </span>
  )
}
function getGenderTag(pref?: string): string {
  if (!pref) return 'Co-ed'
  const lower = pref.toLowerCase()
  if (lower.includes('female') || lower.includes('women') || lower.includes('girl')) return 'Girls'
  if (lower.includes('male') || lower.includes('men') || lower.includes('boy')) return 'Boys'
  return 'Co-ed'
}

export function ListingCard({
  listing,
  onOpen,
  onSave,
  onCompare,
  compareSelected,
  saved
}: {
  listing: Listing;
  onOpen?: () => void;
  onSave?: () => void;
  onCompare?: () => void;
  compareSelected?: boolean;
  saved?: boolean;
}) {
  const [internalCompared, setInternalCompared] = useState(() => isListingCompared(listing.id))
  const [internalSaved, setInternalSaved] = useState(() => isListingSaved(listing.id))
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    const handleCompareSync = () => setInternalCompared(isListingCompared(listing.id))
    const handleSavedSync = () => setInternalSaved(isListingSaved(listing.id))
    window.addEventListener('campusnet_compare_change', handleCompareSync)
    window.addEventListener('campusnet_saved_change', handleSavedSync)
    return () => {
      window.removeEventListener('campusnet_compare_change', handleCompareSync)
      window.removeEventListener('campusnet_saved_change', handleSavedSync)
    }
  }, [listing.id])

  const isSelected = compareSelected !== undefined ? compareSelected : internalCompared
  const isSaved = saved !== undefined ? saved : internalSaved

  const handleCompareClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onCompare) {
      onCompare()
    } else {
      toggleCompareWithToast(listing.id)
    }
  }

  const handleSaveClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onSave) {
      onSave()
      return
    }
    const currentlySaved = isListingSaved(listing.id)
    void toggleSaved(listing.id, currentlySaved)
    setInternalSaved(!currentlySaved)
    notifyToast(currentlySaved ? 'Removed from your saved shortlist.' : 'Saved to your shortlist.', currentlySaved ? 'info' : 'success')
  }

  const gmapUrl = listing.mapsUrl || `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}+(${encodeURIComponent(listing.title)})`
  const hasReal = Boolean(listing.hasRealPhotos && listing.images && listing.images.length > 0 && !imgFailed)

  return (
    <article className="component-listing-card horizontal-card group">
      {hasReal ? (
        <div className="card-image-wrap" onClick={onOpen}>
          <img
            src={listing.images?.[0] || listing.image}
            alt={`${listing.title} real photo`}
            loading="lazy"
            className="listing-photo-img"
            onError={() => setImgFailed(true)}
          />
          <span className="card-category-badge">{listing.category}</span>
          <span className="real-photo-badge">
            <ShieldCheck size={11} /> Real Photos
          </span>
          <button
            type="button"
            className={`card-wishlist-overlay ${isSaved ? 'saved' : ''}`}
            onClick={handleSaveClick}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            title={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart size={16} fill={isSaved ? '#ef4444' : 'rgba(0,0,0,0.3)'} color={isSaved ? '#ef4444' : '#ffffff'} />
          </button>
        </div>
      ) : (
        <div className="card-image-wrap card-fallback-wrap" onClick={onOpen}>
          <div className="card-fallback-canvas architectural-card">
            <div className="fallback-category-icon">
              <Building2 size={32} color="#0F2942" />
            </div>
            <span className="fallback-locality">{listing.locality}, Pune</span>
            <span className="fallback-category-sub">{listing.category}</span>
            <a
              href={gmapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fallback-gmap-btn"
              onClick={(e) => e.stopPropagation()}
              title="View photos and location on Google Maps"
            >
              <ExternalLink size={12} /> View on Google Maps
            </a>
          </div>
          <span className="card-category-badge">{listing.category}</span>
          <button
            type="button"
            className={`card-wishlist-overlay ${isSaved ? 'saved' : ''}`}
            onClick={handleSaveClick}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            title={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart size={16} fill={isSaved ? '#ef4444' : 'rgba(0,0,0,0.3)'} color={isSaved ? '#ef4444' : '#ffffff'} />
          </button>
        </div>
      )}

      <div className="card-content">
        {/* Tier 1: Top Row (Clamped Title + Unified Verified Real Photos Shield Badge + Wishlist) */}
        <div>
          <div className="card-title-row">
            <div className="card-title-wrap">
              <h3 onClick={onOpen} className="card-title-text" title={listing.title}>
                {listing.title}
              </h3>
              {hasReal ? (
                <HoverCard openDelay={180} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => e.stopPropagation()}
                      className="verified-real-shield-badge cursor-help border-0"
                    >
                      <ShieldCheck size={13} /> Verified Real Photos
                    </button>
                  </HoverCardTrigger>
                  <HoverCardContent align="start" className="w-72 border-emerald-200 bg-white p-3.5 shadow-xl">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <ShieldCheck size={15} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-heading text-xs font-bold text-[#0F2942]">
                          Parent & Student Safety Verified
                        </h4>
                        <p className="text-[11px] leading-relaxed text-slate-600">
                          Actual property photographs matched with {listing.source || 'Google Maps'} coordinates in {listing.locality}. Zero brokerage fees.
                        </p>
                        {listing.rating ? (
                          <div className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-emerald-700">
                            <Star size={11} className="fill-amber-400 text-amber-400" />
                            <span>{listing.rating} rating</span>
                            {listing.userRatingCount ? <span className="text-slate-400">({listing.userRatingCount} reviews)</span> : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </HoverCardContent>
                </HoverCard>
              ) : (
                <span className="verified-badge-subtle">
                  <BadgeCheck size={13} /> Verified Place
                </span>
              )}
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={`card-wishlist-icon-btn ${isSaved ? 'saved' : ''}`}
                  onClick={handleSaveClick}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                >
                  <Heart size={18} fill={isSaved ? '#ef4444' : 'none'} color={isSaved ? '#ef4444' : '#94a3b8'} />
                </button>
              </TooltipTrigger>
              <TooltipContent>{isSaved ? 'Saved in wishlist' : 'Save to wishlist'}</TooltipContent>
            </Tooltip>
          </div>

          {/* Tier 2: Middle Row (Locality + Near College Chip + Inline Dot-Separated Specs) */}
          <div className="card-location-row">
            <span className="card-loc-text">
              <MapPin size={13} /> {listing.locality}, {listing.city}
            </span>
            <a
              href={gmapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="card-gmap-pill"
              onClick={(e) => e.stopPropagation()}
              title="View on Google Maps"
            >
              🗺️ Maps
            </a>
            {listing.collegeName && (
              <span className="card-college-proximity-chip">
                🎓 Near {listing.collegeName} {listing.distance !== null ? `(${listing.distance} km)` : ''}
              </span>
            )}
          </div>

          <div className="card-specs-line">
            <span className="spec-item spec-gender">{getGenderTag(listing.genderPreference)}</span>
            <span className="spec-dot">•</span>
            <span className="spec-item">{listing.roomType}</span>
            {listing.wifi && (
              <>
                <span className="spec-dot">•</span>
                <span className="spec-item"><Wifi size={12} /> Wi-Fi</span>
              </>
            )}
            {listing.food && (
              <>
                <span className="spec-dot">•</span>
                <span className="spec-item">🍽️ Meals</span>
              </>
            )}
            {listing.laundry && (
              <>
                <span className="spec-dot">•</span>
                <span className="spec-item">🧺 Laundry</span>
              </>
            )}
            {listing.available > 0 && (
              <>
                <span className="spec-dot">•</span>
                <span className="spec-item spec-vacancy">{listing.available} spots open</span>
              </>
            )}
          </div>
        </div>

        {/* Tier 3: Bottom Row (Bold Price with Muted Deposit on Left, View Details + Ghost Compare on Right) */}
        <div className="card-bottom-bar">
          <div className="card-price-block">
            <div className="card-rent">
              <b>₹{listing.price.toLocaleString('en-IN')}</b>
              <small>/mo</small>
            </div>
            {listing.securityDeposit ? (
              <div className="card-deposit-sub">
                Deposit: ₹{listing.securityDeposit.toLocaleString('en-IN')}
              </div>
            ) : (
              <div className="card-deposit-sub">
                Zero brokerage
              </div>
            )}
          </div>

          <div className="card-actions-group">
            <button
              type="button"
              className={`compare-control-ghost ${isSelected ? 'compare-control-checked' : ''}`}
              onClick={handleCompareClick}
              aria-pressed={isSelected}
              title={isSelected ? 'Remove from comparison' : 'Compare up to 3 properties'}
            >
              {isSelected ? <CheckSquare size={14} className="compare-icon-checked" /> : <Square size={14} />}
              <span>{isSelected ? 'Added' : 'Compare'}</span>
            </button>

            <button type="button" className="view-detail-primary-btn" onClick={onOpen}>
              View Details <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
export function FilterSidebar({
  onApply,
  onClearAll,
  initialFilters,
}: {
  onApply?: (filters: {
    category?: string
    maxRent?: number
    maxTotal?: number
    maxDistance?: number
    roomType?: string
    gender?: string
    food?: boolean
    laundry?: boolean
    wifi?: boolean
  }) => void
  onClearAll?: () => void
  initialFilters?: {
    category?: string
    maxRent?: number
    maxTotal?: number
    maxDistance?: number
    roomType?: string
    gender?: string
    food?: boolean
    laundry?: boolean
    wifi?: boolean
  }
}) {
  const [category, setCategory] = useState(initialFilters?.category || '')
  const [maxRent, setMaxRent] = useState(initialFilters?.maxRent ?? 50000)
  const [maxTotal, setMaxTotal] = useState(initialFilters?.maxTotal ? String(initialFilters.maxTotal) : '')
  const [maxDistance, setMaxDistance] = useState(initialFilters?.maxDistance ? String(initialFilters.maxDistance) : '')
  const [roomType, setRoomType] = useState(initialFilters?.roomType || '')
  const [gender, setGender] = useState(initialFilters?.gender || '')
  const [food, setFood] = useState(Boolean(initialFilters?.food))
  const [wifi, setWifi] = useState(Boolean(initialFilters?.wifi))
  const [laundry, setLaundry] = useState(Boolean(initialFilters?.laundry))
  const [showMore, setShowMore] = useState(false)
  const [amenitiesOpen, setAmenitiesOpen] = useState(false)
  const amenitiesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!amenitiesOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (amenitiesRef.current && !amenitiesRef.current.contains(event.target as Node)) {
        setAmenitiesOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAmenitiesOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [amenitiesOpen])

  useEffect(() => {
    if (!initialFilters) return
    setCategory(initialFilters.category || '')
    setMaxRent(initialFilters.maxRent ?? 50000)
    setMaxTotal(initialFilters.maxTotal ? String(initialFilters.maxTotal) : '')
    setMaxDistance(initialFilters.maxDistance ? String(initialFilters.maxDistance) : '')
    setRoomType(initialFilters.roomType || '')
    setGender(initialFilters.gender || '')
    setFood(Boolean(initialFilters.food))
    setWifi(Boolean(initialFilters.wifi))
    setLaundry(Boolean(initialFilters.laundry))
  }, [
    initialFilters?.category,
    initialFilters?.maxRent,
    initialFilters?.maxTotal,
    initialFilters?.maxDistance,
    initialFilters?.roomType,
    initialFilters?.gender,
    initialFilters?.food,
    initialFilters?.wifi,
    initialFilters?.laundry,
  ])

  const activeCount = [
    category !== '',
    maxRent < 50000,
    maxTotal !== '',
    maxDistance !== '',
    roomType !== '',
    gender !== '',
    food,
    wifi,
    laundry,
  ].filter(Boolean).length

  const emit = (overrides: {
    category?: string
    maxRent?: number
    maxTotal?: string
    maxDistance?: string
    roomType?: string
    gender?: string
    food?: boolean
    wifi?: boolean
    laundry?: boolean
  } = {}) => {
    const c = overrides.category !== undefined ? overrides.category : category
    const r = overrides.maxRent !== undefined ? overrides.maxRent : maxRent
    const t = overrides.maxTotal !== undefined ? overrides.maxTotal : maxTotal
    const d = overrides.maxDistance !== undefined ? overrides.maxDistance : maxDistance
    const rt = overrides.roomType !== undefined ? overrides.roomType : roomType
    const g = overrides.gender !== undefined ? overrides.gender : gender
    const f = overrides.food !== undefined ? overrides.food : food
    const w = overrides.wifi !== undefined ? overrides.wifi : wifi
    const l = overrides.laundry !== undefined ? overrides.laundry : laundry

    onApply?.({
      category: c || undefined,
      maxRent: r < 50000 ? r : undefined,
      maxTotal: t ? Number(t) : undefined,
      maxDistance: d ? Number(d) : undefined,
      roomType: rt || undefined,
      gender: g || undefined,
      food: f || undefined,
      laundry: l || undefined,
      wifi: w || undefined,
    })
  }

  const clearAll = () => {
    setCategory('')
    setMaxRent(50000)
    setMaxTotal('')
    setMaxDistance('')
    setRoomType('')
    setGender('')
    setFood(false)
    setWifi(false)
    setLaundry(false)
    if (onClearAll) onClearAll()
    else onApply?.({})
  }

  const selectClass =
    'h-9 rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-semibold text-[#0F2942] outline-none transition hover:border-slate-300 focus:border-[#F97316] focus:bg-white'

  const pillBtnClass = (active: boolean) =>
    `inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition ${
      active
        ? 'border-[#0F2942] bg-[#0F2942] text-white shadow-sm'
        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
    }`

  const amenityLabels = [
    food ? 'Food' : '',
    wifi ? 'Wi-Fi' : '',
    laundry ? 'Laundry' : '',
  ].filter(Boolean)

  return (
    <section
      aria-label="Accommodation filters"
      className="mt-4 w-full rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <select
            aria-label="Category"
            value={category}
            onChange={(event) => {
              const val = event.target.value
              setCategory(val)
              emit({ category: val })
            }}
            className={selectClass}
          >
            <option value="">All Categories</option>
            <option value="Flat">Flats</option>
            <option value="Hostel">Hostels</option>
            <option value="PG">PGs</option>
          </select>

          <select
            aria-label="Maximum rent"
            value={maxRent < 50000 ? String(maxRent) : ''}
            onChange={(event) => {
              const val = event.target.value ? Number(event.target.value) : 50000
              setMaxRent(val)
              emit({ maxRent: val })
            }}
            className={selectClass}
          >
            <option value="">Any Budget</option>
            <option value="6000">Rent ≤ ₹6,000</option>
            <option value="8500">Rent ≤ ₹8,500</option>
            <option value="10000">Rent ≤ ₹10,000</option>
            <option value="12500">Rent ≤ ₹12,500</option>
            <option value="15000">Rent ≤ ₹15,000</option>
            <option value="20000">Rent ≤ ₹20,000</option>
          </select>

          <select
            aria-label="Maximum distance"
            value={maxDistance}
            onChange={(event) => {
              const val = event.target.value
              setMaxDistance(val)
              emit({ maxDistance: val })
            }}
            className={selectClass}
          >
            <option value="">Any Distance</option>
            <option value="1">Within 1 km</option>
            <option value="2">Within 2 km</option>
            <option value="3">Within 3 km</option>
            <option value="5">Within 5 km</option>
          </select>

          <select
            aria-label="Room type"
            value={roomType}
            onChange={(event) => {
              const val = event.target.value
              setRoomType(val)
              emit({ roomType: val })
            }}
            className={selectClass}
          >
            <option value="">Any Room Type</option>
            <option value="Single">Single Room</option>
            <option value="Twin Sharing">Twin Sharing</option>
            <option value="Triple Sharing">Triple Sharing</option>
            <option value="Private room">Private room</option>
            <option value="Shared room">Shared room</option>
            <option value="Entire place">Entire place</option>
          </select>

          <select
            aria-label="Gender preference"
            value={gender}
            onChange={(event) => {
              const val = event.target.value
              setGender(val)
              emit({ gender: val })
            }}
            className={selectClass}
          >
            <option value="">All Genders</option>
            <option value="Women">Girls / Women</option>
            <option value="Men">Boys / Men</option>
          </select>

          <div ref={amenitiesRef} className="relative">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={amenitiesOpen}
              aria-label="Amenities filter"
              onClick={() => setAmenitiesOpen((open) => !open)}
              className={pillBtnClass(amenityLabels.length > 0)}
            >
              <span>
                {amenityLabels.length > 0 ? `Amenities: ${amenityLabels.join(', ')}` : 'Amenities (Food, Wi-Fi, Laundry)'}
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-150 ${amenitiesOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {amenitiesOpen && (
              <div
                role="group"
                aria-label="Select amenities"
                className="absolute left-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                {[
                  { key: 'food', label: '🍽️ Food / Mess Included', checked: food, onToggle: () => { const next = !food; setFood(next); emit({ food: next }) } },
                  { key: 'wifi', label: '📶 High-Speed Wi-Fi', checked: wifi, onToggle: () => { const next = !wifi; setWifi(next); emit({ wifi: next }) } },
                  { key: 'laundry', label: '🧺 Laundry Service', checked: laundry, onToggle: () => { const next = !laundry; setLaundry(next); emit({ laundry: next }) } },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#0F2942] transition hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={opt.onToggle}
                      className="h-4 w-4 rounded border-slate-300 accent-[#F97316]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}

                <div className="mt-1.5 flex items-center justify-between border-t border-slate-100 px-2 pt-2">
                  {amenityLabels.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFood(false)
                        setWifi(false)
                        setLaundry(false)
                        emit({ food: false, wifi: false, laundry: false })
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Clear amenities
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">Multi-select enabled</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setAmenitiesOpen(false)}
                    className="rounded-lg bg-[#0F2942] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1E3A5F]"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            aria-expanded={showMore}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#0F2942] transition hover:bg-slate-100"
          >
            {showMore ? 'Less filters' : 'More filters'}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
            >
              Clear ({activeCount})
            </button>
          )}

          <button
            type="button"
            onClick={() => emit()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F97316] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#EA580C]"
          >
            Apply filters
          </button>
        </div>
      </div>

      {showMore && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#0F2942]">
            <span>Max rent slider: ₹{maxRent.toLocaleString('en-IN')}/mo</span>
            <input
              type="range"
              min="0"
              max="50000"
              step="500"
              value={maxRent}
              onChange={(event) => {
                const val = Number(event.target.value)
                setMaxRent(val)
                emit({ maxRent: val })
              }}
              className="accent-[#F97316]"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-[#0F2942]">
            <span>Max total monthly cost (₹)</span>
            <input
              type="number"
              min="0"
              value={maxTotal}
              onChange={(event) => {
                const val = event.target.value
                setMaxTotal(val)
                emit({ maxTotal: val })
              }}
              placeholder="e.g. 12000"
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F2942] outline-none focus:border-[#F97316]"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-[#0F2942]">
            <span>Exact distance limit (km)</span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={maxDistance}
              onChange={(event) => {
                const val = event.target.value
                setMaxDistance(val)
                emit({ maxDistance: val })
              }}
              placeholder="e.g. 2.5"
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F2942] outline-none focus:border-[#F97316]"
            />
          </label>
        </div>
      )}
    </section>
  )
}
export function CategorySelector({
  onSelect,
  active = 'All homes',
  realPhotosOnly,
  onToggleRealPhotos,
  realCount
}: {
  onSelect?: (category: string) => void;
  active?: string;
  realPhotosOnly?: boolean;
  onToggleRealPhotos?: (val: boolean) => void;
  realCount?: number;
}) {
  const categories = ['All homes', 'PGs', 'Hostels', 'Flats', 'Messes', 'Laundry']
  return (
    <div className="filter-bar-container category-selector">
      <div className="category-selector-pills">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={`category-pill-btn ${active === item ? 'active' : ''}`}
            onClick={() => onSelect?.(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {onToggleRealPhotos !== undefined && (
        <button
          type="button"
          className={`real-photos-tactile-toggle ${realPhotosOnly ? 'active' : ''}`}
          onClick={() => onToggleRealPhotos(!realPhotosOnly)}
          title="Filter verified accommodations with real photos"
          aria-pressed={realPhotosOnly}
        >
          <div className="toggle-switch-track">
            <div className="toggle-switch-thumb" />
          </div>
          <span className="toggle-label">
            📸 Real Photos Only
            {realCount !== undefined ? ` (${realCount})` : ''}
          </span>
        </button>
      )}
    </div>
  )
}
const money = (value: number | null | undefined) => value === null || value === undefined ? 'Not provided' : `₹${value.toLocaleString('en-IN')}`
const totalMonthlyCost = (listing: Listing) => [listing.price, listing.foodCost, listing.electricityCost, listing.wifiCost, listing.laundryCost, listing.maintenanceCost, listing.travelCost].reduce((sum: number, value: number | null) => sum + (value ?? 0), 0)
const hasMissingCosts = (listing: Listing) => [listing.foodCost, listing.electricityCost, listing.wifiCost, listing.laundryCost, listing.maintenanceCost, listing.travelCost].some((value) => value === null)
export function CostBreakdown({ listing }: { listing: Listing }) { return <div className="cost-breakdown"><div><span>Monthly rent</span><b>{money(listing.price)}</b></div><div><span>Food cost</span><b>{money(listing.foodCost)}</b></div><div><span>Electricity cost <small>(estimated)</small></span><b>{money(listing.electricityCost)}</b></div><div><span>Wi-Fi cost</span><b>{money(listing.wifiCost)}</b></div><div><span>Laundry cost</span><b>{money(listing.laundryCost)}</b></div><div><span>Maintenance cost</span><b>{money(listing.maintenanceCost)}</b></div><div><span>Travel cost <small>(estimated)</small></span><b>{money(listing.travelCost)}</b></div><div><span>Security deposit <small>(one-time)</small></span><b>{money(listing.securityDeposit)}</b></div><div className="cost-total"><span>Recurring monthly total{hasMissingCosts(listing) && <small> (some costs not provided)</small>}</span><b>₹{totalMonthlyCost(listing).toLocaleString('en-IN')}</b></div></div> }
export function ComparisonTable({
  listings,
  onOpen,
  onRemove,
  onAddMore
}: {
  listings: Listing[];
  onOpen?: (listing: Listing) => void;
  onRemove?: (listing: Listing) => void;
  onAddMore?: () => void;
}) {
  const value = (text: string | number | null | undefined) =>
    text === null || text === undefined
      ? 'Not provided'
      : typeof text === 'number'
      ? text.toLocaleString('en-IN')
      : text

  const totalCols = listings.length + (listings.length < 3 && onAddMore ? 1 : 0)
  const rowStyle = {
    gridTemplateColumns: `220px repeat(${Math.max(1, totalCols)}, minmax(220px, 1fr))`
  }

  return (
    <div className="comparison-table-wrapper">
      <div className="comparison-table">
        {/* Header Row with Property Thumbnails, Titles, and Quick Actions */}
        <div className="comparison-row comparison-cards-row" style={rowStyle}>
          <div className="comparison-cell-label">
            <strong>Properties</strong>
            <small>{listings.length} of 3 selected</small>
          </div>
          {listings.map((item) => {
            const gmapUrl = item.mapsUrl || `https://www.google.com/maps?q=${item.latitude},${item.longitude}+(${encodeURIComponent(item.title)})`
            const showPhoto = Boolean(item.image && item.hasRealPhotos !== false)
            return (
              <div key={item.id} className="comparison-prop-header">
                {onRemove && (
                  <button
                    type="button"
                    className="comparison-remove-btn"
                    onClick={() => onRemove(item)}
                    title="Remove from comparison"
                  >
                    <X size={14} /> Remove
                  </button>
                )}
                {showPhoto ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="comparison-prop-img"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="comparison-prop-img flex items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
                    <Building2 size={20} />
                  </div>
                )}
                <strong className="comparison-prop-title">{item.title}</strong>
                <span className="comparison-prop-loc">
                  <MapPin size={12} /> {item.locality}, {item.city}
                </span>
                <div className="comparison-prop-btns">
                  {onOpen && (
                    <button className="solid-button" onClick={() => onOpen(item)}>
                      View Details <ChevronRight size={14} />
                    </button>
                  )}
                  <a
                    href={gmapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="outline-button"
                    style={{ fontSize: 11, padding: '6px 10px' }}
                  >
                    🗺️ Google Maps <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            )
          })}
          {listings.length < 3 && onAddMore && (
            <div
              className="comparison-prop-header comparison-add-more-header"
              onClick={onAddMore}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onAddMore()
                }
              }}
              role="button"
              tabIndex={0}
              title="Search another property to compare"
            >
              <div className="comparison-add-more-box">
                <Plus size={26} color="var(--coral)" />
                <strong>+ Add 3rd Property</strong>
                <small>Select from verified Pune homes</small>
              </div>
            </div>
          )}
        </div>

        {/* Highlighted Monthly Recurring Total */}
        <div className="comparison-row comparison-highlight-row" style={rowStyle}>
          <div className="comparison-cell-label">
            <b>Total Monthly Cost</b>
            <small>All recurring expenses</small>
          </div>
          {listings.map((item) => (
            <div key={item.id} className="comparison-total-cell">
              <strong>₹{totalMonthlyCost(item).toLocaleString('en-IN')}</strong>
              <small>/ month</small>
              {hasMissingCosts(item) && <span className="partial-cost-badge">*estimated</span>}
            </div>
          ))}
          {listings.length < 3 && onAddMore && (
            <div className="comparison-total-cell comparison-empty-cell">
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>—</span>
            </div>
          )}
        </div>

        {/* Breakdown Items */}
        {[
          ['Monthly Rent', (item: Listing) => money(item.price)],
          ['Food / Mess Cost', (item: Listing) => money(item.foodCost)],
          ['Electricity (Est.)', (item: Listing) => money(item.electricityCost)],
          ['Wi-Fi Cost', (item: Listing) => money(item.wifiCost)],
          ['Laundry Cost', (item: Listing) => money(item.laundryCost)],
          ['Maintenance Fee', (item: Listing) => money(item.maintenanceCost)],
          ['Security Deposit (1-time)', (item: Listing) => money(item.securityDeposit)],
          ['Room Sharing Type', (item: Listing) => item.roomType],
          ['Gender Preference', (item: Listing) => item.genderPreference],
          ['Available Capacity', (item: Listing) => `${item.available} of ${item.total} spots open`],
          ['Distance to College', (item: Listing) => item.distance !== null ? `${item.distance} km` : 'Near campus'],
          ['Wi-Fi Included', (item: Listing) => item.wifi ? '✅ Yes (High Speed)' : '❌ No'],
          ['Food Included', (item: Listing) => item.food ? '✅ Yes (Mess/Meals)' : '🍳 Kitchen Access'],
          ['Laundry Service', (item: Listing) => item.laundry ? '✅ Yes' : '❌ Self-service'],
          ['Rating', (item: Listing) => (item.rating !== null && item.rating > 0 ? `⭐ ${item.rating} / 5${item.userRatingCount ? ` (${item.userRatingCount})` : ''}` : 'Not rated yet')],
          ['Verification', (item: Listing) => item.verified ? '🛡️ CampusNest Verified' : 'Pending review']
        ].map(([label, getValue]) => (
          <div className="comparison-row" key={label as string} style={rowStyle}>
            <div className="comparison-cell-label">{label as string}</div>
            {listings.map((item) => (
              <div key={item.id} className="comparison-cell-val">
                {value((getValue as (item: Listing) => string | number | null)(item))}
              </div>
            ))}
            {listings.length < 3 && onAddMore && (
              <div className="comparison-cell-val comparison-empty-cell">
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>—</span>
              </div>
            )}
          </div>
        ))}
      </div>
      <small className="comparison-note">
        * Total recurring sum incorporates rent, food, electricity, Wi-Fi, and maintenance. Verified 0 brokerage Pune housing.
      </small>
    </div>
  )
}

export function CompareFloatingDock({ go }: { go: (page: string) => void }) {
  const [comparedListings, setComparedListings] = useState<Listing[]>([])

  useEffect(() => {
    const sync = () => {
      setComparedListings(getComparedListings())
    }
    sync()
    window.addEventListener('campusnet_compare_change', sync)
    return () => window.removeEventListener('campusnet_compare_change', sync)
  }, [])

  if (comparedListings.length === 0) return null

  // Do not show floating dock on the dedicated compare page itself
  if (typeof window !== 'undefined' && window.location.hash.startsWith('#compare')) {
    return null
  }

  return (
    <aside className="compare-floating-dock" aria-label="Selected properties comparison dock">
      <div className="compare-dock-inner">
        <div className="compare-dock-left">
          <span className="compare-dock-badge">{comparedListings.length}/3 Selected</span>
          <div className="compare-dock-chips">
            {comparedListings.map((item) => (
              <div key={item.id} className="compare-dock-chip">
                {item.hasRealPhotos && item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <Building2 size={14} className="shrink-0 text-[#0F2942]" />
                )}
                <span>{item.title}</span>
                <button
                  type="button"
                  onClick={() => toggleComparedListing(item.id)}
                  aria-label={`Remove ${item.title} from comparison`}
                  title="Remove from comparison"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="compare-dock-right">
          <button
            type="button"
            className="solid-button"
            onClick={() => go('compare')}
            style={{ padding: '8px 16px', fontSize: 12, fontWeight: 700 }}
          >
            Compare Side-by-Side ({comparedListings.length}) <ArrowRight size={14} />
          </button>
          <button
            type="button"
            className="outline-button"
            onClick={() => clearComparedListings()}
            style={{ padding: '7px 12px', fontSize: 11 }}
          >
            Clear
          </button>
        </div>
      </div>
    </aside>
  )
}

export function ImageGallery({ listing }: { listing: Listing }) {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({})
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const rawImages = (listing.images || (listing.image ? [listing.image] : [])).filter(Boolean)
  const validImages = rawImages.filter((_, idx) => !failedImages[idx])
  const hasReal = Boolean(listing.hasRealPhotos && validImages.length > 0)
  const gmapUrl = listing.mapsUrl || `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}+(${encodeURIComponent(listing.title)})`

  useEffect(() => {
    setFailedImages({})
    setLightboxIndex(null)
  }, [listing.id])

  useEffect(() => {
    if (lightboxIndex === null) return undefined
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? 0 : (i + 1) % validImages.length))
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i === null ? 0 : (i - 1 + validImages.length) % validImages.length))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxIndex, validImages.length])

  if (!hasReal || validImages.length === 0) {
    return (
      <div className="detail-fallback-gallery">
        <div className="detail-fallback-box">
          <div className="detail-fallback-icon">
            {listing.category === 'Hostel' ? '🏢' : listing.category === 'Flat' ? '🏠' : listing.category === 'Mess' ? '🍽️' : listing.category === 'Laundry' ? '🧺' : '🛏️'}
          </div>
          <h3>{listing.title}</h3>
          <p className="detail-fallback-address">
            <MapPin size={15} /> {listing.address || `${listing.locality}, Pune, Maharashtra`}
          </p>
          <div className="detail-fallback-notice">
            <span>✓ Verified on Google Maps</span> · Real {listing.category} in {listing.locality}
          </div>
          <div>
            <a
              href={gmapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="detail-fallback-map-btn"
            >
              <ExternalLink size={16} /> View Photos & Location on Google Maps ↗
            </a>
          </div>
        </div>
      </div>
    )
  }

  const markFailed = (src: string) => {
    const rawIdx = rawImages.indexOf(src)
    if (rawIdx >= 0) setFailedImages((prev) => ({ ...prev, [rawIdx]: true }))
  }

  return (
    <>
      <div className="cn-gallery-shell mb-8">
        {validImages.length === 1 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.45fr_0.75fr] lg:items-stretch">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setLightboxIndex(0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setLightboxIndex(0)
                }
              }}
              className="group relative h-[280px] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-900/5 shadow-sm sm:h-[380px] lg:h-[420px]"
              aria-label={`View full photo of ${listing.title}`}
            >
              <img
                src={validImages[0]}
                alt={`${listing.title} main photo`}
                onError={() => markFailed(validImages[0])}
                className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/55 to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm backdrop-blur-sm">
                  <ShieldCheck size={13} /> Verified Real Photo
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F2942]/90 px-3 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-sm">
                  <Expand size={12} /> View full photo
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Starting Monthly Rent</p>
                    <p className="font-heading text-2xl font-extrabold text-[#0F2942]">
                      ₹{listing.price.toLocaleString('en-IN')}<span className="text-sm font-semibold text-slate-500">/mo</span>
                    </p>
                  </div>
                  <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#EA580C]">
                    {listing.category}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Occupancy</span>
                    <strong className="mt-0.5 block text-sm font-bold text-[#0F2942]">{listing.roomType}</strong>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Preference</span>
                    <strong className="mt-0.5 block text-sm font-bold text-[#0F2942]">
                      {listing.genderPreference === 'Any' ? 'Co-ed / Any' : listing.genderPreference}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Nearest Campus</span>
                    <strong className="mt-0.5 block truncate text-xs font-bold text-[#0F2942]" title={listing.collegeName || listing.locality}>
                      {listing.collegeName || listing.locality}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Distance</span>
                    <strong className="mt-0.5 block text-sm font-bold text-[#0F2942]">
                      {listing.distance !== null ? `${listing.distance} km` : 'In Locality'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4">
                <a
                  href={gmapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#0F2942] transition hover:bg-slate-100"
                >
                  <Camera size={14} className="text-[#F97316]" /> See More Photos on Google Maps <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        ) : validImages.length === 2 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {validImages.map((img, idx) => (
              <div
                key={img}
                role="button"
                tabIndex={0}
                onClick={() => setLightboxIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setLightboxIndex(idx)
                  }
                }}
                className="group relative h-[250px] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm sm:h-[360px]"
                aria-label={`View photo ${idx + 1} of ${listing.title}`}
              >
                <img
                  src={img}
                  alt={`${listing.title} photo ${idx + 1}`}
                  onError={() => markFailed(img)}
                  className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {idx === validImages.length - 1 && (
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#0F2942] shadow-md">
                    <Camera size={13} className="text-[#F97316]" /> View {validImages.length} photos
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.55fr_1fr]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setLightboxIndex(0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setLightboxIndex(0)
                }
              }}
              className="group relative h-[270px] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm sm:h-[380px] lg:h-[430px]"
              aria-label={`View main photo of ${listing.title}`}
            >
              <img
                src={validImages[0]}
                alt={`${listing.title} main photo`}
                onError={() => markFailed(validImages[0])}
                className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm">
                <ShieldCheck size={13} /> Verified Real Photos ({validImages.length})
              </span>
            </div>

            <div className={`grid gap-3 ${validImages.length >= 4 ? 'grid-cols-2 grid-rows-2' : 'grid-cols-2 lg:grid-cols-1 lg:grid-rows-2'} lg:h-[430px]`}>
              {validImages.slice(1, validImages.length >= 4 ? 5 : 3).map((img, i) => {
                const realIdx = i + 1
                const isLastTile = realIdx === (validImages.length >= 4 ? Math.min(4, validImages.length - 1) : Math.min(2, validImages.length - 1))
                return (
                  <div
                    key={img}
                    role="button"
                    tabIndex={0}
                    onClick={() => setLightboxIndex(realIdx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setLightboxIndex(realIdx)
                      }
                    }}
                    className="group relative h-[145px] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm lg:h-full"
                    aria-label={`View photo ${realIdx + 1} of ${listing.title}`}
                  >
                    <img
                      src={img}
                      alt={`${listing.title} photo ${realIdx + 1}`}
                      onError={() => markFailed(img)}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    {isLastTile && (
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#0F2942] shadow-md">
                        <Camera size={13} className="text-[#F97316]" /> All {validImages.length} photos
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {lightboxIndex !== null && (
        <Dialog open={true} onOpenChange={(open) => { if (!open) setLightboxIndex(null) }}>
          <DialogContent className="max-w-4xl border-slate-800 bg-slate-950 p-4 text-white sm:p-6">
            <DialogHeader className="text-left">
              <DialogTitle className="truncate pr-8 font-heading text-base font-bold text-white">
                {listing.title} — Photo {lightboxIndex + 1} of {validImages.length}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                {listing.locality}, {listing.city} · Verified real accommodation photo
              </DialogDescription>
            </DialogHeader>

            <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl bg-black/70 sm:min-h-[460px]">
              <img
                src={validImages[lightboxIndex]}
                alt={`${listing.title} enlarged photo ${lightboxIndex + 1}`}
                className="max-h-[68vh] w-auto max-w-full object-contain"
              />
              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setLightboxIndex((lightboxIndex - 1 + validImages.length) % validImages.length)}
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#0F2942] shadow-lg transition hover:bg-white"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % validImages.length)}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#0F2942] shadow-lg transition hover:bg-white"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {validImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {validImages.map((thumb, idx) => (
                  <button
                    key={thumb}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Select photo ${idx + 1}`}
                    className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      idx === lightboxIndex ? 'border-[#F97316] opacity-100' : 'border-transparent opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img src={thumb} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

export function MapView({ listings, onOpen }: { listings: Listing[]; onOpen?: (listing: Listing) => void }) {
  const mapped = listings.filter((listing) => listing.latitude !== null && listing.longitude !== null)
  const center: LatLngExpression = mapped.length ? [mapped[0].latitude as number, mapped[0].longitude as number] : [18.5204, 73.8567]
  return (
    <div className="map-view">
      <MapContainer center={center} zoom={13} scrollWheelZoom className="leaflet-map">
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {mapped.map((listing) => (
          <Marker
            key={listing.id}
            position={[listing.latitude as number, listing.longitude as number]}
            icon={getCustomMapIcon(listing.category)}
          >
            <LeafletTooltip direction="top" offset={[0, -22]}>
              {listing.title}
            </LeafletTooltip>
            <Popup>
              <div className="map-popup">
                <strong>{listing.title}</strong>
                <span>{listing.category} · ₹{listing.price.toLocaleString('en-IN')} / month</span>
                <span>{listing.available} of {listing.total} available</span>
                <button className="text-action" onClick={() => onOpen?.(listing)}>
                  Open listing <ArrowRight size={14} />
                </button>
                <a
                  href={`https://www.google.com/maps?q=${listing.latitude},${listing.longitude}+(${encodeURIComponent(listing.title)})`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="google-maps-btn"
                >
                  Google Maps ↗
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {!mapped.length && <div className="map-empty"><MapPin size={21} /><span>No approved listings have coordinates yet.</span></div>}
      <small className="map-attribution">{mapped.length} of {listings.length} approved listings mapped</small>
    </div>
  )
}
export function EnquiryModal({ listing, onClose, onSend }: { listing: Listing; onClose: () => void; onSend?: (message: string) => Promise<void> }) {
  const [message, setMessage] = useState(`Hi, I’m interested in ${listing.title}. Is it still available?`)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="border-slate-200 bg-white p-6 sm:max-w-[460px]">
        <DialogHeader>
          <p className="eyebrow m-0">SAFE ENQUIRY</p>
          <DialogTitle id="enquiry-title" className="font-heading text-xl font-extrabold text-[#0F2942]">
            Ask about {listing.title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            Your message is shared directly with this verified Pune provider. No spam or broker calls.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <textarea
            aria-label="Enquiry message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-[#0F2942] outline-none transition focus:border-[#F97316] focus:bg-white focus:ring-2 focus:ring-[#F97316]/20"
          />
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} className="border-slate-200 text-slate-700">
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy}
            className="bg-[#F97316] font-bold text-white shadow-sm hover:bg-[#EA580C]"
            onClick={async () => {
              setBusy(true)
              try {
                await onSend?.(message)
                onClose()
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : 'Could not send enquiry.')
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy ? 'Sending...' : 'Send safe enquiry'} <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReportListingModal({ onClose, onSubmit }: { onClose: () => void; onSubmit?: (reason: string, description: string) => Promise<void> }) {
  const [reason, setReason] = useState('outdated vacancy')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="border-slate-200 bg-white p-6 sm:max-w-[460px]">
        <DialogHeader>
          <p className="eyebrow m-0">HELP KEEP CAMPUSNEST ACCURATE</p>
          <DialogTitle className="font-heading text-xl font-extrabold text-[#0F2942]">
            Report this listing
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            Let our moderation team know if pricing, availability, or safety details need review.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <select
            aria-label="Report reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#0F2942] outline-none focus:border-[#F97316]"
          >
            <option value="fake listing">Fake listing</option>
            <option value="outdated vacancy">Outdated vacancy</option>
            <option value="incorrect price">Incorrect price</option>
            <option value="unsafe property">Unsafe property</option>
            <option value="inappropriate content">Inappropriate content</option>
          </select>
          <textarea
            aria-label="Report details"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            placeholder="Tell us what needs attention"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-[#0F2942] outline-none transition focus:border-[#F97316] focus:bg-white focus:ring-2 focus:ring-[#F97316]/20"
          />
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} className="border-slate-200 text-slate-700">
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-[#0F2942] font-bold text-white hover:bg-[#1E3A5F]"
            onClick={async () => {
              try {
                await onSubmit?.(reason, description)
                onClose()
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : 'Could not submit report.')
              }
            }}
          >
            Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function EmptyState({ title, text }: { title: string; text: string }) { return <div className="empty-state"><ShieldCheck size={30} /><h3>{title}</h3><p>{text}</p></div> }
export function LoadingState() { return <div className="loading-state"><span /><span /><span /> Loading your CampusNest data...</div> }
export function ErrorState({
  text = 'Something went wrong loading this page.',
  onRetry,
}: {
  text?: string
  onRetry?: () => void
}) {
  return (
    <div className="error-state" role="alert">
      <X size={22} />
      <p>{text}</p>
      <button type="button" className="text-action" onClick={() => (onRetry ? onRetry() : window.location.reload())}>
        Try again
      </button>
    </div>
  )
}

interface ErrorBoundaryProps {
  children: ReactNode
  resetKey?: string
  onReset?: () => void
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** Catches runtime or lazy-chunk failures across route transitions without blanking the viewport. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CampusNest route error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="page-section">
          <ErrorState
            text="We hit an unexpected issue loading this view. Please try again."
            onRetry={() => {
              this.setState({ hasError: false })
              this.props.onReset?.()
            }}
          />
        </section>
      )
    }
    return this.props.children
  }
}

export function ConfirmDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="border-slate-200 bg-white p-6 sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold text-[#0F2942]">{title}</DialogTitle>
          <DialogDescription className="text-sm text-slate-600">{children}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" className="bg-[#F97316] text-white hover:bg-[#EA580C]" onClick={onClose}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
export function RoleBanner({ role }: { role: 'student' | 'provider' | 'admin' }) { return <div className="role-banner"><CheckCircle2 size={18} /><span>Signed-in {role} workspace</span><small>Permissions are enforced by Supabase Row Level Security.</small></div> }

export function ToastViewport() {
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'warning' } | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string; tone?: 'info' | 'success' | 'warning' }>).detail
      if (!detail?.message) return
      setToast({ message: detail.message, tone: detail.tone || 'info' })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setToast(null), 3600)
    }
    window.addEventListener('campusnet_toast', handleToast)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('campusnet_toast', handleToast)
    }
  }, [])

  if (!toast) return null

  const palette =
    toast.tone === 'warning'
      ? 'border-amber-300 bg-amber-50 text-amber-900'
      : toast.tone === 'success'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
      : 'border-slate-200 bg-[#0F2942] text-white'

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-[1200] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${palette}`}
    >
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Dismiss notification"
        className="rounded p-0.5 opacity-80 hover:opacity-100"
      >
        <X size={14} />
      </button>
    </div>
  )
}

/** Indian phone number input with mandatory SMS OTP verification before saving. */
export function PhoneVerificationField({
  id = 'phone-input',
  label = 'Phone / WhatsApp Number',
  value,
  verifiedPhone,
  onChange,
  onVerified,
  placeholder = '+91 98200 12345',
}: {
  id?: string
  label?: string
  value: string
  verifiedPhone: string
  onChange: (nextVal: string) => void
  onVerified: (normalizedPhone: string) => void
  placeholder?: string
}) {
  const [challengePhone, setChallengePhone] = useState<string | null>(null)
  const [otpInput, setOtpInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [fieldError, setFieldError] = useState('')

  const trimmed = value.trim()
  const normalized = trimmed ? normalizeIndianPhone(trimmed) : null
  const isVerified = Boolean(normalized && verifiedPhone && normalized === verifiedPhone)

  const handleSendOtp = async () => {
    setFieldError('')
    setBusy(true)
    try {
      const res = await requestPhoneOtpChallenge(value)
      setChallengePhone(res.normalizedPhone)
      setOtpInput('')
      notifyToast(`SMS OTP sent to ${res.normalizedPhone}. Check your phone messages.`, 'info')
    } catch (err) {
      setChallengePhone(null)
      setFieldError(err instanceof Error ? err.message : 'Could not send SMS OTP.')
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!challengePhone) return
    setFieldError('')
    setBusy(true)
    try {
      await verifyPhoneOtpChallenge(challengePhone, otpInput)
      onChange(challengePhone)
      onVerified(challengePhone)
      setChallengePhone(null)
      setOtpInput('')
      notifyToast('Phone number verified via SMS OTP!', 'success')
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'SMS OTP verification failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-bold text-[#0F2942]">
          {label}
        </label>
        {trimmed ? (
          isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              <ShieldCheck size={11} /> SMS Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              Needs SMS OTP
            </span>
          )
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Phone size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id={id}
            type="tel"
            value={value}
            onChange={(e) => {
              setFieldError('')
              setChallengePhone(null)
              onChange(e.target.value)
            }}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F2942] outline-none transition focus:border-[#F97316] focus:ring-2 focus:ring-orange-100"
          />
        </div>

        {trimmed && !isVerified && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSendOtp()}
            className="h-10 shrink-0 rounded-xl bg-[#0F2942] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E3A5F] disabled:opacity-60"
          >
            {busy ? 'Sending...' : challengePhone ? 'Resend SMS' : 'Send SMS OTP'}
          </button>
        )}
      </div>

      {challengePhone && !isVerified && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-[#0F2942]">
            Enter the 6-digit SMS OTP sent to {challengePhone}:
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              aria-label="Enter 6-digit OTP code"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="6-digit OTP"
              className="h-9 w-36 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold tracking-widest text-[#0F2942] outline-none focus:border-[#F97316]"
            />
            <button
              type="button"
              disabled={busy || otpInput.length !== 6}
              onClick={() => void handleVerifyOtp()}
              className="h-9 rounded-lg bg-[#F97316] px-3.5 text-xs font-bold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
            >
              Confirm OTP
            </button>
          </div>
        </div>
      )}

      {fieldError && (
        <p className="text-xs font-semibold leading-relaxed text-rose-600">
          {fieldError}
        </p>
      )}
    </div>
  )
}
