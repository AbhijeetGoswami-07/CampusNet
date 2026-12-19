/**
 * @file Top-level page components and role workspaces.
 * Implements HomePage, CompareSearchPage, ListingPage/LiveListingPage, ComparePage,
 * AuthPage, SavedListingsPage, ProviderListingForm, and Student/Provider/Admin workspaces.
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BarChart3, Building2, CheckCircle2, CheckSquare, ClipboardList, Compass, FileText, Heart, Image as ImageIcon, IndianRupee, Map, MapPin, MessageSquare, Plus, Scale, Search, Settings, ShieldCheck, Shirt, Square, Star, Upload, UserCheck, Users, Utensils, Wifi, X } from 'lucide-react'
import { CategorySelector, ComparisonTable, CostBreakdown, EmptyState, EnquiryModal, FilterSidebar, ImageGallery, Listing, ListingCard, LoadingState, MapView, RatingStars, ReportListingModal, RoleBanner, SearchBar, VerificationBadge, VacancyFreshness, VacancyStatus, findLocalListingById, getProviderDraftListings, maskLegalRef, sampleListings, type LegalVerificationInfo } from './components'
import SpotlightCard from '@/components/SpotlightCard'
import CountUp from '@/components/CountUp'
import AnimatedContent from '@/components/AnimatedContent'
import RotatingText from '@/components/RotatingText'
import { puneColleges, puneServices } from './data-pune'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { approveLocalProviderListing, approveSupabaseListing, clearComparedListings, confirmVacancy, createListing, fetchListingReviews, fetchListings, fetchMyEnquiries, fetchProviderListings, fetchSaved, getComparedListingIds, getComparedListings, getProfileGender, isListingCompared, isListingSaved, isUuid, normalizeIndianPhone, notifyToast, toggleComparedListing, toggleCompareWithToast, getListing, parseNaturalSearch, reportListing, sendEnquiry, submitReview, toggleSaved, type ListingFilters, type ListingReview } from './data'
import { supabase } from './supabase'

/** Landing page featuring hero search, module spotlight cards, and housing-only Pune stays. */
export function HomePage({ go }: { go: (page: string) => void }) {
  const [showAllHomes, setShowAllHomes] = useState<boolean>(() => {
    try {
      const raw = sessionStorage.getItem('campusnet_home_state')
      return raw ? Boolean(JSON.parse(raw).showAllHomes) : false
    } catch {
      return false
    }
  })
  const [filterRealOnly, setFilterRealOnly] = useState<boolean>(() => {
    try {
      const raw = sessionStorage.getItem('campusnet_home_state')
      return raw && JSON.parse(raw).filterRealOnly !== undefined ? Boolean(JSON.parse(raw).filterRealOnly) : true
    } catch {
      return true
    }
  })

  useEffect(() => {
    try {
      sessionStorage.setItem('campusnet_home_state', JSON.stringify({ showAllHomes, filterRealOnly }))
    } catch {}
  }, [showAllHomes, filterRealOnly])

  const housingListings = useMemo(() => {
    return sampleListings.filter((l) => ['hostel', 'pg', 'flat'].includes(l.category.toLowerCase()))
  }, [])

  // Sort listings: Real photos first
  const sortedListings = useMemo(() => {
    return [...housingListings].sort((a, b) => {
      const aReal = a.hasRealPhotos && a.images && a.images.length > 0
      const bReal = b.hasRealPhotos && b.images && b.images.length > 0
      if (aReal && !bReal) return -1
      if (!aReal && bReal) return 1
      return 0
    })
  }, [housingListings])

  const realCount = useMemo(() => {
    return housingListings.filter(l => l.hasRealPhotos && l.images && l.images.length > 0).length
  }, [housingListings])

  const activePool = filterRealOnly
    ? sortedListings.filter(l => l.hasRealPhotos && l.images && l.images.length > 0)
    : sortedListings

  const homeDisplayListings = showAllHomes ? activePool : activePool.slice(0, 9)

  return (
    <>
      <section className="portal-hero">
        <AnimatedContent trigger="mount" distance={26} duration={0.65} ease="power3.out">
          <p className="eyebrow">VERIFIED PUNE STUDENT LIVING</p>
          <h1>
            Find a verified{' '}
            <RotatingText
              texts={['Hostel', 'PG', 'Flat', 'Room']}
              effect="slide"
              direction="up"
              highlight
              highlightColor="#0F2942"
              staggerFrom="last"
              staggerDuration={0.025}
              splitLevelClassName="overflow-hidden pb-0.5"
              mainClassName="inline-flex align-baseline leading-none shadow-sm"
              rotationInterval={2300}
              pauseOnHover
            />
            <br />
            <em>that feels like home.</em>
          </h1>
          <p>Transparent listings for flats, hostels, PGs, messes, and flatmates across Pune — near COEP, Symbiosis, MIT, VIT & SPPU.</p>
          <SearchBar onSearch={(val) => go(`search?q=${encodeURIComponent(val)}`)} />
          <div className="hero-trust">
            <VerificationBadge />
            <span>Real vacancies</span>
            <span>Safe enquiries</span>
            <span>0 Brokerage</span>
          </div>
        </AnimatedContent>
        <AnimatedContent trigger="mount" distance={32} delay={0.12} duration={0.7} ease="power3.out" className="hero-photo">
          <img src="/hostels/hero-pune-student-living.jpg" alt="Bright verified student apartment in Pune" />
          <span><ShieldCheck size={16} /> 100% provider verified</span>
        </AnimatedContent>
      </section>

      {/* VERIFIED PUNE METRICS STRIP (React Bits CountUp) */}
      <section className="mx-auto w-full max-w-[1720px] px-[clamp(20px,3.5vw,64px)] pb-10">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              value: housingListings.length,
              suffix: '+',
              label: 'Verified Pune Stays',
              sub: 'PGs, Hostels & Student Flats',
              accent: 'text-[#0F2942]',
              onClick: () => go('search'),
            },
            {
              value: puneServices.length,
              suffix: '+',
              label: 'Essential Student Services',
              sub: 'Messes, Laundry, Medical & Marts',
              accent: 'text-[#F97316]',
              onClick: () => go('services'),
            },
            {
              value: puneColleges.length,
              suffix: '',
              label: 'Pune College Hubs',
              sub: '2–3 km Adaptive Proximity Zone',
              accent: 'text-[#0F2942]',
              onClick: () => go('colleges'),
            },
            {
              value: 100,
              suffix: '%',
              label: 'Real Photos & Verified',
              sub: 'Zero Fake Listings · Zero Brokerage',
              accent: 'text-[#059669]',
              onClick: () => go('safety'),
            },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              className="group rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className={`font-heading text-2xl font-extrabold tracking-tight sm:text-3xl ${stat.accent}`}>
                <CountUp
                  from={0}
                  to={stat.value}
                  suffix={stat.suffix}
                  separator=","
                  duration={1.4}
                  easing="easeOut"
                  trigger="view"
                  replayOnHover
                />
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F2942] group-hover:text-[#F97316] transition-colors">
                {stat.label}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">{stat.sub}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 6 CORE MODULES SHOWCASE (React Bits SpotlightCard + AnimatedContent + shadcn Badge) */}
      <section className="modules-showcase">
        <div className="section-top">
          <div>
            <p className="eyebrow">INTEGRATED CAMPUSNEST MODULES</p>
            <h2>6 Essential Student Tools for Pune</h2>
          </div>
        </div>
        <AnimatedContent
          className="modules-grid"
          distance={38}
          duration={0.65}
          stagger={0.07}
          threshold={0.08}
          ease="power3.out"
        >
          {[
            {
              page: 'search',
              num: 'MODULE 1',
              title: 'Accommodation Search & Filter',
              desc: 'Explore verified PGs, hostels & apartments in Shivajinagar, Kothrud, Baner, and Viman Nagar with zero hidden fees.',
              cta: 'Explore Search',
              Icon: Compass,
              spotlight: 'rgba(249, 115, 22, 0.18)',
              iconBg: 'bg-orange-50 text-[#F97316] border-orange-100',
            },
            {
              page: 'flatmates',
              num: 'MODULE 2',
              title: 'Flatmate Matching',
              desc: 'Match with compatible Pune college students based on university, daily budget, food preference, and cleanliness habits.',
              cta: 'Find Flatmates',
              Icon: UserCheck,
              spotlight: 'rgba(5, 150, 105, 0.16)',
              iconBg: 'bg-emerald-50 text-[#059669] border-emerald-100',
            },
            {
              page: 'services',
              num: 'MODULE 3',
              title: 'Essential Services',
              desc: 'Find home-style tiffin messes (Annapurna, Vaishali), laundry drop-offs, 24/7 pharmacies & student grocery hubs.',
              cta: 'Explore Services',
              Icon: Utensils,
              spotlight: 'rgba(249, 115, 22, 0.18)',
              iconBg: 'bg-orange-50 text-[#F97316] border-orange-100',
            },
            {
              page: 'expense-estimator',
              num: 'MODULE 4',
              title: 'Monthly Expense Estimation',
              desc: 'Interactive student budget calculator with realistic Pune presets for rent, food, commute, utilities and leisure.',
              cta: 'Calculate Budget',
              Icon: IndianRupee,
              spotlight: 'rgba(15, 41, 66, 0.14)',
              iconBg: 'bg-slate-100 text-[#0F2942] border-slate-200',
            },
            {
              page: 'map',
              num: 'MODULE 5',
              title: 'Location & Map Explorer',
              desc: 'Interactive GIS map covering Pune city with multi-layer overlays for housing, daily services, and college campuses.',
              cta: 'Explore Map',
              Icon: Map,
              spotlight: 'rgba(5, 150, 105, 0.16)',
              iconBg: 'bg-emerald-50 text-[#059669] border-emerald-100',
            },
            {
              page: 'colleges',
              num: 'MODULE 6',
              title: 'College & Nearby Places',
              desc: 'Detailed campus hubs (COEP, SIT, VIT, MIT-WPU, Fergusson, SPPU, PICT) with 4.5 km proximity housing circles.',
              cta: 'Browse Colleges',
              Icon: Building2,
              spotlight: 'rgba(15, 41, 66, 0.14)',
              iconBg: 'bg-slate-100 text-[#0F2942] border-slate-200',
            },
          ].map(({ page, num, title, desc, cta, Icon, spotlight, iconBg }) => (
            <SpotlightCard
              key={page}
              theme="light"
              spotlightColor={spotlight}
              intensity={0.42}
              borderGlow={0.7}
              onClick={() => go(page)}
              className="cn-spotlight-module group flex cursor-pointer flex-col justify-between bg-white"
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="rounded-md bg-slate-100 px-2.5 py-0.5 font-heading text-[10px] font-bold tracking-wider text-[#0F2942]">
                    {num}
                  </Badge>
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${iconBg}`}>
                    <Icon size={17} />
                  </div>
                </div>
                <h3 className="font-heading text-[17px] font-bold tracking-tight text-[#0F2942] group-hover:text-[#F97316] transition-colors">
                  {title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{desc}</p>
              </div>
              <span className="card-action mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#F97316]">
                <Icon size={15} /> {cta} <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </span>
            </SpotlightCard>
          ))}
        </AnimatedContent>
      </section>

      <section className="home-section">
        <div className="section-top">
          <div>
            <p className="eyebrow">VERIFIED HOMES IN PUNE</p>
            <h2>Start with what you need</h2>
          </div>
          <button className="text-action" onClick={() => go('search')}>View all homes <ArrowRight size={16} /></button>
        </div>
        <CategorySelector
          onSelect={(cat) => {
            if (cat === 'Messes') go('services?category=mess')
            else if (cat === 'Laundry') go('services?category=laundry')
            else if (cat === 'All homes') go('search')
            else go(`search?category=${encodeURIComponent(cat.replace(/s$/, ''))}`)
          }}
          realPhotosOnly={filterRealOnly}
          onToggleRealPhotos={setFilterRealOnly}
          realCount={realCount}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, margin: '8px 0 20px' }}>
          <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 500 }}>
            Showing <b>{homeDisplayListings.length}</b> of <b>{activePool.length}</b> verified places in Pune
          </span>
          <span style={{ fontSize: '12px', color: '#059669', background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '3px 10px', borderRadius: '12px', fontWeight: 600 }}>
            🛡️ 100% Address & Photos Verified
          </span>
        </div>

        <div className="listing-grid">
          {homeDisplayListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} onOpen={() => go(`listing/${listing.id}`)} />
          ))}
        </div>
        {activePool.length > 9 && (
          <div style={{ textAlign: 'center', marginTop: 32, display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!showAllHomes ? (
              <button
                className="outline-button"
                style={{ padding: '12px 24px', fontSize: 13 }}
                onClick={() => setShowAllHomes(true)}
              >
                Show all {activePool.length} verified homes ({Math.max(0, activePool.length - 9)} more)
              </button>
            ) : (
              <button
                className="outline-button"
                style={{ padding: '12px 24px', fontSize: 13 }}
                onClick={() => setShowAllHomes(false)}
              >
                Show 3 rows only
              </button>
            )}
            <button
              className="solid-button"
              style={{ padding: '12px 28px', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 8 }}
              onClick={() => go('search')}
            >
              Explore on Interactive Map <ArrowRight size={16} />
            </button>
          </div>
        )}
        {activePool.length <= 9 && (
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <button
              className="solid-button"
              style={{ padding: '12px 28px', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 8 }}
              onClick={() => go('search')}
            >
              Explore on Interactive Map <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>

      <AnimatedContent
        className="home-trust"
        distance={32}
        duration={0.65}
        stagger={0.08}
        threshold={0.08}
        ease="power3.out"
      >
        <div>
          <ShieldCheck size={27} />
          <h2>More clarity.<br /><em>Better moves in Pune.</em></h2>
        </div>
        <div>
          <CheckCircle2 size={19} />
          <b>Verified by people, not algorithms</b>
          <span>Provider identity, exact Pune address, and room photographs are checked.</span>
        </div>
        <div>
          <CheckCircle2 size={19} />
          <b>Know the real monthly cost</b>
          <span>See rent, mess costs, and travel estimates before enquiring.</span>
        </div>
        <div>
          <CheckCircle2 size={19} />
          <b>Your enquiry stays private</b>
          <span>No spam, no broker calls, and no advance deposits required online.</span>
        </div>
      </AnimatedContent>
    </>
  )
}

export function SearchPage({ go }: { go: (page: string) => void }) {
  const [filterRealOnly, setFilterRealOnly] = useState(true)
  const [filtered, setFiltered] = useState(sampleListings)
  const [saved, setSaved] = useState<string[]>([])

  const sortedListings = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aReal = a.hasRealPhotos && a.images && a.images.length > 0
      const bReal = b.hasRealPhotos && b.images && b.images.length > 0
      if (aReal && !bReal) return -1
      if (!aReal && bReal) return 1
      return 0
    })
  }, [filtered])

  const displayed = filterRealOnly
    ? sortedListings.filter((l) => l.hasRealPhotos && l.images && l.images.length > 0)
    : sortedListings

  const realCount = useMemo(() => {
    return sampleListings.filter((l) => l.hasRealPhotos && l.images && l.images.length > 0).length
  }, [])

  return (
    <section className="page-section">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SEARCH RESULTS</p>
          <h1>Homes near your next destination</h1>
          <p>{displayed.length} verified places available in Pune.</p>
        </div>
        <button className="outline-button" onClick={() => go('compare')}>
          Compare selected ({saved.length})
        </button>
      </div>

      <SearchBar />

      <CategorySelector
        onSelect={(category) =>
          setFiltered(
            category === 'All homes'
              ? sampleListings
              : sampleListings.filter((item) =>
                  item.category.toLowerCase() === category.slice(0, -1).toLowerCase()
                )
          )
        }
        realPhotosOnly={filterRealOnly}
        onToggleRealPhotos={setFilterRealOnly}
        realCount={realCount}
      />

      <div className="search-layout">
        <FilterSidebar
          onApply={(f) =>
            setFiltered(
              sampleListings.filter((item) => {
                if (f.category && f.category !== 'all' && !item.category.toLowerCase().includes(f.category.toLowerCase()))
                  return false
                if (f.maxRent && item.price > f.maxRent) return false
                if (f.roomType && item.roomType.toLowerCase() !== f.roomType.toLowerCase()) return false
                if (f.gender && f.gender !== 'Any' && item.genderPreference.toLowerCase() !== f.gender.toLowerCase())
                  return false
                if (f.food && !item.food) return false
                if (f.wifi && !item.wifi) return false
                if (f.laundry && !item.laundry) return false
                return true
              })
            )
          }
        />

        <div className="result-stack">
          <div className="result-toolbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '20px', border: '1px solid #e2e8f0' }}>
              <button
                type="button"
                style={{
                  padding: '5px 14px',
                  borderRadius: '16px',
                  border: 'none',
                  background: filterRealOnly ? '#ffffff' : 'transparent',
                  color: filterRealOnly ? '#0f172a' : '#64748b',
                  fontWeight: filterRealOnly ? 700 : 500,
                  fontSize: 12,
                  cursor: 'pointer',
                  boxShadow: filterRealOnly ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
                onClick={() => setFilterRealOnly(true)}
              >
                📸 Real Photos ({realCount})
              </button>
              <button
                type="button"
                style={{
                  padding: '5px 14px',
                  borderRadius: '16px',
                  border: 'none',
                  background: !filterRealOnly ? '#ffffff' : 'transparent',
                  color: !filterRealOnly ? '#0f172a' : '#64748b',
                  fontWeight: !filterRealOnly ? 700 : 500,
                  fontSize: 12,
                  cursor: 'pointer',
                  boxShadow: !filterRealOnly ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
                onClick={() => setFilterRealOnly(false)}
              >
                All Places ({filtered.length})
              </button>
            </div>

            <b>{displayed.length} homes shown</b>
          </div>

          {displayed.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onOpen={() => go(`listing/${listing.id}`)}
              onSave={() =>
                setSaved((current) =>
                  current.includes(listing.id)
                    ? current.filter((id) => id !== listing.id)
                    : [...current, listing.id]
                )
              }
              saved={saved.includes(listing.id)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

/** Unified listing detail layout used by both static/local stays and live Supabase records. */
function ListingDetailView({ listing, go }: { listing: Listing; go: (page: string) => void }) {
  const [enquiry, setEnquiry] = useState(false)
  const [report, setReport] = useState(false)
  const [saved, setSaved] = useState(() => isListingSaved(listing.id))
  const [compared, setCompared] = useState(() => isListingCompared(listing.id))
  const [reviews, setReviews] = useState<ListingReview[]>([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)

  useEffect(() => {
    setSaved(isListingSaved(listing.id))
    setCompared(isListingCompared(listing.id))
    let active = true
    void fetchListingReviews(listing.id).then((items) => {
      if (active) setReviews(items)
    })
    const handleCompareSync = () => setCompared(isListingCompared(listing.id))
    const handleSavedSync = () => setSaved(isListingSaved(listing.id))
    const handleReviewSync = () => {
      void fetchListingReviews(listing.id).then((items) => {
        if (active) setReviews(items)
      })
    }
    window.addEventListener('campusnet_compare_change', handleCompareSync)
    window.addEventListener('campusnet_saved_change', handleSavedSync)
    window.addEventListener('campusnet_review_change', handleReviewSync)
    return () => {
      active = false
      window.removeEventListener('campusnet_compare_change', handleCompareSync)
      window.removeEventListener('campusnet_saved_change', handleSavedSync)
      window.removeEventListener('campusnet_review_change', handleReviewSync)
    }
  }, [listing.id])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [listing.id])

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewComment.trim()) {
      notifyToast('Please write a brief review before submitting.', 'warning')
      return
    }
    setReviewBusy(true)
    try {
      await submitReview(listing.id, reviewRating, reviewComment)
      setReviewComment('')
      setReviewRating(5)
      notifyToast('Review posted! Visible in your profile and on this property.', 'success')
    } catch (caught) {
      notifyToast(caught instanceof Error ? caught.message : 'Could not post review.', 'warning')
    } finally {
      setReviewBusy(false)
    }
  }

  const googleMapsUrl = listing.mapsUrl || `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}+(${encodeURIComponent(
    listing.title
  )})`

  const returnRoute = (() => {
    try {
      const raw = sessionStorage.getItem('campusnet_return_route') || 'search'
      return raw && !raw.startsWith('listing') ? raw : 'search'
    } catch {
      return 'search'
    }
  })()

  const backLabel = returnRoute.startsWith('home')
    ? '← Back to home'
    : returnRoute.startsWith('colleges')
    ? '← Back to colleges'
    : returnRoute.startsWith('saved-listings')
    ? '← Back to shortlist'
    : returnRoute.startsWith('compare')
    ? '← Back to comparison'
    : returnRoute.startsWith('map')
    ? '← Back to map'
    : '← Back to search'

  return (
    <section className="page-section detail-page">
      <div className="detail-top-nav">
        <button className="back-link" onClick={() => go(returnRoute)}>{backLabel}</button>
        <div className="detail-top-actions">
          <button
            type="button"
            className={`compare-control ${compared ? 'compare-control-checked' : ''}`}
            onClick={() => toggleCompareWithToast(listing.id)}
            aria-pressed={compared}
            title={compared ? 'Remove from comparison' : 'Compare up to 3 homes side-by-side'}
          >
            {compared ? <CheckSquare size={14} className="compare-icon-checked" /> : <Square size={14} />}
            <span>{compared ? 'In Comparison' : 'Compare'}</span>
          </button>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="google-maps-nav-btn"
          >
            🗺️ Open in Google Maps
          </a>
          <button
            type="button"
            className={`save-control ${saved ? 'saved' : ''}`}
            onClick={() => {
              const nextSaved = !saved
              void toggleSaved(listing.id, saved)
              setSaved(nextSaved)
              notifyToast(nextSaved ? 'Saved to your shortlist.' : 'Removed from saved shortlist.', nextSaved ? 'success' : 'info')
            }}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved listings' : 'Save listing'}
          >
            <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="detail-title-banner">
        <div className="eyebrow">{listing.category.toUpperCase()} · {listing.locality.toUpperCase()} · PUNE</div>
        <h1 className="detail-main-heading">{listing.title}</h1>
        <div className="detail-meta-row">
          <p className="detail-location-text">
            <MapPin size={16} color="var(--coral)" /> {listing.locality}, {listing.city}
            <VerificationBadge verified={listing.verified} status={listing.verificationStatus || listing.legalInfo?.verificationTier} />
            <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="gmap-direct-link">
              View on Google Maps ↗
            </a>
          </p>
          <div className="detail-quick-tags">
            <span className="room-badge">{listing.roomType}</span>
            <span className="gender-badge">{listing.genderPreference === 'Any' ? 'Co-ed / Any' : listing.genderPreference}</span>
          </div>
        </div>
      </div>

      <ImageGallery listing={listing} />

      <div className="detail-layout">
        <div className="detail-main-content space-y-5">
          <div className="detail-status">
            <VacancyStatus available={listing.available} total={listing.total} />
            <RatingStars rating={listing.rating} userRatingCount={listing.userRatingCount} source={listing.source} />
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 sm:grid-cols-4">
              <TabsTrigger value="overview" className="rounded-lg py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#0F2942] data-[state=active]:shadow-sm">
                Overview
              </TabsTrigger>
              <TabsTrigger value="neighborhood" className="rounded-lg py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#0F2942] data-[state=active]:shadow-sm">
                Campus & Safety
              </TabsTrigger>
              <TabsTrigger value="legal" className="rounded-lg py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#0F2942] data-[state=active]:shadow-sm">
                Legal & Docs
              </TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-lg py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#0F2942] data-[state=active]:shadow-sm">
                Reviews ({reviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4 space-y-5">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="font-heading text-base font-bold text-[#0F2942]">
                    Verified Living in {listing.locality}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-slate-600">
                    {listing.description
                      ? listing.description
                      : `A thoughtfully managed, verified student home in ${listing.locality}, Pune. Transparent monthly breakdown with zero hidden brokerage, real verified vacancies, and immediate access to nearby student hubs.`}
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="pt-4">
                  <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    What this home offers
                  </h4>
                  <div className="amenity-list">
                    <span>{listing.roomType}</span>
                    {listing.wifi && <span>📶 High-Speed Wi-Fi included</span>}
                    {listing.food ? <span>🍽️ Nutritious Food / Mess included</span> : <span>🍳 Kitchen access available</span>}
                    {listing.laundry && <span>👕 In-house Laundry available</span>}
                    <span>🔒 24/7 Security & CCTV</span>
                    <span>⚡ Power Backup</span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="neighborhood" className="mt-4 space-y-4">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="font-heading text-base font-bold text-[#0F2942]">
                    Neighborhood, College Proximity & Parent Safety
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-slate-600">
                    Situated in {listing.locality}
                    {listing.collegeName ? `, close to ${listing.collegeName}${listing.distance !== null ? ` (${listing.distance} km away)` : ''}` : ''}.
                    {listing.address ? ` Address: ${listing.address}.` : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                      <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Verified Location & Coordinates
                    </Badge>
                    <Badge variant="outline" className="border-slate-200 text-slate-700">
                      0 Brokerage Direct Owner Contact
                    </Badge>
                  </div>
                  <div className="pt-1">
                    <Button asChild className="bg-[#0F2942] font-bold text-white hover:bg-[#1E3A5F]">
                      <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                        Get Real-time Directions on Google Maps <ArrowRight size={15} />
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="legal" className="mt-4 space-y-4">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-heading text-base font-bold text-[#0F2942]">
                      Property Ownership & Legal Disclosure
                    </CardTitle>
                    <VerificationBadge
                      verified={listing.verified}
                      status={listing.verificationStatus || listing.legalInfo?.verificationTier}
                    />
                  </div>
                  <CardDescription className="text-xs leading-relaxed text-slate-600">
                    Transparent ownership, municipal licensing, police tenant verification, and rental agreement terms for students & parents.
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Owner / Authorized Operator
                      </span>
                      <strong className="mt-1 block text-sm font-bold text-[#0F2942]">
                        {listing.legalInfo?.ownerLegalName || (listing.verified ? 'Registered Property Operator (On Record)' : 'Submitted Operator')}
                      </strong>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {listing.legalInfo?.ownershipRole || 'Verified Property Host / Warden'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Property Registration / Proof
                      </span>
                      <strong className="mt-1 block text-sm font-bold text-[#0F2942]">
                        {listing.legalInfo?.registrationType || (listing.source || 'Google Maps Business & Municipal Address')}
                      </strong>
                      <span className="mt-0.5 block font-mono text-xs text-slate-600">
                        Ref: {listing.legalInfo?.registrationNumber ? maskLegalRef(listing.legalInfo.registrationNumber) : 'Verified Pune Coordinates'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Rental Agreement & Terms
                      </span>
                      <strong className="mt-1 block text-sm font-bold text-[#0F2942]">
                        {listing.legalInfo?.agreementType || '11-Month Leave & License / Signed Hostel Terms'}
                      </strong>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        Notice: {listing.legalInfo?.noticePeriodDays ?? 30} days · Deposit Refund: {listing.legalInfo?.depositRefundDays ?? 15} days
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Safety & Police Intimation
                      </span>
                      <strong className="mt-1 block text-sm font-bold text-[#059669]">
                        {listing.legalInfo?.policeVerification === false
                          ? 'Declaration Pending'
                          : '✓ Maharashtra Police Tenant Verification'}
                      </strong>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {listing.legalInfo?.fireSafetyNoc === false
                          ? 'Fire check not confirmed'
                          : 'Fire Extinguisher & Emergency Exit · 0 Brokerage'}
                      </span>
                    </div>
                  </div>

                  {listing.legalInfo?.proofFileName && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-emerald-800">
                        📄 Legal Document Attached: {listing.legalInfo.proofFileName}
                      </span>
                      <span className="font-bold text-emerald-700">
                        {listing.verified ? 'Admin Audited ✓' : 'Queued for Audit'}
                      </span>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Parents & students should always inspect original ownership/Leave & License documents and signed rent receipts before handing over any security deposit in person. CampusNest enforces zero online advance payments.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reviews" className="mt-4 space-y-4">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="font-heading text-base font-bold text-[#0F2942]">
                    Student & Parent Reviews
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Real feedback about safety, food quality, Wi-Fi reliability, and owner responsiveness.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={(e) => void handleReviewSubmit(e)} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={`review-rating-${listing.id}`} className="text-xs font-bold text-[#0F2942]">
                        Share your stay experience
                      </label>
                      <select
                        id={`review-rating-${listing.id}`}
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2942]"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>⭐ {n} / 5</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      aria-label="Write your review"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share helpful details about room cleanliness, food, curfew, or security..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-[#0F2942] outline-none focus:border-[#F97316]"
                      rows={3}
                    />
                    <div className="flex justify-end">
                      <button type="submit" disabled={reviewBusy} className="solid-button" style={{ padding: '8px 16px', fontSize: 12 }}>
                        {reviewBusy ? 'Posting...' : 'Post Review'} <Star size={13} />
                      </button>
                    </div>
                  </form>

                  {reviews.length > 0 ? (
                    <div className="space-y-2.5">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                          <div className="flex items-center justify-between text-xs">
                            <strong className="text-[#0F2942]">{rev.author || 'Student Review'}</strong>
                            <span className="font-bold text-amber-600">⭐ {rev.rating} / 5</span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                          <small className="mt-1 block text-[10px] text-slate-400">
                            {new Date(rev.created_at).toLocaleDateString()}
                          </small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-xs text-slate-500">
                      No reviews added yet. Be the first student to share your feedback!
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <button className="report-link" onClick={() => setReport(true)}>Report inaccurate information</button>
        </div>

        <aside className="detail-aside">
          <CostBreakdown listing={listing} />
          <button className="solid-button wide-button" onClick={() => setEnquiry(true)}>
            Enquire safely <ArrowRight size={17} />
          </button>
          <div className="detail-map-box">
            <div className="detail-map-header">
              <strong>Exact Verified Location</strong>
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">Google Maps ↗</a>
            </div>
            <MapView listings={[listing]} onOpen={(selected) => go(`listing/${selected.id}`)} />
          </div>
        </aside>
      </div>

      {enquiry && (
        <EnquiryModal
          listing={listing}
          onClose={() => setEnquiry(false)}
          onSend={async (text) => {
            await sendEnquiry(listing.id, text, 'email')
            notifyToast(`Enquiry sent safely to ${listing.title}!`, 'success')
          }}
        />
      )}
      {report && (
        <ReportListingModal
          onClose={() => setReport(false)}
          onSubmit={async (reason, details) => {
            await reportListing(listing.id, reason, details)
            notifyToast('Thank you! Your report has been logged for moderation review.', 'info')
          }}
        />
      )}
    </section>
  )
}

export function ListingPage({ id, go }: { id: string; go: (page: string) => void }) {
  const listing = findLocalListingById(id) ?? sampleListings[0]
  return <ListingDetailView listing={listing} go={go} />
}

export function ProviderProfilePage({ go }: { go: (page: string) => void }) {
  const providerStays = sampleListings.slice(0, 2)
  const ratedStays = providerStays.map((l) => l.rating).filter((r): r is number => r !== null && r > 0)
  const avgRating = ratedStays.length ? Number((ratedStays.reduce((a, b) => a + b, 0) / ratedStays.length).toFixed(1)) : null
  return <section className="page-section"><div className="profile-header"><div className="profile-avatar">SH</div><div><VerificationBadge /><h1>Sahyadri Student Homes</h1><p>Verified provider · Pune · Responds within 2 hours</p></div></div><div className="provider-layout"><div><h2>About this provider</h2><p>We create calm, well-maintained homes for students and working professionals across Pune. Every space is photographed and availability is confirmed regularly.</p><h2>Current listings</h2>{providerStays.map((listing) => <ListingCard key={listing.id} listing={listing} onOpen={() => go(`listing/${listing.id}`)} />)}</div><aside className="profile-facts"><RatingStars rating={avgRating} source={avgRating ? 'Google Maps Verified' : undefined} /><span>Member since 2023</span><span><ShieldCheck size={16} /> Identity verified</span><span><CheckCircle2 size={16} /> 18 successful stays</span></aside></div></section>
}

export function Workspace({ role, go }: { role: 'student' | 'provider' | 'admin'; go: (page: string) => void }) {
  const isStudent = role === 'student';
  const [savedCount, setSavedCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('campusnet_saved_listings');
      return raw ? JSON.parse(raw).length : 0;
    } catch {
      return 0;
    }
  });
  const [enquiryCount, setEnquiryCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('campusnet_enquiries');
      return raw ? JSON.parse(raw).length : 0;
    } catch {
      return 0;
    }
  });
  const [reviewCount, setReviewCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('campusnet_reviews');
      return raw ? JSON.parse(raw).length : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const updateCounts = () => {
      try {
        const rawSaved = localStorage.getItem('campusnet_saved_listings');
        setSavedCount(rawSaved ? JSON.parse(rawSaved).length : 0);
        const rawEnq = localStorage.getItem('campusnet_enquiries');
        setEnquiryCount(rawEnq ? JSON.parse(rawEnq).length : 0);
        const rawRev = localStorage.getItem('campusnet_reviews');
        setReviewCount(rawRev ? JSON.parse(rawRev).length : 0);
      } catch {}
    };
    updateCounts();
    if (isStudent) {
      void fetchSaved().then((items) => setSavedCount(items.length)).catch(() => {});
      void fetchMyEnquiries().then((items) => setEnquiryCount(Array.isArray(items) ? items.length : 0)).catch(() => {});
    }
    window.addEventListener('campusnet_saved_change', updateCounts);
    window.addEventListener('campusnet_enquiry_change', updateCounts);
    window.addEventListener('campusnet_review_change', updateCounts);
    return () => {
      window.removeEventListener('campusnet_saved_change', updateCounts);
      window.removeEventListener('campusnet_enquiry_change', updateCounts);
      window.removeEventListener('campusnet_review_change', updateCounts);
    };
  }, [isStudent]);

  const providerListingCount = 6 + getProviderDraftListings().length;

  const cards: Array<[string, string, typeof Heart, string]> = isStudent
    ? [
        [
          'Saved listings',
          savedCount === 0 ? 'No homes saved yet' : `${savedCount} home${savedCount === 1 ? '' : 's'} saved`,
          Heart,
          'saved-listings',
        ],
        [
          'My enquiries',
          enquiryCount === 0 ? 'No active enquiries' : `${enquiryCount} active enquir${enquiryCount === 1 ? 'y' : 'ies'}`,
          FileText,
          'my-enquiries',
        ],
        [
          'My reviews',
          reviewCount === 0 ? 'No reviews yet' : `${reviewCount} review${reviewCount === 1 ? '' : 's'} shared`,
          Star,
          'my-reviews',
        ]
      ]
    : role === 'provider'
    ? [
        ['My listings', `${providerListingCount} active listings`, Building2, 'my-listings'],
        ['Listing enquiries', '5 awaiting reply', ClipboardList, 'listing-enquiries'],
        ['Confirm vacancy', 'Keep availability fresh', CheckCircle2, 'provider-dashboard']
      ]
    : [
        ['Pending listings', '8 awaiting review', ClipboardList, 'pending-listings'],
        ['Open reports', '4 reports to resolve', ShieldCheck, 'report-management'],
        ['Platform users', '1,204 registered users', Users, 'user-management']
      ];

  return (
    <section className="page-section workspace">
      <RoleBanner role={role} />
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{role.toUpperCase()} WORKSPACE</p>
          <h1>{isStudent ? 'Your next move, in one place.' : role === 'provider' ? 'Keep your listings trustworthy.' : 'Keep CampusNest dependable.'}</h1>
        </div>
        <button className="outline-button" onClick={() => go('settings')}>
          <Settings size={16} /> Settings
        </button>
      </div>
      <div className="workspace-cards">
        {cards.map(([title, text, Icon, targetRoute]) => (
          <button
            key={title}
            className="workspace-card"
            onClick={() => go(targetRoute)}
          >
            <span>
              <Icon size={21} />
              <strong>{title as string}</strong>
              <small>{text as string}</small>
            </span>
            <ArrowRight size={17} />
          </button>
        ))}
      </div>
      <div className="workspace-panel">
        <h2>{role === 'admin' ? 'Moderation queue' : role === 'provider' ? 'Your listings' : 'Recent activity'}</h2>
        {role === 'student' ? (
          savedCount === 0 && enquiryCount === 0 ? (
            <EmptyState title="No recent activity" text="Save a home or send an enquiry to see it here." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {savedCount > 0 && (
                <div className="activity-row">
                  <span><b>Saved Homes Shortlist</b>: {savedCount} place{savedCount === 1 ? '' : 's'} saved</span>
                  <button className="text-action" onClick={() => go('saved-listings')}>View saved <ArrowRight size={13} /></button>
                  <small>Active shortlist</small>
                </div>
              )}
              {enquiryCount > 0 && (
                <div className="activity-row">
                  <span><b>Sent Enquiries</b>: {enquiryCount} enquiry message{enquiryCount === 1 ? '' : 's'}</span>
                  <button className="text-action" onClick={() => go('my-enquiries')}>View enquiries <ArrowRight size={13} /></button>
                  <small>Pending replies</small>
                </div>
              )}
            </div>
          )
        ) : (
          sampleListings.map((listing) => (
            <div className="activity-row" key={listing.id}>
              <span>{listing.title}</span>
              <VerificationBadge />
              <small>{role === 'admin' ? 'Awaiting review' : 'Updated today'}</small>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function AuthPage({ register: initialRegister, go }: { register?: boolean; go: (page: string) => void }) {
  const [isRegister, setIsRegister] = useState(Boolean(initialRegister));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'student' | 'provider'>('student');
  const [college, setCollege] = useState('COEP Technological University');
  const [gender, setGender] = useState<'' | 'Women' | 'Men'>('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setIsRegister(Boolean(initialRegister));
    setError('');
    setSuccess('');
  }, [initialRegister]);

  const handleQuickDemo = (demoRole: 'student' | 'provider') => {
    const demoUser = demoRole === 'student'
      ? { id: 'demo_std_1', name: 'Rahul Patil', email: 'rahul.student@campusnet.in', role: 'student', college: 'COEP Technological University', phone: '+91 98200 12345', phoneVerified: true }
      : { id: 'demo_prv_1', name: 'Sharma Properties (Verified Provider)', email: 'sharma.pg@campusnet.in', role: 'provider', college: '', phone: '+91 98300 54321', phoneVerified: true };

    localStorage.setItem('campusnet_session', JSON.stringify({ user: demoUser, role: demoRole }));
    window.dispatchEvent(new Event('campusnet_auth_change'));
    setSuccess(`Logged in as ${demoUser.name}! Opening your dashboard...`);
    setTimeout(() => {
      go(`${demoRole}-dashboard`);
    }, 400);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = name.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (cleanPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (isRegister && !cleanName) {
      setError('Please enter your full name.');
      return;
    }

    setBusy(true);

    try {
      if (supabase) {
        if (isRegister) {
          const { data, error: authErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
            options: {
              data: {
                full_name: cleanName,
                role,
                college: role === 'student' ? college : undefined,
                gender: gender || undefined,
              },
            },
          });

          if (authErr) {
            setError(authErr.message);
            setBusy(false);
            return;
          }

          if (!data.session) {
            setSuccess('Account created! Please check your email to confirm your account, then sign in.');
            setIsRegister(false);
            setBusy(false);
            return;
          }

          const supaUser = {
            id: data.user?.id || 'usr_' + Date.now(),
            name: cleanName,
            email: cleanEmail,
            role,
            college: role === 'student' ? college : undefined,
            gender: gender || '',
          };
          localStorage.setItem('campusnet_session', JSON.stringify({ user: supaUser, role }));
          window.dispatchEvent(new Event('campusnet_auth_change'));
          setSuccess(`Account created successfully! Welcome, ${supaUser.name}. Redirecting...`);
          setTimeout(() => {
            go(`${role}-dashboard`);
          }, 500);
          return;
        } else {
          // Allow built-in demo test credentials locally without hitting Supabase Auth
          if (cleanEmail === 'student@campusnet.in' && cleanPassword === 'student123') {
            const demoStudent = { id: 'demo_std_default', name: 'Rahul Patil', email: cleanEmail, role: 'student' as const, college: 'COEP' };
            localStorage.setItem('campusnet_session', JSON.stringify({ user: demoStudent, role: 'student' }));
            window.dispatchEvent(new Event('campusnet_auth_change'));
            setSuccess(`Signed in successfully! Welcome back, ${demoStudent.name}...`);
            setTimeout(() => go('student-dashboard'), 400);
            return;
          }
          if (cleanEmail === 'provider@campusnet.in' && cleanPassword === 'provider123') {
            const demoProvider = { id: 'demo_prv_default', name: 'Sharma Properties', email: cleanEmail, role: 'provider' as const };
            localStorage.setItem('campusnet_session', JSON.stringify({ user: demoProvider, role: 'provider' }));
            window.dispatchEvent(new Event('campusnet_auth_change'));
            setSuccess(`Signed in successfully! Welcome back, ${demoProvider.name}...`);
            setTimeout(() => go('provider-dashboard'), 400);
            return;
          }

          const { data, error: authErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: cleanPassword,
          });

          if (authErr || !data.user) {
            setError(authErr?.message || 'Invalid email or password.');
            setBusy(false);
            return;
          }

          const meta = data.user.user_metadata || {};
          let profileData: { full_name?: string; role?: string; phone?: string } | null = null;
          try {
            const { data: prof } = await supabase
              .from('profiles')
              .select('full_name, role, phone')
              .eq('id', data.user.id)
              .maybeSingle();
            profileData = prof;
          } catch {}

          const resolvedRole = (profileData?.role || meta.role || 'student') as 'student' | 'provider' | 'admin';
          const resolvedName = profileData?.full_name || meta.full_name || cleanEmail.split('@')[0];
          const supaUser = {
            id: data.user.id,
            name: resolvedName,
            email: cleanEmail,
            role: resolvedRole,
            college: meta.college || undefined,
            gender: meta.gender || '',
            phone: profileData?.phone || meta.phone || undefined,
            phoneVerified: Boolean(data.user.phone || meta.phone_verified),
          };

          localStorage.setItem('campusnet_session', JSON.stringify({ user: supaUser, role: resolvedRole }));
          window.dispatchEvent(new Event('campusnet_auth_change'));
          setSuccess(`Signed in successfully! Welcome back, ${resolvedName}...`);
          setTimeout(() => {
            go(`${resolvedRole}-dashboard`);
          }, 400);
          return;
        }
      }

      const storedUsersRaw = localStorage.getItem('campusnet_users');
      const storedUsers: Array<{ id: string; name: string; email: string; password: string; role: 'student' | 'provider'; college?: string; gender?: string; phone?: string; phoneVerified?: boolean }> =
        storedUsersRaw ? JSON.parse(storedUsersRaw) : [];

      if (isRegister) {
        const existing = storedUsers.find(u => u.email === cleanEmail);
        if (existing) {
          setError('An account with this email already exists. Please sign in instead.');
          setBusy(false);
          return;
        }

        const newUser = {
          id: 'usr_' + Date.now(),
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          role,
          college: role === 'student' ? college : undefined,
          gender: gender || '',
        };

        storedUsers.push(newUser);
        localStorage.setItem('campusnet_users', JSON.stringify(storedUsers));

        localStorage.setItem('campusnet_session', JSON.stringify({ user: newUser, role: newUser.role }));
        window.dispatchEvent(new Event('campusnet_auth_change'));

        setSuccess(`Account created successfully! Welcome, ${newUser.name}. Redirecting...`);
        setTimeout(() => {
          go(`${newUser.role}-dashboard`);
        }, 500);
      } else {
        let user = storedUsers.find(u => u.email === cleanEmail && u.password === cleanPassword);

        if (!user) {
          if (cleanEmail === 'student@campusnet.in' && cleanPassword === 'student123') {
            user = { id: 'demo_std_default', name: 'Rahul Patil', email: cleanEmail, password: cleanPassword, role: 'student', college: 'COEP' };
          } else if (cleanEmail === 'provider@campusnet.in' && cleanPassword === 'provider123') {
            user = { id: 'demo_prv_default', name: 'Sharma Properties', email: cleanEmail, password: cleanPassword, role: 'provider' };
          }
        }

        if (!user) {
          const emailExists = storedUsers.find(u => u.email === cleanEmail);
          if (emailExists) {
            setError('Incorrect password. Please verify and try again.');
          } else {
            setError('No account found with this email. Click "Need an account? Register" below to create one.');
          }
          setBusy(false);
          return;
        }

        localStorage.setItem('campusnet_session', JSON.stringify({ user, role: user.role }));
        window.dispatchEvent(new Event('campusnet_auth_change'));

        setSuccess(`Signed in successfully! Welcome back, ${user.name}...`);
        setTimeout(() => {
          go(`${user.role}-dashboard`);
        }, 400);
      }
    } catch (caught) {
      console.error(caught);
      setError('Something went wrong during authentication. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card" style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              padding: '10px 0',
              fontWeight: 700,
              fontSize: 13,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: !isRegister ? '#e67555' : '#64748b',
              borderBottom: !isRegister ? '2px solid #e67555' : '2px solid transparent'
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              padding: '10px 0',
              fontWeight: 700,
              fontSize: 13,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: isRegister ? '#e67555' : '#64748b',
              borderBottom: isRegister ? '2px solid #e67555' : '2px solid transparent'
            }}
          >
            Create Account
          </button>
        </div>

        <p className="eyebrow">CAMPUSNET SECURE ACCESS</p>
        <h1 style={{ fontSize: 26, margin: '4px 0 8px' }}>
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h1>
        <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 16px', lineHeight: 1.5 }}>
          {isRegister
            ? 'Join CampusNet to bookmark student housing, calculate living costs, and contact verified providers.'
            : 'Sign in to access your student dashboard, saved homes, and active enquiries.'}
        </p>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', padding: '10px 14px', borderRadius: 6, fontSize: 13, marginBottom: 16, fontWeight: 600 }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
                Full Name <span style={{ color: '#e67555' }}>*</span>
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Patil or Priya Sharma"
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13 }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
              Email Address <span style={{ color: '#e67555' }}>*</span>
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu or gmail.com"
              style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13 }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
              Password <span style={{ color: '#e67555' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                required
                minLength={6}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13, paddingRight: 50 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#64748b' }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {isRegister && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
                  Account Type
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'student' | 'provider')}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13, background: '#fff' }}
                >
                  <option value="student">🎓 Student (Looking for housing / flatmates)</option>
                  <option value="provider">🏢 Accommodation Provider (Hostel / PG Owner)</option>
                </select>
              </div>

              {role === 'student' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
                      Your College / University in Pune
                    </label>
                    <select
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13, background: '#fff' }}
                    >
                      <option value="COEP Technological University">COEP Technological University (Shivajinagar)</option>
                      <option value="MIT Academy of Engineering">MIT Academy of Engineering (Alandi)</option>
                      <option value="Dnyanvilas College of Engineering">Dnyanvilas College of Engineering (Dudulgaon)</option>
                      <option value="MIT Arts, Commerce and Science College">MIT ACSC (Alandi)</option>
                      <option value="Ajeenkya DY Patil University">Ajeenkya DY Patil University (Charholi / Alandi Rd)</option>
                      <option value="MAEER's Saint Dnyaneshwar B.Ed. College">MAEER's Saint Dnyaneshwar B.Ed. College (Alandi)</option>
                      <option value="MIT World Peace University">MIT World Peace University (Kothrud)</option>
                      <option value="Symbiosis Institute of Technology">Symbiosis Institute of Technology (Lavale/Hinjawadi)</option>
                      <option value="Vishwakarma Institute of Technology">VIT Pune (Bibwewadi)</option>
                      <option value="Fergusson College">Fergusson College (FC Road)</option>
                      <option value="Savitribai Phule Pune University">SPPU (Ganeshkhind)</option>
                      <option value="Pune Institute of Computer Technology">PICT (Dhankawadi)</option>
                      <option value="Symbiosis Law School">Symbiosis Law School (Viman Nagar)</option>
                      <option value="Army Institute of Technology">Army Institute of Technology (Dighi)</option>
                      <option value="Other Pune Institution">Other Pune Institution</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#183d3b', marginBottom: 5 }}>
                      Gender / Stay Filter Preference
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as '' | 'Women' | 'Men')}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #dce5df', borderRadius: 4, fontSize: 13, background: '#fff' }}
                    >
                      <option value="">All Stays (Show Boys, Girls & Flats)</option>
                      <option value="Women">Female (Auto-filter Girls / Women PGs & Hostels)</option>
                      <option value="Men">Male (Auto-filter Boys / Men PGs & Hostels)</option>
                    </select>
                  </div>
                </>
              )}

              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b', lineHeight: 1.45 }}>
                📱 Add & verify your mobile number via SMS OTP inside Profile Settings after signing in.
              </p>
            </>
          )}

          <button
            type="submit"
            className="solid-button wide-button"
            disabled={busy}
            style={{ width: '100%', padding: '13px 18px', fontSize: 14, marginTop: 8, cursor: busy ? 'not-allowed' : 'pointer' }}
          >
            {busy ? 'Processing...' : isRegister ? 'Create account' : 'Sign in securely'} <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button
            type="button"
            className="text-action center-action"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccess('');
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}
          >
            {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </button>
        </div>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px dashed #dce5df', textAlign: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
            ⚡ Instant Quick Test (One-Click Demo)
          </span>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleQuickDemo('student')}
              style={{
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                cursor: 'pointer'
              }}
            >
              🎓 Student Demo (Rahul Patil)
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('provider')}
              style={{
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                cursor: 'pointer'
              }}
            >
              🏢 Provider Demo (Sharma PG)
            </button>
          </div>
        </div>

        <small className="auth-note" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18, color: '#94a3b8', fontSize: 11 }}>
          <ShieldCheck size={14} /> Local & Cloud Encrypted Verification
        </small>
      </div>
    </section>
  );
}


export function AboutPage() { return <InfoPage title="A better way to find where you belong." eyebrow="ABOUT CAMPUSNEST"><p>CampusNest gives students and working professionals the context they need to choose a home with confidence. We bring listings, services, real vacancy, and transparent cost into one considered place.</p><div className="info-points"><span><CheckCircle2 /> Honest prices, not bait listings</span><span><CheckCircle2 /> Current capacity, not stale promises</span><span><CheckCircle2 /> Providers and places verified</span></div></InfoPage> }
export function SafetyPage() { return <InfoPage title="Keep the move safe." eyebrow="SAFETY GUIDELINES"><p>Meet providers in public first, verify the address yourself, and never send money before seeing the place and confirming the agreement. CampusNest does not process payments.</p><div className="info-points"><span><ShieldCheck /> Never share OTPs or passwords</span><span><ShieldCheck /> Report suspicious or outdated listings</span><span><ShieldCheck /> Use enquiries to keep a clear record</span></div></InfoPage> }
function InfoPage({ title, eyebrow, children }: { title: string; eyebrow: string; children: React.ReactNode }) { return <section className="info-page"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children}</section> }

export function ModulePage({ title, eyebrow, role, go }: { title: string; eyebrow: string; role: 'student' | 'provider' | 'admin'; go: (page: string) => void }) {
  const normalized = title.toLowerCase();
  const isEnquiries = normalized.includes('enquir');
  const isReviews = normalized.includes('review');
  const isReports = normalized.includes('report');
  const isMyListings = normalized.includes('my listings') || normalized.includes('edit listing') || normalized.includes('pending listings');

  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Listing[]>([]);
  const [repliedIds, setRepliedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadModuleRecords = () => {
    setDrafts(getProviderDraftListings());
    try {
      setRepliedIds(JSON.parse(localStorage.getItem('campusnet_replied_enquiries') || '[]'));
    } catch {
      setRepliedIds([]);
    }
    try {
      setReports(JSON.parse(localStorage.getItem('campusnet_reports') || '[]'));
    } catch {
      setReports([]);
    }

    if (isEnquiries) {
      void fetchMyEnquiries()
        .then((res) => {
          setEnquiries(Array.isArray(res) ? res : []);
          setLoading(false);
        })
        .catch(() => {
          setEnquiries([]);
          setLoading(false);
        });
      return;
    }

    if (isReviews) {
      try {
        setReviews(JSON.parse(localStorage.getItem('campusnet_reviews') || '[]'));
      } catch {
        setReviews([]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadModuleRecords();
    const handleRefresh = () => loadModuleRecords();
    window.addEventListener('campusnet_enquiry_change', handleRefresh);
    window.addEventListener('campusnet_review_change', handleRefresh);
    window.addEventListener('campusnet_listing_change', handleRefresh);
    return () => {
      window.removeEventListener('campusnet_enquiry_change', handleRefresh);
      window.removeEventListener('campusnet_review_change', handleRefresh);
      window.removeEventListener('campusnet_listing_change', handleRefresh);
    };
  }, [role, isEnquiries, isReviews, isReports, isMyListings]);

  const markReplied = (enqId: string) => {
    const next = repliedIds.includes(enqId) ? repliedIds : [...repliedIds, enqId];
    setRepliedIds(next);
    try {
      localStorage.setItem('campusnet_replied_enquiries', JSON.stringify(next));
    } catch {}
    notifyToast('Enquiry marked as replied.', 'success');
  };

  const approveListingRecord = async (listing: Listing) => {
    try {
      if (supabase && isUuid(listing.id)) {
        await approveSupabaseListing(listing.id);
      } else {
        approveLocalProviderListing(listing.id);
      }
      setDrafts(getProviderDraftListings());
      notifyToast(`"${listing.title}" verified & published to student search.`, 'success');
    } catch (caught) {
      notifyToast(caught instanceof Error ? caught.message : 'Could not verify listing.', 'warning');
    }
  };

  const deleteDraft = (draftId: string) => {
    try {
      const raw = localStorage.getItem('campusnet_provider_drafts') || '[]';
      const filtered = (JSON.parse(raw) as Array<{ id: string }>).filter((d) => d.id !== draftId);
      localStorage.setItem('campusnet_provider_drafts', JSON.stringify(filtered));
      setDrafts(getProviderDraftListings());
      notifyToast('Draft listing removed.', 'info');
    } catch {}
  };

  const resolveReport = (repId: string) => {
    const next = reports.filter((r) => r.id !== repId);
    setReports(next);
    try {
      localStorage.setItem('campusnet_reports', JSON.stringify(next));
    } catch {}
    notifyToast('Report marked as resolved.', 'success');
  };

  return (
    <section className="page-section workspace">
      <RoleBanner role={role} />
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1 style={{ textTransform: 'capitalize' }}>{title}</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {role === 'provider' && (
            <button className="solid-button" onClick={() => go('add-listing')}>
              Add listing <ArrowRight size={15} />
            </button>
          )}
          <button className="outline-button" onClick={() => go(`${role}-dashboard`)}>
            Back to dashboard
          </button>
        </div>
      </div>

      <div className="workspace-panel">
        {loading ? (
          <div className="loading-state">Loading your records...</div>
        ) : isEnquiries ? (
          enquiries.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {enquiries.map((enq) => {
                const isReplied = repliedIds.includes(enq.id) || enq.status === 'replied';
                return (
                  <div key={enq.id} className="activity-row" style={{ gridTemplateColumns: '1fr auto auto', gap: 12 }}>
                    <div>
                      <strong style={{ fontSize: 14, color: '#183d3b' }}>
                        {enq.listings?.title || `Enquiry for Listing ${enq.listing_id}`}
                      </strong>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#71817d' }}>"{enq.message}"</p>
                      <small style={{ color: '#9aa7a3', fontSize: 10 }}>
                        {new Date(enq.created_at).toLocaleDateString()} · {enq.listings?.locality || 'Pune'}
                      </small>
                    </div>
                    <span className="verification-badge" style={{ textTransform: 'capitalize' }}>
                      {isReplied ? 'Replied' : enq.status || 'Active'}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {role === 'provider' && !isReplied && (
                        <button
                          className="solid-button"
                          style={{ padding: '6px 12px', fontSize: 11 }}
                          onClick={() => markReplied(enq.id)}
                        >
                          Mark replied
                        </button>
                      )}
                      <button
                        className="outline-button"
                        style={{ padding: '6px 12px', fontSize: 11 }}
                        onClick={() => go(`listing/${enq.listing_id}`)}
                      >
                        View Home
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 20px 40px' }}>
              <EmptyState
                title="No active enquiries yet"
                text={role === 'provider'
                  ? 'Student enquiries about your properties will appear here as soon as seekers reach out.'
                  : "You haven't contacted any property providers yet. Browse verified student housing across Pune and send an enquiry to chat with landlords."}
              />
              <button
                className="solid-button"
                onClick={() => go('search')}
                style={{ margin: '15px auto 0', display: 'inline-flex' }}
              >
                Explore verified homes <ArrowRight size={15} />
              </button>
            </div>
          )
        ) : isReviews ? (
          reviews.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {reviews.map((rev) => (
                <div key={rev.id} className="activity-row" style={{ gridTemplateColumns: '1fr auto auto', gap: 12 }}>
                  <div>
                    <strong style={{ fontSize: 14, color: '#183d3b' }}>{rev.listing_title}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#71817d' }}>"{rev.comment}"</p>
                    <small style={{ color: '#9aa7a3', fontSize: 10 }}>
                      {new Date(rev.created_at).toLocaleDateString()}
                    </small>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#e39b48' }}>
                    ⭐ {rev.rating} / 5
                  </span>
                  <button
                    className="outline-button"
                    style={{ padding: '6px 12px', fontSize: 11 }}
                    onClick={() => go(`listing/${rev.listing_id}`)}
                  >
                    View Home
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 20px 40px' }}>
              <EmptyState
                title="No reviews submitted yet"
                text="Open any accommodation's Reviews tab to share your feedback and help fellow students make confident choices."
              />
              <button
                className="solid-button"
                onClick={() => go('search')}
                style={{ margin: '15px auto 0', display: 'inline-flex' }}
              >
                Find accommodations to review <ArrowRight size={15} />
              </button>
            </div>
          )
        ) : isReports ? (
          reports.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {reports.map((rep) => (
                <div key={rep.id} className="activity-row" style={{ gridTemplateColumns: '1fr auto auto', gap: 12 }}>
                  <div>
                    <strong style={{ fontSize: 14, color: '#0F2942', textTransform: 'capitalize' }}>
                      {String(rep.reason || 'Listing issue').replace(/[_-]/g, ' ')}
                    </strong>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#71817d' }}>{rep.description || 'Submitted for moderation review.'}</p>
                    <small style={{ color: '#9aa7a3', fontSize: 10 }}>
                      Listing ID: {rep.listing_id} · {new Date(rep.created_at).toLocaleDateString()}
                    </small>
                  </div>
                  <button
                    className="outline-button"
                    style={{ padding: '6px 12px', fontSize: 11 }}
                    onClick={() => go(`listing/${rep.listing_id}`)}
                  >
                    Inspect Listing
                  </button>
                  <button
                    className="solid-button"
                    style={{ padding: '6px 12px', fontSize: 11 }}
                    onClick={() => resolveReport(rep.id)}
                  >
                    Mark Resolved
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No open moderation reports"
              text="All community reports have been reviewed. New listing flags submitted by students appear here."
            />
          )
        ) : isMyListings ? (
          [...drafts, ...sampleListings.slice(0, 6)].map((listing) => (
            <div className="activity-row" key={listing.id} style={{ gap: 12, flexWrap: 'wrap' }}>
              <span style={{ flex: '1 1 240px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <b>{listing.title}</b>
                  <VerificationBadge
                    verified={listing.verified}
                    status={listing.verificationStatus || listing.legalInfo?.verificationTier}
                  />
                </div>
                <small style={{ display: 'block' }}>
                  {listing.locality}, {listing.city}
                  {listing.legalInfo ? ` · ${listing.legalInfo.registrationType} (${maskLegalRef(listing.legalInfo.registrationNumber)}) · ${listing.legalInfo.agreementType}` : ''}
                </small>
              </span>
              <VacancyStatus available={listing.available} total={listing.total} />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {!listing.verified && (role === 'admin' || normalized.includes('pending') || listing.legalInfo?.declarationAccepted) && (
                  <button
                    className="solid-button"
                    style={{ padding: '6px 12px', fontSize: 11, background: '#059669' }}
                    onClick={() => void approveListingRecord(listing)}
                  >
                    <ShieldCheck size={13} /> Verify & Approve
                  </button>
                )}
                <button className="outline-button" style={{ padding: '6px 12px', fontSize: 11 }} onClick={() => go(`listing/${listing.id}`)}>
                  View
                </button>
                {listing.id.startsWith('draft_') && (
                  <button className="text-action" style={{ color: '#b91c1c', fontSize: 11 }} onClick={() => deleteDraft(listing.id)}>
                    Delete draft
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          sampleListings.slice(0, 8).map((listing) => (
            <div className="activity-row" key={listing.id} style={{ gap: 12 }}>
              <span>
                <b>{listing.title}</b>
                <small style={{ display: 'block' }}>{listing.locality}, {listing.city}</small>
              </span>
              <VacancyStatus available={listing.available} total={listing.total} />
              <button className="outline-button" style={{ padding: '6px 12px', fontSize: 11 }} onClick={() => go(`listing/${listing.id}`)}>
                Inspect
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function LiveSearchPage({ go }: { go: (page: string) => void }) { const [query, setQuery] = useState(''); const [listings, setListings] = useState<Listing[]>([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [extraFilters, setExtraFilters] = useState<ListingFilters>({}); const runSearch = async (value = query, filters: ListingFilters = extraFilters) => { setLoading(true); setError(''); try { setListings(await fetchListings({ query: value, ...filters, sort: 'updated' })) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not load listings.'); setListings([]) } finally { setLoading(false) } }; useEffect(() => { if (supabase) void runSearch('', {}).catch(() => {}) }, []); const visible = supabase && listings.length > 0 ? listings : sampleListings; return <section className="page-section"><div className="page-heading"><div><p className="eyebrow">SEARCH RESULTS</p><h1>Homes near your next destination</h1><p>{supabase && listings.length > 0 ? `${listings.length} verified places match your search.` : `${visible.length} verified Pune places available.`}</p></div></div><SearchBar onSearch={(value) => { setQuery(value); void runSearch(value, extraFilters) }} /><CategorySelector onSelect={(category) => { const value = category === 'All homes' ? '' : category.slice(0, -1).toLowerCase(); setQuery(value); void runSearch(value, extraFilters) }} /><div className="search-layout"><FilterSidebar onApply={(f) => { setExtraFilters(f); void runSearch(query, f); }} /><div className="result-stack">{loading ? <div className="loading-state">Loading verified listings...</div> : error ? <div className="error-state"><p>{error}</p></div> : visible.map((listing) => <ListingCard key={listing.id} listing={listing} onOpen={() => go(`listing/${listing.id}`)} />)}</div></div></section> }

export function LiveListingPage({ id, go }: { id: string; go: (page: string) => void }) {
  const [listing, setListing] = useState<Listing | null>(() => findLocalListingById(id) ?? null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(supabase && !findLocalListingById(id)))

  useEffect(() => {
    let active = true
    const localMatch = findLocalListingById(id)
    if (localMatch) {
      setListing(localMatch)
      setLoading(false)
      return () => { active = false }
    }
    if (!supabase || !id || !isUuid(id)) {
      setListing(id ? null : (sampleListings[0] ?? null))
      setLoading(false)
      return () => { active = false }
    }
    setLoading(true)
    void getListing(id)
      .then((fetched) => {
        if (!active) return
        setListing(fetched)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setListing(null)
        setLoading(false)
      })
    return () => { active = false }
  }, [id])

  if (loading) return <section className="page-section"><LoadingState /></section>

  if (!listing) {
    return (
      <section className="page-section" style={{ textAlign: 'center', padding: '48px 20px' }}>
        <EmptyState title="Listing unavailable" text="This listing may have been removed or is awaiting approval." />
        <button className="solid-button" onClick={() => go('search')} style={{ margin: '16px auto 0', display: 'inline-flex' }}>
          Back to search <ArrowRight size={15} />
        </button>
      </section>
    )
  }

  return <ListingDetailView listing={listing} go={go} />
}

export const LiveAuthPage = AuthPage;


export function ProviderListingForm({ go }: { go: (page: string) => void }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<'flat' | 'hostel' | 'pg' | 'mess' | 'laundry'>('pg')
  const [locality, setLocality] = useState('Kothrud')
  const [collegeName, setCollegeName] = useState(puneColleges[0]?.name || 'COEP Technological University')
  const [address, setAddress] = useState('')
  const [rent, setRent] = useState('')
  const [deposit, setDeposit] = useState('')
  const [capacity, setCapacity] = useState('')
  const [roomType, setRoomType] = useState('Double Sharing')
  const [genderPreference, setGenderPreference] = useState<'Any' | 'Men' | 'Women'>('Any')
  const [wifiAvailable, setWifiAvailable] = useState(true)
  const [foodAvailable, setFoodAvailable] = useState(false)
  const [laundryAvailable, setLaundryAvailable] = useState(false)
  const [description, setDescription] = useState('')
  const [ownerLegalName, setOwnerLegalName] = useState('')
  const [ownershipRole, setOwnershipRole] = useState<LegalVerificationInfo['ownershipRole']>('Property Owner')
  const [contactPhone, setContactPhone] = useState('')
  const [registrationType, setRegistrationType] = useState<LegalVerificationInfo['registrationType']>('Maharashtra Shop Act (Gumasta)')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [agreementType, setAgreementType] = useState<LegalVerificationInfo['agreementType']>('Registered Leave & License (11 Months)')
  const [noticePeriodDays, setNoticePeriodDays] = useState('30')
  const [depositRefundDays, setDepositRefundDays] = useState('15')
  const [policeVerification, setPoliceVerification] = useState(true)
  const [fireSafetyNoc, setFireSafetyNoc] = useState(true)
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [declarationAccepted, setDeclarationAccepted] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const previews = useMemo(
    () => files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [files]
  )

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url))
    }
  }, [previews])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (ownerLegalName.trim().length < 3) {
      setError('Please enter the full legal name of the property owner or authorized operator.')
      return
    }
    const normalizedPhone = normalizeIndianPhone(contactPhone)
    if (!normalizedPhone) {
      setError('Please enter a valid 10-digit Indian mobile number for owner/warden verification.')
      return
    }
    if (registrationNumber.trim().length < 5) {
      setError('Please enter a valid property legal reference / registration number (e.g. Gumasta, Index II, or PMC Tax ID).')
      return
    }
    if (!declarationAccepted) {
      setError('Please accept the Legal Ownership & Zero-Brokerage Declaration before submitting.')
      return
    }
    if (!files.length) {
      setError('Please upload at least one real photograph of your property.')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const legalInfo: LegalVerificationInfo = {
        ownerLegalName: ownerLegalName.trim(),
        ownershipRole,
        contactPhone: normalizedPhone,
        registrationType,
        registrationNumber: registrationNumber.trim().toUpperCase(),
        agreementType,
        noticePeriodDays: Math.max(0, Number(noticePeriodDays || 30)),
        depositRefundDays: Math.max(0, Number(depositRefundDays || 15)),
        policeVerification,
        fireSafetyNoc,
        proofFileName: proofFile?.name || undefined,
        declarationAccepted: true,
        submittedAt: new Date().toISOString(),
        verificationTier: 'documents_submitted',
      }

      const payload = {
        title: title.trim(),
        category,
        description: description.trim(),
        address: address.trim(),
        locality: locality.trim(),
        city: 'Pune',
        college_name: collegeName,
        monthly_rent: Number(rent),
        security_deposit: Number(deposit || 0),
        room_type: roomType,
        gender_preference: genderPreference,
        total_capacity: Number(capacity),
        available_capacity: Number(capacity),
        food_available: foodAvailable,
        laundry_available: laundryAvailable,
        wifi_available: wifiAvailable,
        legal_info: legalInfo,
      }

      if (supabase) {
        const { data: authData } = await supabase.auth.getUser()
        if (authData?.user) {
          await createListing(payload, files)
          window.dispatchEvent(new Event('campusnet_listing_change'))
          setSuccess('Listing & legal disclosure submitted for admin verification! Redirecting to workspace...')
          setTimeout(() => go('provider-dashboard'), 700)
          return
        }
      }

      // Demo / offline fallback when using Quick Provider Demo
      const fileToDataUrl = (file: File) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = () => {
            const rawUrl = typeof reader.result === 'string' ? reader.result : ''
            const img = new Image()
            img.onload = () => {
              const maxW = 800
              const scale = img.width > maxW ? maxW / img.width : 1
              const canvas = document.createElement('canvas')
              canvas.width = Math.round(img.width * scale)
              canvas.height = Math.round(img.height * scale)
              const ctx = canvas.getContext('2d')
              if (ctx) {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
                resolve(canvas.toDataURL('image/jpeg', 0.78))
              } else {
                resolve(rawUrl)
              }
            }
            img.onerror = () => resolve(rawUrl)
            img.src = rawUrl
          }
          reader.onerror = () => resolve('')
          reader.readAsDataURL(file)
        })

      const savedImages = (await Promise.all(files.slice(0, 4).map(fileToDataUrl))).filter(Boolean)

      try {
        const raw = localStorage.getItem('campusnet_provider_drafts') || '[]'
        const drafts = JSON.parse(raw)
        drafts.unshift({
          id: 'draft_' + Date.now(),
          ...payload,
          phone_number: normalizedPhone,
          verification_status: 'address_verified',
          images: savedImages,
          status: 'pending',
          created_at: new Date().toISOString(),
        })
        localStorage.setItem('campusnet_provider_drafts', JSON.stringify(drafts))
        window.dispatchEvent(new Event('campusnet_listing_change'))
      } catch {}
      setSuccess('Property & legal disclosure submitted! It is visible in Admin Verification Queue and your Provider Workspace.')
      setTimeout(() => go('provider-dashboard'), 900)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit listing.')
    } finally {
      setBusy(false)
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const inputClass =
    'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F2942] outline-none transition focus:border-[#F97316] focus:ring-2 focus:ring-orange-100'
  const labelClass = 'block text-xs font-bold uppercase tracking-wide text-slate-600'

  return (
    <section className="page-section">
      <div className="page-heading" style={{ alignItems: 'center', marginBottom: 24 }}>
        <div>
          <p className="eyebrow">PROVIDER AREA · VERIFIED SUBMISSION</p>
          <h1 style={{ marginBottom: 6 }}>Add a listing</h1>
          <p style={{ margin: 0, color: '#64748B' }}>
            Submit real property details and photos for student discovery and administrator approval.
          </p>
        </div>
        <button
          type="button"
          className="outline-button"
          onClick={() => go('provider-dashboard')}
        >
          ← Back to Workspace
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(310px,0.85fr)] lg:items-start">
        <form
          onSubmit={submit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div>
            <h2 className="font-heading text-base font-bold text-[#0F2942]">1. Property Identity & Location</h2>
            <p className="mt-0.5 text-xs text-slate-500">Provide the real business/hostel name and Pune address.</p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Property Title <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Scholar's Comfort PG, Kothrud"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className={inputClass}
                >
                  <option value="pg">PG Accommodation</option>
                  <option value="hostel">Student Hostel</option>
                  <option value="flat">Shared Flat / 1RK</option>
                  <option value="mess">Mess / Tiffin</option>
                  <option value="laundry">Laundry Service</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Room Sharing Type</label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className={inputClass}
                >
                  <option value="Single Private Room">Single Private Room</option>
                  <option value="Double Sharing">Double Sharing</option>
                  <option value="Triple Sharing">Triple Sharing</option>
                  <option value="1BHK / 2BHK Shared">1BHK / 2BHK Shared</option>
                  <option value="Studio / 1RK">Studio / 1RK</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Pune Locality</label>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className={inputClass}
                >
                  {[
                    'Kothrud', 'Shivajinagar', 'Viman Nagar', 'Alandi', 'Karve Nagar',
                    'Baner', 'Wakad', 'Hinjewadi', 'Deccan Gymkhana', 'Dhankawadi',
                    'Bibwewadi', 'Dighi', 'Hadapsar', 'Aundh', 'Lavale', 'Lohegaon'
                  ].map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Nearest Campus</label>
                <select
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className={inputClass}
                >
                  {puneColleges.map((c) => (
                    <option key={c.id} value={c.name}>{c.shortName} — {c.area}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Street Address <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Plot 14, Paud Road, near MIT-WPU Gate"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h2 className="font-heading text-base font-bold text-[#0F2942]">2. Rent, Capacity & Amenities</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={labelClass}>
                  Monthly Rent (₹) <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  min="0"
                  type="number"
                  value={rent}
                  onChange={(e) => setRent(e.target.value)}
                  placeholder="e.g. 8500"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Security Deposit (₹)</label>
                <input
                  min="0"
                  type="number"
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  placeholder="e.g. 15000"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Total Beds / Capacity <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  min="1"
                  type="number"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="e.g. 20"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className={labelClass}>Tenant Preference</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { value: 'Any' as const, label: 'Co-ed / Any' },
                    { value: 'Men' as const, label: 'Boys Only' },
                    { value: 'Women' as const, label: 'Girls Only' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setGenderPreference(opt.value)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        genderPreference === opt.value
                          ? 'border-[#0F2942] bg-[#0F2942] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className={labelClass}>Included Amenities</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { active: wifiAvailable, toggle: () => setWifiAvailable((v) => !v), label: 'Wi-Fi', Icon: Wifi },
                    { active: foodAvailable, toggle: () => setFoodAvailable((v) => !v), label: 'Meals', Icon: Utensils },
                    { active: laundryAvailable, toggle: () => setLaundryAvailable((v) => !v), label: 'Laundry', Icon: Shirt },
                  ].map(({ active, toggle, label, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={toggle}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className={labelClass}>
                Description & Rules <span className="text-[#F97316]">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe room furnishings, CCTV/security, curfew timings, nearby bus stops, and mess inclusions..."
                className={`${inputClass} min-h-[104px] resize-y`}
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#0F2942]">
                  <Scale size={16} className="text-[#059669]" /> 3. Legal Ownership, Licensing & Tenant Compliance
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Required to prevent fake/broker bait listings. Reference IDs are masked on student cards while full terms are audited before approval.
                </p>
              </div>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#059669]">
                Mandatory Compliance
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Owner / Operator Legal Name <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  value={ownerLegalName}
                  onChange={(e) => setOwnerLegalName(e.target.value)}
                  placeholder="Full name as on Property Tax / Index II / Aadhaar"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Authority Role</label>
                <select
                  value={ownershipRole}
                  onChange={(e) => setOwnershipRole(e.target.value as LegalVerificationInfo['ownershipRole'])}
                  className={inputClass}
                >
                  <option value="Property Owner">Property Owner</option>
                  <option value="Authorized Warden / Manager">Authorized Warden / Manager</option>
                  <option value="Registered Hostel Operator">Registered Hostel Operator</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Verified Contact Phone <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="10-digit mobile (e.g. 9823012345)"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Primary Legal Proof Type <span className="text-[#F97316]">*</span>
                </label>
                <select
                  value={registrationType}
                  onChange={(e) => setRegistrationType(e.target.value as LegalVerificationInfo['registrationType'])}
                  className={inputClass}
                >
                  <option value="Maharashtra Shop Act (Gumasta)">Maharashtra Shop Act (Gumasta)</option>
                  <option value="Property Index II / Tax Receipt">Property Index II / Tax Receipt</option>
                  <option value="Registered Leave & License">Registered Leave &amp; License</option>
                  <option value="Pune Municipal NOC">Pune Municipal (PMC / PMRDA) NOC</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Document / Registration Reference No. <span className="text-[#F97316]">*</span>
                </label>
                <input
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="e.g. PMC/GUMASTA/2026/88412"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Rental Agreement Standard</label>
                <select
                  value={agreementType}
                  onChange={(e) => setAgreementType(e.target.value as LegalVerificationInfo['agreementType'])}
                  className={inputClass}
                >
                  <option value="Registered Leave & License (11 Months)">Registered Leave &amp; License (11 Months)</option>
                  <option value="Standard Student Hostel Agreement">Standard Student Hostel Agreement</option>
                  <option value="Written PG Terms & Receipt">Written PG Terms &amp; Receipt</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Exit Notice Period (Days)</label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Deposit Refund Timeline (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={depositRefundDays}
                  onChange={(e) => setDepositRefundDays(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setPoliceVerification((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  policeVerification ? 'border-[#0F2942] bg-[#0F2942] text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <ShieldCheck size={14} /> Pune Police Tenant Intimation Compliant
              </button>
              <button
                type="button"
                onClick={() => setFireSafetyNoc((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  fireSafetyNoc ? 'border-[#0F2942] bg-[#0F2942] text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <CheckCircle2 size={14} /> Fire Extinguisher &amp; Emergency Exit Ready
              </button>
            </div>

            <div className="mt-4">
              <label className={labelClass}>Supporting Ownership / License Proof (Optional PDF or Image)</label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3 text-xs transition hover:border-[#059669] hover:bg-emerald-50/30">
                <span className="flex items-center gap-2 font-semibold text-[#0F2942]">
                  <FileText size={15} className="text-[#059669]" />
                  {proofFile ? `Attached: ${proofFile.name}` : 'Attach Gumasta / Property Tax / Leave & License copy'}
                </span>
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600">
                  {proofFile ? 'Change' : 'Browse'}
                </span>
                <input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs leading-relaxed text-[#0F2942]">
              <input
                type="checkbox"
                checked={declarationAccepted}
                onChange={(e) => setDeclarationAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#059669]"
              />
              <span>
                <strong>Legal Ownership &amp; Zero-Brokerage Declaration:</strong> I confirm that I am the rightful owner or authorized operator of this property, all rent/deposit and registration details are truthful, and a written student agreement + digital receipt will be issued upon move-in.
              </span>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <label className={labelClass}>
              4. Real Property Photographs <span className="text-[#F97316]">*</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Upload up to 4 clear JPG, PNG, or WebP photos (max 5 MB each). Stock images are rejected.
            </p>

            <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition hover:border-[#F97316] hover:bg-orange-50/30">
              <Upload size={22} className="text-[#F97316]" />
              <span className="mt-2 text-sm font-semibold text-[#0F2942]">
                Click to select photos ({files.length} selected)
              </span>
              <span className="mt-0.5 text-xs text-slate-500">JPG, PNG or WebP · Recommended 800px+ width</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))}
                className="sr-only"
              />
            </label>

            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {previews.map((item, idx) => (
                  <div key={item.url} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${item.name}`}
                      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-red-600"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              {success}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => go('provider-dashboard')}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Submitting...' : 'Submit for Approval'} <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Live Student Card Preview
            </div>
            <div className="aspect-[16/10] w-full bg-slate-100">
              {previews[0] ? (
                <img src={previews[0].url} alt="Listing preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-400">
                  <ImageIcon size={28} />
                  <span className="text-xs font-medium">Upload a photo to preview</span>
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                  {category.toUpperCase()} · {declarationAccepted && registrationNumber.trim() ? 'Legal Docs Ready' : 'Legal Review'}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {genderPreference === 'Any' ? 'Co-ed' : `${genderPreference} Only`}
                </span>
              </div>
              <h3 className="mt-2 line-clamp-2 font-heading text-base font-bold text-[#0F2942]">
                {title.trim() || 'Your Property Title'}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <MapPin size={12} className="text-[#F97316]" /> {locality}, Pune · Near {collegeName.split(' ')[0]}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-600">
                <span>{roomType}</span>
                {wifiAvailable && <span>· Wi-Fi</span>}
                {foodAvailable && <span>· Meals</span>}
                {laundryAvailable && <span>· Laundry</span>}
              </div>
              <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                <strong className="text-[#0F2942]">{agreementType}</strong>
                <div>
                  {ownerLegalName.trim() ? `Owner: ${ownerLegalName.trim()}` : 'Legal owner name pending'} · {noticePeriodDays || 30}d notice
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                <div>
                  <strong className="font-heading text-lg font-extrabold text-[#0F2942]">
                    ₹{Number(rent || 0).toLocaleString('en-IN')}
                  </strong>
                  <span className="text-xs text-slate-500">/mo</span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {capacity ? `${capacity} spots` : 'Capacity TBD'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-[#0F2942]">
              <ShieldCheck size={16} className="text-[#059669]" /> Legal Verification Checklist
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className={`mt-0.5 shrink-0 ${ownerLegalName.trim().length >= 3 && normalizeIndianPhone(contactPhone) ? 'text-[#059669]' : 'text-slate-300'}`} />
                <span>Verified owner / operator legal name &amp; 10-digit contact number.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className={`mt-0.5 shrink-0 ${registrationNumber.trim().length >= 5 ? 'text-[#059669]' : 'text-slate-300'}`} />
                <span>{registrationType} reference ID for fraud-prevention audit.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className={`mt-0.5 shrink-0 ${declarationAccepted ? 'text-[#059669]' : 'text-slate-300'}`} />
                <span>Signed Zero-Brokerage &amp; Leave/License agreement disclosure visible to students.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  )
}

export function SavedListingsPage({ go }: { go: (page: string) => void }) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [comparedIds, setComparedIds] = useState<string[]>(() => getComparedListingIds());

  const loadSaved = () => {
    void fetchSaved().then((res) => {
      setListings(res);
      setLoading(false);
    }).catch(() => {
      setListings([]);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadSaved();
    const syncCompare = () => setComparedIds(getComparedListingIds());
    window.addEventListener('campusnet_saved_change', loadSaved);
    window.addEventListener('campusnet_compare_change', syncCompare);
    return () => {
      window.removeEventListener('campusnet_saved_change', loadSaved);
      window.removeEventListener('campusnet_compare_change', syncCompare);
    };
  }, []);

  const handleToggle = async (listingId: string) => {
    await toggleSaved(listingId, true);
    loadSaved();
  };

  const handleCompare = (listingId: string) => {
    const res = toggleCompareWithToast(listingId);
    setComparedIds(res.ids);
  };

  return (
    <section className="page-section">
      <div className="page-heading">
        <div>
          <p className="eyebrow">STUDENT AREA</p>
          <h1>Saved listings</h1>
          <p>Your shortlist, ready when you are.</p>
        </div>
        <button className="outline-button" onClick={() => go('student-dashboard')}>
          Back to dashboard
        </button>
      </div>

      {loading ? (
        <div className="loading-state">Loading saved homes...</div>
      ) : listings.length > 0 ? (
        <div className="listing-grid">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onOpen={() => go(`listing/${listing.id}`)}
              onSave={() => void handleToggle(listing.id)}
              saved={true}
              compareSelected={comparedIds.includes(listing.id)}
              onCompare={() => handleCompare(listing.id)}
            />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '30px 20px 60px' }}>
          <EmptyState
            title="No saved listings yet"
            text="You haven't saved any properties yet. Browse verified PGs, hostels, and flats across Pune and tap the heart icon to add them to your shortlist."
          />
          <button
            className="solid-button"
            onClick={() => go('search')}
            style={{ margin: '15px auto 0', display: 'inline-flex' }}
          >
            Explore verified accommodations <ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
}

export function ProviderWorkspace({ go }: { go: (page: string) => void }) {
  const [listings, setListings] = useState<Listing[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const loadDemoListings = () => {
    const mappedDrafts = getProviderDraftListings()
    setListings([...mappedDrafts, ...sampleListings.slice(0, 6)])
  }

  const load = async () => {
    if (!supabase) {
      loadDemoListings()
      return
    }
    try {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user) {
        loadDemoListings()
        return
      }
      setListings(await fetchProviderListings())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load your listings.')
    }
  }

  useEffect(() => {
    void load()
    const handleRefresh = () => void load()
    window.addEventListener('campusnet_listing_change', handleRefresh)
    return () => window.removeEventListener('campusnet_listing_change', handleRefresh)
  }, [])

  const confirm = async (listing: Listing) => {
    setBusy(listing.id)
    setError('')
    setNotice('')
    try {
      const authData = supabase ? (await supabase.auth.getUser()).data : null
      if (supabase && authData?.user && isUuid(listing.id)) {
        await confirmVacancy(listing.id, listing.available)
        await load()
      } else {
        const now = new Date().toISOString()
        setListings((prev) =>
          prev.map((item) => (item.id === listing.id ? { ...item, lastVerifiedAt: now } : item))
        )
        try {
          const raw = localStorage.getItem('campusnet_provider_drafts') || '[]'
          const drafts = JSON.parse(raw) as Array<{ id: string; lastVerifiedAt?: string }>
          const updated = drafts.map((d) => (d.id === listing.id ? { ...d, lastVerifiedAt: now } : d))
          localStorage.setItem('campusnet_provider_drafts', JSON.stringify(updated))
        } catch {}
      }
      setNotice(`Vacancy confirmed for "${listing.title}" (${listing.available} of ${listing.total} spots open).`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not confirm vacancy.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="page-section workspace">
      <RoleBanner role="provider" />
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">PROVIDER WORKSPACE</p>
          <h1>Keep your listings trustworthy.</h1>
          <p>Confirm availability regularly so seekers can make informed decisions.</p>
        </div>
        <button className="solid-button" onClick={() => go('add-listing')}>
          Add listing <ArrowRight size={16} />
        </button>
      </div>
      {notice && (
        <div
          style={{
            marginBottom: 14,
            padding: '12px 16px',
            borderRadius: 10,
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          ✓ {notice}
        </div>
      )}
      {error && <div className="error-state">{error}</div>}
      <div className="provider-listings">
        {listings.map((listing) => (
          <article className="provider-listing-row" key={listing.id}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                <h3 style={{ margin: 0 }}>{listing.title}</h3>
                <VerificationBadge
                  verified={listing.verified}
                  status={listing.verificationStatus || listing.legalInfo?.verificationTier}
                />
              </div>
              <p>
                {listing.locality}, {listing.city} · {listing.available} of {listing.total} available
                {listing.legalInfo ? ` · ${listing.legalInfo.registrationType} (${maskLegalRef(listing.legalInfo.registrationNumber)})` : ''}
              </p>
              <VacancyFreshness lastVerifiedAt={listing.lastVerifiedAt} />
            </div>
            <div className="provider-listing-actions">
              <button className="outline-button" onClick={() => go(`listing/${listing.id}`)}>
                View
              </button>
              <button
                className="solid-button"
                disabled={busy === listing.id}
                onClick={() => void confirm(listing)}
              >
                {busy === listing.id ? 'Confirming...' : 'Confirm vacancy'} <CheckCircle2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {!listings.length && !error && (
        <EmptyState title="No listings yet" text="Add your first property to start receiving enquiries." />
      )}
    </section>
  )
}

export function CompareSearchPage({
  go,
  initialQuery = '',
  initialCategory = ''
}: {
  go: (page: string) => void
  initialQuery?: string
  initialCategory?: string
}) {
  const [listings, setListings] = useState<Listing[]>([])
  const [draftRev, setDraftRev] = useState(0)
  const housingOnly = useMemo(() => {
    const approvedDrafts = getProviderDraftListings().filter(
      (item) => item.verified && ['hostel', 'pg', 'flat'].includes(item.category.toLowerCase())
    )
    const base = sampleListings.filter((item) => ['hostel', 'pg', 'flat'].includes(item.category.toLowerCase()))
    const seen = new Set(approvedDrafts.map((item) => item.id))
    return [...approvedDrafts, ...base.filter((item) => !seen.has(item.id))]
  }, [draftRev])

  useEffect(() => {
    const handleListingChange = () => setDraftRev((v) => v + 1)
    window.addEventListener('campusnet_listing_change', handleListingChange)
    return () => window.removeEventListener('campusnet_listing_change', handleListingChange)
  }, [])
  const baseListings = useMemo(() => {
    if (!supabase || listings.length === 0) return housingOnly
    const supabaseHousing = listings.filter((item) => ['hostel', 'pg', 'flat'].includes(item.category.toLowerCase()))
    const dbIds = new Set(supabaseHousing.map((item) => item.id))
    return [...supabaseHousing, ...housingOnly.filter((item) => !dbIds.has(item.id))]
  }, [listings, housingOnly])
  const [selected, setSelected] = useState<Listing[]>(() => getComparedListings(baseListings))

  useEffect(() => {
    const handleCompareSync = () => {
      setSelected(getComparedListings(baseListings))
    }
    handleCompareSync()
    window.addEventListener('campusnet_compare_change', handleCompareSync)
    return () => window.removeEventListener('campusnet_compare_change', handleCompareSync)
  }, [baseListings])
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('campusnet_saved_listings')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    const handleSavedChange = () => {
      try {
        const raw = localStorage.getItem('campusnet_saved_listings')
        setSavedIds(raw ? JSON.parse(raw) : [])
      } catch {}
    }
    window.addEventListener('campusnet_saved_change', handleSavedChange)
    return () => window.removeEventListener('campusnet_saved_change', handleSavedChange)
  }, [])
  const readSavedSearchState = () => {
    try {
      const raw = sessionStorage.getItem('campusnet_search_state')
      return raw ? (JSON.parse(raw) as { currentPage?: number; showMap?: boolean; activeFilters?: ListingFilters }) : null
    } catch {
      return null
    }
  }
  const hasExplicitUrlFilter = Boolean(initialQuery || initialCategory)
  const initialSavedSearch = hasExplicitUrlFilter ? null : readSavedSearchState()

  const [showMap, setShowMap] = useState<boolean>(() => Boolean(initialSavedSearch?.showMap))
  const [error, setError] = useState('')
  const [activeFilters, setActiveFilters] = useState<ListingFilters>(() =>
    initialSavedSearch?.activeFilters ?? {
      sort: 'updated',
      query: initialQuery || '',
      category: initialCategory || undefined,
      gender: hasExplicitUrlFilter ? undefined : getProfileGender() || undefined,
    }
  )

  useEffect(() => {
    const syncProfileGender = () => {
      const profileGender = getProfileGender()
      setCurrentPage(1)
      setActiveFilters((prev) => ({
        ...prev,
        gender: profileGender || undefined,
      }))
    }
    window.addEventListener('campusnet_auth_change', syncProfileGender)
    return () => window.removeEventListener('campusnet_auth_change', syncProfileGender)
  }, [])

  useEffect(() => {
    if (initialQuery || initialCategory) {
      setCurrentPage(1)
      setActiveFilters((prev) => ({
        ...prev,
        query: initialQuery || '',
        category: initialCategory || undefined,
      }))
    }
  }, [initialQuery, initialCategory])

  useEffect(() => {
    if (supabase) {
      void fetchListings(activeFilters)
        .then(setListings)
        .catch(() => {
          // Fall back cleanly to bundled Pune listings if DB table isn't seeded yet
          setListings([])
        })
    }
  }, [activeFilters.query, activeFilters.category, activeFilters.roomType, activeFilters.gender])

  const matchesFilters = (item: Listing, filters: ListingFilters, includeCategory: boolean) => {
    if (filters.query) {
      const q = filters.query.toLowerCase().trim()
      const matchedCollege = puneColleges.find(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.shortName.toLowerCase() === q ||
          q.includes(c.shortName.toLowerCase())
      )
      const withinCollegeRadius = (() => {
        if (!matchedCollege || item.latitude === null || item.longitude === null) return false
        const dLat = (item.latitude - matchedCollege.latitude) * 111.32
        const dLon = (item.longitude - matchedCollege.longitude) * 111.32 * Math.cos(matchedCollege.latitude * (Math.PI / 180))
        const km = Math.sqrt(dLat * dLat + dLon * dLon)
        return km <= (filters.maxDistance ?? 3.5)
      })()
      const matchesQuery =
        withinCollegeRadius ||
        item.title.toLowerCase().includes(q) ||
        item.locality.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.roomType.toLowerCase().includes(q) ||
        (item.collegeName && item.collegeName.toLowerCase().includes(q))
      if (!matchesQuery) return false
    }
    if (filters.collegeName) {
      const col = filters.collegeName.toLowerCase().trim()
      if (!item.collegeName || !item.collegeName.toLowerCase().includes(col)) {
        return false
      }
    }
    if (includeCategory && filters.category && filters.category !== 'all') {
      const cat = filters.category.toLowerCase().replace(/s$/, '')
      const itemCat = item.category.toLowerCase().replace(/s$/, '')
      if (!itemCat.includes(cat) && !cat.includes(itemCat)) return false
    }
    if (filters.maxRent && item.price > filters.maxRent) {
      return false
    }
    if (filters.roomType && item.roomType.toLowerCase() !== filters.roomType.toLowerCase()) {
      return false
    }
    if (filters.gender && filters.gender !== 'Any' && filters.gender !== 'any preference') {
      if (item.genderPreference.toLowerCase() !== filters.gender.toLowerCase()) {
        return false
      }
    }
    if (filters.recentlyVerified && !item.verified) {
      return false
    }
    if (filters.food && !item.food) {
      return false
    }
    if (filters.wifi && !item.wifi) {
      return false
    }
    if (filters.laundry && !item.laundry) {
      return false
    }
    if (filters.maxDistance !== undefined && item.distance !== null && item.distance > filters.maxDistance) {
      return false
    }
    if (filters.maxTotal !== undefined) {
      const total = [item.price, item.foodCost, item.electricityCost, item.wifiCost, item.laundryCost, item.maintenanceCost, item.travelCost].reduce<number>((sum: number, value: number | null) => sum + (value ?? 0), 0)
      if (total > filters.maxTotal) {
        return false
      }
    }
    return true
  }

  const categoryScoped = useMemo(
    () => baseListings.filter((item) => matchesFilters(item, activeFilters, false)),
    [baseListings, activeFilters]
  )

  const available = useMemo(
    () => baseListings.filter((item) => matchesFilters(item, activeFilters, true)),
    [baseListings, activeFilters]
  )

  const toggle = (listing: Listing) => {
    toggleCompareWithToast(listing.id)
  }

  const [currentPage, setCurrentPage] = useState<number>(() => Math.max(1, Number(initialSavedSearch?.currentPage || 1)))
  const PAGE_SIZE = 8
  const totalPages = Math.max(1, Math.ceil(available.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedListings = available.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  useEffect(() => {
    if (currentPage !== safePage) setCurrentPage(safePage)
  }, [currentPage, safePage])

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'campusnet_search_state',
        JSON.stringify({ currentPage: safePage, showMap, activeFilters })
      )
    } catch {}
  }, [safePage, showMap, activeFilters])

  const applyFilters = (filters: ListingFilters) => {
    setCurrentPage(1)
    const nextFilters = { ...filters, sort: 'updated' as const }
    setActiveFilters(nextFilters)
    if (supabase) {
      void fetchListings(nextFilters)
        .then(setListings)
        .catch(() => {
          setListings([])
        })
    }
  }

  const scrollToComparison = () => {
    go('compare')
  }

  const [naturalResetTick, setNaturalResetTick] = useState(0)

  const clearAllFilters = () => {
    setNaturalResetTick((n) => n + 1)
    applyFilters({ sort: 'updated' })
  }

  return (
    <section className="page-section">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MODULE 1 · ACCOMMODATION SEARCH & COMPARE</p>
          <h1>Verified Accommodations in Pune</h1>
          <p>Compare recurring rent, deposits, distance to campus, and availability side by side.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="comparison-count">{selected.length}/3 selected for compare</span>
          {selected.length > 0 && (
            <button
              className="solid-button"
              onClick={scrollToComparison}
              style={{ padding: '8px 14px', fontSize: 12 }}
            >
              View Comparison Table ({selected.length}) <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <NaturalSearchBox onApply={applyFilters} resetTick={naturalResetTick} />
      <SearchBar
        defaultValue={activeFilters.query || ''}
        onSearch={(value) => applyFilters({ ...activeFilters, query: value })}
      />

      <div className="view-toggle" role="group" aria-label="Search result view">
        <button className={!showMap ? 'selected' : ''} onClick={() => setShowMap(false)}>
          List & Filters ({available.length})
        </button>
        <button className={showMap ? 'selected' : ''} onClick={() => setShowMap(true)}>
          Map View
        </button>
      </div>

      <FilterSidebar
        onApply={(f) => applyFilters({ ...f, query: activeFilters.query })}
        onClearAll={clearAllFilters}
        initialFilters={activeFilters}
      />

      <div className={showMap ? 'search-layout-compare map-mode' : 'search-layout-compare'}>
        <div className="result-stack">
          {/* Quick Category Filter Bar */}
          <div className="search-quick-category-tabs">
            <button
              type="button"
              className={`quick-cat-pill ${!activeFilters.category || activeFilters.category === 'all' ? 'active' : ''}`}
              onClick={() => applyFilters({ ...activeFilters, category: undefined })}
            >
              All Accommodations ({categoryScoped.length})
            </button>
            <button
              type="button"
              className={`quick-cat-pill ${activeFilters.category === 'PG' ? 'active' : ''}`}
              onClick={() => applyFilters({ ...activeFilters, category: 'PG' })}
            >
              🏠 PGs ({categoryScoped.filter(l => l.category === 'PG').length})
            </button>
            <button
              type="button"
              className={`quick-cat-pill ${activeFilters.category === 'Hostel' ? 'active' : ''}`}
              onClick={() => applyFilters({ ...activeFilters, category: 'Hostel' })}
            >
              🏢 Hostels ({categoryScoped.filter(l => l.category === 'Hostel').length})
            </button>
            <button
              type="button"
              className={`quick-cat-pill ${activeFilters.category === 'Flat' ? 'active' : ''}`}
              onClick={() => applyFilters({ ...activeFilters, category: 'Flat' })}
            >
              🛋️ Flats & Shares ({categoryScoped.filter(l => l.category === 'Flat').length})
            </button>
          </div>

          {error && <div className="error-state">{error}</div>}

          {available.length === 0 ? (
            <div
              className="empty-state"
              style={{
                padding: '48px 24px',
                textAlign: 'center',
                background: 'var(--surface)',
                borderRadius: 12,
                border: '1px solid var(--border)'
              }}
            >
              <Building2 size={36} style={{ color: 'var(--muted)', margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: 18, marginBottom: 8 }}>No accommodations found</h3>
              <p style={{ color: 'var(--muted)', fontSize: 14, maxWidth: 420, margin: '0 auto 16px' }}>
                We couldn't find any verified places matching your current search. Try searching for "Kothrud", "COEP", "PG", "Flat", or clear your filters.
              </p>
              <button
                className="solid-button"
                onClick={clearAllFilters}
                style={{ padding: '8px 18px', fontSize: 13 }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            paginatedListings.map((listing) => {
              const isSavedNow = savedIds.includes(listing.id)
              return (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onOpen={() => go(`listing/${listing.id}`)}
                  onSave={() => {
                    void toggleSaved(listing.id, isSavedNow)
                    notifyToast(isSavedNow ? 'Removed from your saved shortlist.' : 'Saved to your shortlist.', isSavedNow ? 'info' : 'success')
                  }}
                  saved={isSavedNow}
                  onCompare={() => toggle(listing)}
                  compareSelected={selected.some((item) => item.id === listing.id)}
                />
              )
            })
          )}

          {totalPages > 1 && (() => {
            const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = []
            if (totalPages <= 7) {
              for (let i = 1; i <= totalPages; i++) pages.push(i)
            } else {
              pages.push(1)
              const start = Math.max(2, safePage - 1)
              const end = Math.min(totalPages - 1, safePage + 1)
              if (start > 2) pages.push('ellipsis-left')
              for (let i = start; i <= end; i++) pages.push(i)
              if (end < totalPages - 1) pages.push('ellipsis-right')
              pages.push(totalPages)
            }
            const goToPage = (pageNum: number) => {
              setCurrentPage(pageNum)
              const el = document.querySelector('.search-quick-category-tabs') || document.querySelector('.result-stack')
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            return (
              <nav className="search-pagination-bar" aria-label="Search results pagination">
                <button
                  type="button"
                  className="pagination-btn"
                  disabled={safePage === 1}
                  onClick={() => goToPage(Math.max(1, safePage - 1))}
                >
                  ← Prev
                </button>

                <div className="pagination-numbers">
                  {pages.map((item) =>
                    typeof item === 'string' ? (
                      <span key={item} className="pagination-ellipsis" aria-hidden="true">…</span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={`pagination-num ${safePage === item ? 'active' : ''}`}
                        aria-current={safePage === item ? 'page' : undefined}
                        onClick={() => goToPage(item)}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  className="pagination-btn"
                  disabled={safePage === totalPages}
                  onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
                >
                  Next →
                </button>
              </nav>
            )
          })()}
        </div>

        <div className="search-map">
          <MapView listings={available} onOpen={(listing) => go(`listing/${listing.id}`)} />
        </div>
      </div>

      {selected.length > 0 && (
        <section id="comparison-section" className="comparison-section" style={{ scrollMarginTop: 90 }}>
          <div className="section-top">
            <div>
              <p className="eyebrow">MODULE 1 · SIDE-BY-SIDE PROPERTY COMPARISON</p>
              <h2>Comparing {selected.length} Selected Homes in Pune</h2>
              <p style={{ color: 'var(--muted)', fontSize: 13, margin: '4px 0 0' }}>
                Full recurring breakdown, security deposits, distance to colleges, and amenities check.
              </p>
            </div>
            <button className="outline-button" onClick={() => clearComparedListings()}>
              Clear comparison
            </button>
          </div>
          <ComparisonTable
            listings={selected}
            onOpen={(listing) => go(`listing/${listing.id}`)}
            onRemove={(listing) => toggle(listing)}
          />
        </section>
      )}
    </section>
  )
}

function NaturalSearchBox({ onApply, resetTick }: { onApply: (filters: ListingFilters) => void; resetTick?: number }) {
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (resetTick) {
      setPrompt('');
      setMessage('');
    }
  }, [resetTick]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const filters = await parseNaturalSearch(prompt);
      onApply({ ...filters, sort: 'updated' });
      const parts = [
        filters.gender ? (filters.gender === 'Women' ? 'Girls' : filters.gender === 'Men' ? 'Boys' : filters.gender) : '',
        filters.category || '',
        filters.query || filters.collegeName || '',
        filters.maxTotal ? `Total ≤ ₹${filters.maxTotal.toLocaleString('en-IN')}` : '',
        filters.maxRent ? `Rent ≤ ₹${filters.maxRent.toLocaleString('en-IN')}` : '',
        filters.maxDistance ? `≤ ${filters.maxDistance} km` : '',
        filters.food ? 'Food' : '',
        filters.wifi ? 'Wi-Fi' : '',
        filters.laundry ? 'Laundry' : '',
      ].filter(Boolean);
      setMessage(parts.length ? `Filters applied: ${parts.join(' · ')}` : 'Showing all matching homes.');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Could not parse search. Normal filters below still work.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="natural-search" onSubmit={submit}>
      <div>
        <label htmlFor="natural-search-input">Describe your ideal place</label>
        <textarea
          id="natural-search-input"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Try: girls hostel below 9000 total monthly cost within 2 km of COEP with food, Wi-Fi, and laundry."
        />
        <small>Instant smart filter matching. Your text is converted into search filters only.</small>
      </div>
      <button className="solid-button" disabled={busy}>
        {busy ? 'Reading...' : 'Find matches'} <ArrowRight size={16} />
      </button>
      {message && <p className="natural-search-message">{message}</p>}
    </form>
  );
}


export function ComparePage({ go }: { go: (page: string) => void }) {
  const [comparedListings, setComparedListings] = useState<Listing[]>([])

  const refresh = () => {
    setComparedListings(getComparedListings())
  }

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    refresh()
    window.addEventListener('campusnet_compare_change', refresh)
    return () => window.removeEventListener('campusnet_compare_change', refresh)
  }, [])

  const handleRemove = (listing: Listing) => {
    toggleComparedListing(listing.id)
  }

  const handleClear = () => {
    clearComparedListings()
  }

  return (
    <section className="page-section compare-page-view">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MODULE 1 · SIDE-BY-SIDE PROPERTY COMPARISON</p>
          <h1>Compare Accommodations in Pune</h1>
          <p>
            {comparedListings.length > 0
              ? `Comparing ${comparedListings.length} of 3 properties side-by-side with full recurring costs and amenities.`
              : 'Select 2 or 3 properties to compare rent, amenities, deposits, and distances side-by-side.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="outline-button" onClick={() => go('search')}>
            <Search size={14} /> Find more homes
          </button>
          {comparedListings.length > 0 && (
            <button className="text-action" onClick={handleClear} style={{ color: '#ad6656' }}>
              Clear comparison
            </button>
          )}
        </div>
      </div>

      {comparedListings.length >= 2 ? (
        <div className="compare-table-container">
          <ComparisonTable
            listings={comparedListings}
            onOpen={(item) => go(`listing/${item.id}`)}
            onRemove={handleRemove}
            onAddMore={comparedListings.length < 3 ? () => go('search') : undefined}
          />
        </div>
      ) : comparedListings.length === 1 ? (
        <div className="compare-single-notice">
          <div className="compare-single-banner">
            <Scale size={28} color="var(--coral)" />
            <div>
              <h3>1 property selected: <strong>{comparedListings[0].title}</strong></h3>
              <p>Select at least 1 more property (up to 3 total) to view the side-by-side comparison table.</p>
            </div>
            <button className="solid-button" onClick={() => go('search')}>
              Add Another Home to Compare <ArrowRight size={14} />
            </button>
          </div>

          <h3 style={{ margin: '36px 0 16px', fontSize: 18 }}>Quick suggestions to compare with:</h3>
          <div className="listing-grid">
            {sampleListings
              .filter(item => item.id !== comparedListings[0].id)
              .slice(0, 3)
              .map(listing => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onOpen={() => go(`listing/${listing.id}`)}
                />
              ))}
          </div>
        </div>
      ) : (
        <div className="compare-empty-state">
          <div className="compare-empty-icon-box">
            <Scale size={42} color="var(--coral)" />
          </div>
          <h2>No properties selected for comparison yet</h2>
          <p>
            Compare up to 3 Pune hostels, PGs, or flats side-by-side. Click the <strong>"Compare"</strong> button on any home card while exploring.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 22 }}>
            <button className="solid-button" onClick={() => go('search')}>
              Explore Verified Homes <ArrowRight size={15} />
            </button>
          </div>

          <h3 style={{ margin: '48px 0 16px', textAlign: 'left', fontSize: 18 }}>Popular Pune accommodations:</h3>
          <div className="listing-grid">
            {sampleListings.slice(0, 3).map(listing => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onOpen={() => go(`listing/${listing.id}`)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
