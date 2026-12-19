/**
 * @file Data-access and persistence helpers for CampusNest.
 * Wraps Supabase queries, image uploads, saved/compared listing state,
 * enquiries, reviews, and reports with localStorage fallbacks for offline demo mode.
 */
import { supabase } from './supabase'
import type { LegalVerificationInfo, Listing } from './components'
import { puneListings } from './data-pune'

export type ListingFilters = { query?: string; category?: string; collegeName?: string; maxRent?: number; maxTotal?: number; maxDistance?: number; roomType?: string; gender?: string; food?: boolean; laundry?: boolean; wifi?: boolean; minAvailable?: number; recentlyVerified?: boolean; sort?: 'cost' | 'distance' | 'rating' | 'updated' }
export type NaturalSearchFilters = Pick<ListingFilters, 'category' | 'collegeName' | 'maxTotal' | 'maxDistance' | 'gender' | 'food' | 'laundry' | 'wifi'>
export type ListingInput = { title: string; category: 'flat' | 'hostel' | 'pg' | 'mess' | 'laundry'; description: string; address: string; locality: string; city: string; college_name: string; monthly_rent: number; security_deposit: number; electricity_cost?: number | null; food_cost?: number | null; wifi_cost?: number | null; laundry_cost?: number | null; maintenance_cost?: number | null; travel_cost_estimate?: number | null; room_type: string; gender_preference: string; total_capacity: number; available_capacity: number; food_available: boolean; laundry_available: boolean; wifi_available: boolean; legal_info?: LegalVerificationInfo }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Returns true when an ID matches a Postgres UUID (used before Supabase FK queries). */
export function isUuid(value: string): boolean {
  return UUID_RE.test(value)
}

/** Reads locally created provider draft listings stored in localStorage. */
export function getProviderDraftListings(): Listing[] {
  try {
    const raw = localStorage.getItem('campusnet_provider_drafts') || '[]'
    const drafts = JSON.parse(raw) as Array<{
      id: string
      title: string
      category: string
      address?: string
      locality: string
      city?: string
      college_name?: string
      monthly_rent: number
      security_deposit?: number
      total_capacity: number
      available_capacity: number
      room_type: string
      gender_preference: string
      food_available: boolean
      laundry_available: boolean
      wifi_available: boolean
      images?: string[]
      legal_info?: LegalVerificationInfo
      verification_status?: string
      status?: string
      lastVerifiedAt?: string
      created_at?: string
    }>
    return drafts.map((d) => {
      const imgs = (d.images || []).filter(Boolean)
      const cat = d.category ? d.category.charAt(0).toUpperCase() + d.category.slice(1) : 'PG'
      const isApproved = d.status === 'approved' || d.verification_status === 'admin_verified'
      const legalInfo = d.legal_info
        ? {
            ...d.legal_info,
            verificationTier: (isApproved ? 'admin_verified' : 'documents_submitted') as LegalVerificationInfo['verificationTier'],
          }
        : undefined
      return {
        id: d.id,
        title: d.title,
        category: cat === 'Pg' ? 'PG' : cat,
        locality: d.locality || 'Pune',
        city: d.city || 'Pune',
        address: d.address || `${d.locality || 'Pune'}, Pune`,
        collegeName: d.college_name,
        latitude: 18.5204,
        longitude: 73.8567,
        price: Number(d.monthly_rent || 0),
        foodCost: null,
        electricityCost: null,
        wifiCost: null,
        laundryCost: null,
        maintenanceCost: null,
        travelCost: null,
        securityDeposit: d.security_deposit ? Number(d.security_deposit) : null,
        distance: null,
        rating: null,
        lastVerifiedAt: d.lastVerifiedAt || d.created_at || new Date().toISOString(),
        available: Number(d.available_capacity || 1),
        total: Number(d.total_capacity || 1),
        roomType: d.room_type || 'Private room',
        genderPreference: d.gender_preference || 'Any',
        image: imgs[0] || '',
        images: imgs,
        hasRealPhotos: imgs.length > 0,
        phoneNumber: legalInfo?.contactPhone,
        verified: isApproved,
        verificationStatus: isApproved ? 'admin_verified' : d.verification_status || (legalInfo ? 'documents_submitted' : 'unverified'),
        legalInfo,
        food: Boolean(d.food_available),
        laundry: Boolean(d.laundry_available),
        wifi: Boolean(d.wifi_available),
      }
    })
  } catch {
    return []
  }
}

/** Approves and verifies a locally stored provider draft listing so it appears as verified in search. */
export function approveLocalProviderListing(listingId: string): boolean {
  try {
    const raw = localStorage.getItem('campusnet_provider_drafts') || '[]'
    const drafts = JSON.parse(raw) as Array<Record<string, unknown>>
    let updated = false
    const next = drafts.map((d) => {
      if (d?.id === listingId) {
        updated = true
        return {
          ...d,
          status: 'approved',
          verification_status: 'admin_verified',
          lastVerifiedAt: new Date().toISOString(),
        }
      }
      return d
    })
    if (updated) {
      localStorage.setItem('campusnet_provider_drafts', JSON.stringify(next))
      window.dispatchEvent(new Event('campusnet_listing_change'))
    }
    return updated
  } catch {
    return false
  }
}

/** Finds a local provider draft or static curated Pune listing by ID. */
export function findLocalListingById(id: string): Listing | undefined {
  return getProviderDraftListings().find((item) => item.id === id) ?? (puneListings as Listing[]).find((item) => item.id === id)
}

/** Returns the signed-in user's preferred gender filter ('Women' | 'Men' | ''), or '' for all stays. */
export function getProfileGender(): '' | 'Women' | 'Men' {
  try {
    const raw = localStorage.getItem('campusnet_session')
    if (!raw) return ''
    const parsed = JSON.parse(raw)
    const g = parsed?.user?.gender
    return g === 'Women' || g === 'Men' ? g : ''
  } catch {
    return ''
  }
}

/** Normalizes and validates a 10-digit Indian mobile number, returning `+91 XXXXX XXXXX` or `null`. */
export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, '')
  let tenDigits = digits
  if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1)
  }
  if (!/^[6-9]\d{9}$/.test(tenDigits)) return null
  if (/^(\d)\1{9}$/.test(tenDigits) || tenDigits === '9876543210' || tenDigits === '1234567890') {
    return null
  }
  return `+91 ${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}`
}

/** Initiates a real SMS OTP via Supabase Phone Auth (`phone_change`) for the signed-in user. */
export async function requestPhoneOtpChallenge(
  rawPhone: string
): Promise<{ normalizedPhone: string }> {
  const normalizedPhone = normalizeIndianPhone(rawPhone)
  if (!normalizedPhone) {
    throw new Error('Enter a valid 10-digit Indian mobile number starting with 6–9 (e.g. +91 98200 12345).')
  }

  if (!supabase) {
    throw new Error('SMS OTP requires Supabase Phone Auth. Connect Supabase and an SMS provider (Twilio / MSG91 / Vonage) first.')
  }

  const { data } = await supabase.auth.getUser()
  if (!data?.user) {
    throw new Error('Please sign in with your account first, then request an SMS OTP from Profile Settings.')
  }

  const e164 = normalizedPhone.replace(/\s+/g, '')
  const { error } = await supabase.auth.updateUser({ phone: e164 })
  if (error) {
    throw new Error(
      `SMS OTP could not be sent to ${normalizedPhone} (${error.message}). Enable Phone Auth & an SMS provider (Twilio, MSG91, or Vonage) in Supabase → Authentication → Providers → Phone.`
    )
  }

  return { normalizedPhone }
}

/** Verifies the 6-digit SMS OTP sent to the user's mobile number via Supabase Auth. */
export async function verifyPhoneOtpChallenge(
  normalizedPhone: string,
  otpInput: string
): Promise<boolean> {
  const token = otpInput.replace(/[^\d]/g, '').trim()
  if (token.length !== 6) {
    throw new Error('Please enter the 6-digit SMS OTP received on your phone.')
  }

  const client = requireSupabase()
  const e164 = normalizedPhone.replace(/\s+/g, '')
  const { error } = await client.auth.verifyOtp({
    phone: e164,
    token,
    type: 'phone_change',
  })
  if (error) {
    throw new Error(error.message || 'Invalid or expired SMS OTP. Please check your messages and try again.')
  }
  return true
}

/** Ensures Supabase is configured before running authenticated cloud operations. */
export function requireSupabase() { if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'); return supabase }
const LEGAL_TAG = '[CAMPUSNEST_LEGAL]'

function extractEmbeddedLegal(row: any): { cleanDescription: string; legalInfo?: LegalVerificationInfo } {
  const rawDesc = String(row.description || '')
  let parsedLegal: LegalVerificationInfo | undefined = row.legal_info && typeof row.legal_info === 'object' ? row.legal_info : undefined
  let cleanDescription = rawDesc
  const tagIdx = rawDesc.indexOf(LEGAL_TAG)
  if (tagIdx >= 0) {
    cleanDescription = rawDesc.slice(0, tagIdx).trim()
    if (!parsedLegal) {
      try {
        parsedLegal = JSON.parse(rawDesc.slice(tagIdx + LEGAL_TAG.length).trim()) as LegalVerificationInfo
      } catch {}
    }
  }
  if (parsedLegal) {
    parsedLegal = {
      ...parsedLegal,
      verificationTier:
        row.verification_status === 'admin_verified'
          ? 'admin_verified'
          : row.verification_status === 'address_verified'
          ? 'documents_submitted'
          : 'pending_review',
    }
  }
  return { cleanDescription, legalInfo: parsedLegal }
}

function mapListing(row: any): Listing {
  const images = (row.listing_images || []).map((item: any) => item.image_url).filter(Boolean);
  const image = row.listing_images?.find((item: any) => item.is_primary)?.image_url ?? images[0] ?? '';
  const summary = Array.isArray(row.listing_review_summary) ? row.listing_review_summary[0] : row.listing_review_summary;
  const { cleanDescription, legalInfo } = extractEmbeddedLegal(row);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    locality: row.locality ?? '',
    city: row.city ?? '',
    address: row.address ?? undefined,
    description: cleanDescription,
    latitude: Number(row.latitude ?? 18.5204),
    longitude: Number(row.longitude ?? 73.8567),
    price: Number(row.monthly_rent ?? 0),
    foodCost: row.food_cost === null || row.food_cost === undefined ? null : Number(row.food_cost),
    electricityCost: row.electricity_cost === null || row.electricity_cost === undefined ? null : Number(row.electricity_cost),
    wifiCost: row.wifi_cost === null || row.wifi_cost === undefined ? null : Number(row.wifi_cost),
    laundryCost: row.laundry_cost === null || row.laundry_cost === undefined ? null : Number(row.laundry_cost),
    maintenanceCost: row.maintenance_cost === null || row.maintenance_cost === undefined ? null : Number(row.maintenance_cost),
    travelCost: row.travel_cost_estimate === null || row.travel_cost_estimate === undefined ? null : Number(row.travel_cost_estimate),
    securityDeposit: row.security_deposit === null || row.security_deposit === undefined ? null : Number(row.security_deposit),
    distance: row.distance_km === null || row.distance_km === undefined ? null : Number(row.distance_km),
    rating:
      summary?.average_rating === null ||
      summary?.average_rating === undefined ||
      Number(summary.average_rating) <= 0 ||
      (summary.approved_review_count !== undefined && Number(summary.approved_review_count) === 0)
        ? null
        : Number(summary.average_rating),
    lastVerifiedAt: row.last_verified_at ?? null,
    available: row.available_capacity ?? 0,
    total: row.total_capacity ?? 0,
    roomType: row.room_type ?? 'Not specified',
    genderPreference: row.gender_preference ?? 'Not provided',
    image,
    images,
    hasRealPhotos: images.length > 0,
    mapsUrl: row.latitude && row.longitude ? `https://www.google.com/maps?q=${row.latitude},${row.longitude}+(${encodeURIComponent(row.title)})` : undefined,
    phoneNumber: legalInfo?.contactPhone,
    verified: row.verification_status === 'admin_verified' || row.status === 'approved',
    verificationStatus: row.verification_status,
    legalInfo,
    food: row.food_available,
    laundry: row.laundry_available,
    wifi: row.wifi_available
  }
}

export async function fetchListings(filters: ListingFilters = {}) { const client = requireSupabase(); let query = client.from('listings').select('*, listing_images(image_url,is_primary), listing_review_summary(average_rating)').eq('status', 'approved').eq('is_active', true); if (filters.query) { const value = filters.query.replace(/[,()]/g, ' '); query = query.or(`title.ilike.%${value}%,locality.ilike.%${value}%,city.ilike.%${value}%,college_name.ilike.%${value}%,category.ilike.%${value}%`) } if (filters.category && filters.category !== 'all') query = query.eq('category', filters.category); if (filters.collegeName) query = query.ilike('college_name', `%${filters.collegeName}%`); if (filters.maxRent !== undefined) query = query.lte('monthly_rent', filters.maxRent); if (filters.maxDistance !== undefined) query = query.lte('distance_km', filters.maxDistance); if (filters.roomType) query = query.eq('room_type', filters.roomType); if (filters.gender) query = query.eq('gender_preference', filters.gender); if (filters.food) query = query.eq('food_available', true); if (filters.laundry) query = query.eq('laundry_available', true); if (filters.wifi) query = query.eq('wifi_available', true); if (filters.minAvailable !== undefined) query = query.gte('available_capacity', filters.minAvailable); if (filters.recentlyVerified) query = query.gte('last_verified_at', new Date(Date.now() - 30 * 86400000).toISOString()); if (filters.sort === 'cost') query = query.order('monthly_rent', { ascending: true }); else if (filters.sort === 'distance') query = query.order('distance_km', { ascending: true, nullsFirst: false }); else if (filters.sort === 'updated') query = query.order('updated_at', { ascending: false }); const { data, error } = await query; if (error) throw error; let result = (data ?? []).map(mapListing); const maxTotal = filters.maxTotal; if (maxTotal !== undefined) result = result.filter((listing) => [listing.price, listing.foodCost, listing.electricityCost, listing.wifiCost, listing.laundryCost, listing.maintenanceCost, listing.travelCost].reduce((sum: number, value: number | null) => sum + (value ?? 0), 0) <= maxTotal); if (filters.sort === 'rating') result.sort((left, right) => (right.rating ?? -1) - (left.rating ?? -1)); return result }

export function validateNaturalSearchFilters(value: unknown): NaturalSearchFilters {
	if (!value || typeof value !== 'object') throw new Error('The search assistant returned an invalid filter set.')
	const input = value as Record<string, unknown>
	const result: NaturalSearchFilters = {}
	if (input.category !== undefined) {
		const normalizedCat = String(input.category).toLowerCase()
		if (!['flat', 'hostel', 'pg', 'mess', 'laundry'].includes(normalizedCat)) throw new Error('The search assistant returned an unsupported category.')
		result.category = normalizedCat === 'pg' ? 'PG' : normalizedCat.charAt(0).toUpperCase() + normalizedCat.slice(1)
	}
	if (input.college_name !== undefined) { if (typeof input.college_name !== 'string' || input.college_name.length > 120) throw new Error('The college name filter is invalid.'); result.collegeName = input.college_name }
	for (const [key, target] of [['max_total_monthly_cost', 'maxTotal'], ['max_distance_km', 'maxDistance']] as const) { if (input[key] !== undefined) { const number = Number(input[key]); if (!Number.isFinite(number) || number < 0 || number > 1000000) throw new Error('The search assistant returned an invalid numeric filter.'); result[target] = number } }
	if (input.gender_preference !== undefined) { if (typeof input.gender_preference !== 'string' || input.gender_preference.length > 60) throw new Error('The gender preference filter is invalid.'); result.gender = input.gender_preference }
	for (const key of ['food_available', 'laundry_available', 'wifi_available'] as const) if (input[key] !== undefined) { if (typeof input[key] !== 'boolean') throw new Error('The search assistant returned an invalid amenity filter.'); result[key === 'food_available' ? 'food' : key === 'laundry_available' ? 'laundry' : 'wifi'] = input[key] }
	return result
}
/** Parses natural-language student housing queries locally into structured filters. */
export function parseNaturalSearchLocally(prompt: string): ListingFilters {
  const clean = prompt.trim()
  if (!clean || clean.length > 500) {
    throw new Error('Please enter a search under 500 characters.')
  }
  const lower = clean.toLowerCase()
  const filters: ListingFilters = {}

  if (/\bhostels?\b/i.test(lower)) filters.category = 'Hostel'
  else if (/\bpgs?\b/i.test(lower)) filters.category = 'PG'
  else if (/\b(?:flats?|bhk|apartments?|1bhk|2bhk|3bhk)\b/i.test(lower)) filters.category = 'Flat'

  if (/\b(?:girls?|gris|grls|women|woman|ladies|female)\b/i.test(lower)) filters.gender = 'Women'
  else if (/\b(?:boys?|men|man|gents|male)\b/i.test(lower)) filters.gender = 'Men'

  // Extract budget/cost while ignoring distance numbers like "within 2 km" and supporting "10k" shorthand
  const sanitizedForCost = lower.replace(/\d+(?:\.\d+)?\s*(?:km|kms|kilometer|kilometers|m|meter|meters)\b/gi, ' ')
  const costMatches = [
    ...sanitizedForCost.matchAll(/(?:below|under|max|maximum|less than|upto|up to|budget|within)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/gi),
    ...sanitizedForCost.matchAll(/(?:rs\.?|inr|₹)\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/gi),
  ]
  for (const match of costMatches) {
    const rawNum = Number(match[1].replace(/,/g, ''))
    const amount = match[2] ? rawNum * 1000 : rawNum
    if (Number.isFinite(amount) && amount >= 500) {
      if (/\btotal\b/i.test(lower)) filters.maxTotal = Math.round(amount)
      else filters.maxRent = Math.round(amount)
      break
    }
  }

  const distMatch = lower.match(/(?:within|under|below|less than|max|near)\s*(\d+(?:\.\d+)?)\s*km/i)
    || lower.match(/(\d+(?:\.\d+)?)\s*km\b/i)
  if (distMatch) {
    const km = Number(distMatch[1])
    if (Number.isFinite(km) && km > 0) filters.maxDistance = km
  }

  if (/\b(?:food|mess|meals?|tiffin)\b/i.test(lower)) filters.food = true
  if (/\b(?:wifi|wi-fi|internet|broadband)\b/i.test(lower)) filters.wifi = true
  if (/\b(?:laundry|washing)\b/i.test(lower)) filters.laundry = true

  const placeAliases: Array<[RegExp, string]> = [
    [/\bmit\s*[- ]?wpu\b/i, 'MIT World Peace University'],
    [/\bmit\s*(?:aoe|alandi)\b/i, 'MIT Academy of Engineering'],
    [/\bcoep\b/i, 'COEP'],
    [/\bpict\b/i, 'PICT'],
    [/\bvit\b/i, 'VIT'],
    [/\bsppu\b/i, 'Savitribai Phule Pune University'],
    [/\bsymbiosis\b|\bsls\b|\bsit\b/i, 'Symbiosis'],
    [/\bfergusson\b|\bfc road\b/i, 'Fergusson'],
    [/\bdy\s*patil\b|\badypu\b/i, 'DY Patil'],
    [/\bait\b/i, 'Army Institute'],
    [/\bkothrud\b/i, 'Kothrud'],
    [/\balandi\b/i, 'Alandi'],
    [/\bviman\s*nagar\b/i, 'Viman Nagar'],
    [/\bwakad\b/i, 'Wakad'],
    [/\bhinjewadi\b|\bhinjawadi\b/i, 'Hinjewadi'],
    [/\bhadapsar\b/i, 'Hadapsar'],
    [/\bbaner\b/i, 'Baner'],
    [/\bshivajinagar\b/i, 'Shivajinagar'],
    [/\bdeccan\b/i, 'Deccan'],
    [/\bkarve\s*nagar\b/i, 'Karve Nagar'],
    [/\bdhankawadi\b/i, 'Dhankawadi'],
    [/\bbibwewadi\b/i, 'Bibwewadi'],
    [/\bdighi\b/i, 'Dighi'],
  ]
  for (const [pattern, resolved] of placeAliases) {
    if (pattern.test(lower)) {
      filters.query = resolved
      break
    }
  }

  return filters
}

export async function parseNaturalSearch(prompt: string): Promise<ListingFilters> {
  const clean = prompt.trim()
  if (!clean || clean.length > 500) {
    throw new Error('Please enter a search under 500 characters.')
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('parse-search', { body: { prompt: clean } })
      if (!error && data?.filters) {
        return validateNaturalSearchFilters(data.filters)
      }
    } catch {
      // Fall back seamlessly to local deterministic NLP parser
    }
  }

  return parseNaturalSearchLocally(clean)
}
export async function getListing(id: string) { const client = requireSupabase(); const { data, error } = await client.from('listings').select('*, listing_images(image_url,is_primary), listing_review_summary(average_rating,approved_review_count)').eq('id', id).single(); if (error) throw error; return mapListing(data) }
export async function createListing(input: ListingInput, files: File[]) {
  const client = requireSupabase()
  const { data: user } = await client.auth.getUser()
  if (!user.user) throw new Error('Sign in as a provider first.')
  if (!files.length) throw new Error('Add at least one photograph before submitting.')

  const { legal_info, ...coreInput } = input
  const verificationStatus = legal_info?.declarationAccepted ? 'address_verified' : 'unverified'
  const generatedId = crypto.randomUUID()
  const descWithLegal = legal_info
    ? `${coreInput.description}\n\n${LEGAL_TAG}${JSON.stringify(legal_info)}`
    : coreInput.description

  const basePayload = {
    id: generatedId,
    ...coreInput,
    owner_id: user.user.id,
    status: 'pending',
    verification_status: verificationStatus,
  }

  const insertPayload: Record<string, unknown> = legal_info
    ? { ...basePayload, legal_info }
    : basePayload

  let { error: insertError } = await client.from('listings').insert(insertPayload as never)

  // Graceful fallback if remote Supabase schema hasn't added `legal_info` column yet
  if (insertError && /legal_info|column/i.test(String(insertError.message || ''))) {
    const fallback = await client.from('listings').insert({
      ...basePayload,
      description: descWithLegal,
    } as never)
    insertError = fallback.error
  }

  if (insertError) throw insertError

  try {
    await uploadListingImages(generatedId, files)
  } catch (imgErr) {
    // Do not lose the listing if RLS blocks reading the pending row during listing_images subquery
    console.warn('Listing created; deferred image attach notice:', imgErr)
  }

  return { ...basePayload, legal_info }
}

export async function approveSupabaseListing(listingId: string) {
  const client = requireSupabase()
  const { error } = await client
    .from('listings')
    .update({ status: 'approved', verification_status: 'admin_verified', last_verified_at: new Date().toISOString() })
    .eq('id', listingId)
  if (error) throw error
}
export async function updateListing(id: string, input: Partial<ListingInput>) { const client = requireSupabase(); const { data, error } = await client.from('listings').update(input).eq('id', id).select().single(); if (error) throw error; return data }
export async function deactivateListing(id: string) { const client = requireSupabase(); const { error } = await client.from('listings').update({ is_active: false }).eq('id', id); if (error) throw error }
export async function confirmVacancy(id: string, available: number) { const client = requireSupabase(); const { error } = await client.rpc('confirm_vacancy', { target_listing: id, new_capacity: available }); if (error) throw error }
export async function fetchProviderListings() { const client = requireSupabase(); const { data: user } = await client.auth.getUser(); if (!user.user) throw new Error('Sign in as a provider first.'); const { data, error } = await client.from('listings').select('*, listing_images(image_url,is_primary), listing_review_summary(average_rating)').eq('owner_id', user.user.id).order('updated_at', { ascending: false }); if (error) throw error; return (data ?? []).map(mapListing) }
export async function suspendListing(id: string) { const client = requireSupabase(); const { error } = await client.from('listings').update({ status: 'suspended' }).eq('id', id); if (error) throw error }
export async function uploadListingImages(listingId: string, files: File[]) { const client = requireSupabase(); const { data: user } = await client.auth.getUser(); if (!user.user) throw new Error('Sign in required.'); for (const file of files) { if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Images must be JPG, PNG, or WebP.'); if (file.size > 5 * 1024 * 1024) throw new Error('Each image must be 5 MB or smaller.'); const path = `${user.user.id}/${listingId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`; const { error: uploadError } = await client.storage.from('listing-images').upload(path, file, { upsert: false, contentType: file.type }); if (uploadError) throw uploadError; const { data: url } = client.storage.from('listing-images').getPublicUrl(path); const { error: rowError } = await client.from('listing_images').insert({ listing_id: listingId, image_url: url.publicUrl, storage_path: path }); if (rowError) throw rowError } }
export async function removeListingImage(imageId: string, path: string) { const client = requireSupabase(); const { error: storageError } = await client.storage.from('listing-images').remove([path]); if (storageError) throw storageError; const { error } = await client.from('listing_images').delete().eq('id', imageId); if (error) throw error }
/** Emits an in-app non-blocking toast notification. */
export function notifyToast(message: string, tone: 'info' | 'success' | 'warning' = 'info') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('campusnet_toast', { detail: { message, tone } }))
}

export function getSavedListingIds(): string[] {
  try {
    const raw = localStorage.getItem('campusnet_saved_listings') || '[]'
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function isListingSaved(listingId: string): boolean {
  return getSavedListingIds().includes(listingId)
}

export function toggleCompareWithToast(listingId: string): { ids: string[]; added: boolean; limitReached?: boolean } {
  const res = toggleComparedListing(listingId)
  if (res.limitReached) {
    notifyToast('You can compare up to 3 properties side-by-side. Remove one to add another.', 'warning')
  }
  return res
}

export async function toggleSaved(listingId: string, saved: boolean): Promise<string[]> {
  let savedIds: string[] = []
  try {
    const raw = localStorage.getItem('campusnet_saved_listings') || '[]'
    savedIds = JSON.parse(raw)
  } catch {}

  if (saved) {
    savedIds = savedIds.filter(id => id !== listingId)
  } else {
    if (!savedIds.includes(listingId)) {
      savedIds.push(listingId)
    }
  }
  localStorage.setItem('campusnet_saved_listings', JSON.stringify(savedIds))
  window.dispatchEvent(new Event('campusnet_saved_change'))

  if (supabase && isUuid(listingId)) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (user?.user) {
        if (saved) {
          await supabase.from('saved_listings').delete().match({ student_id: user.user.id, listing_id: listingId })
        } else {
          await supabase.from('saved_listings').insert({ student_id: user.user.id, listing_id: listingId })
        }
      }
    } catch {}
  }
  return savedIds
}
export async function fetchSaved(): Promise<Listing[]> {
  const results = new Map<string, Listing>()

  if (supabase) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (user?.user) {
        const { data, error } = await supabase.from('saved_listings').select('listing_id, listings(*, listing_images(image_url,is_primary))').eq('student_id', user.user.id)
        if (!error && data) {
          for (const row of data as any[]) {
            if (row?.listings) {
              const mapped = mapListing(row.listings)
              results.set(mapped.id, mapped)
            }
          }
        }
      }
    } catch {}
  }

  try {
    const raw = localStorage.getItem('campusnet_saved_listings') || '[]'
    const savedIds: string[] = JSON.parse(raw)
    const pool = [...getProviderDraftListings(), ...(puneListings as Listing[])]
    for (const id of savedIds) {
      if (!results.has(id)) {
        const match = pool.find((item) => item.id === id)
        if (match) results.set(id, match)
      }
    }
  } catch {}

  return Array.from(results.values())
}

export function getComparedListingIds(): string[] {
  try {
    const raw = localStorage.getItem('campusnet_compared_listings') || '[]'
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function toggleComparedListing(listingId: string): { ids: string[]; added: boolean; limitReached?: boolean } {
  let ids = getComparedListingIds()
  const exists = ids.includes(listingId)
  let added = false
  let limitReached = false

  if (exists) {
    ids = ids.filter(id => id !== listingId)
  } else {
    if (ids.length >= 3) {
      limitReached = true
      return { ids, added: false, limitReached: true }
    } else {
      ids.push(listingId)
      added = true
    }
  }

  try {
    localStorage.setItem('campusnet_compared_listings', JSON.stringify(ids))
    window.dispatchEvent(new Event('campusnet_compare_change'))
  } catch {}

  return { ids, added, limitReached }
}

export function clearComparedListings(): string[] {
  try {
    localStorage.removeItem('campusnet_compared_listings')
    window.dispatchEvent(new Event('campusnet_compare_change'))
  } catch {}
  return []
}

export function isListingCompared(listingId: string): boolean {
  return getComparedListingIds().includes(listingId)
}

export function getComparedListings(customPool?: Listing[]): Listing[] {
  const ids = getComparedListingIds()
  const pool: Listing[] =
    customPool && customPool.length > 0
      ? customPool
      : [...getProviderDraftListings(), ...(puneListings as Listing[])]
  return ids.map(id => pool.find(item => item.id === id)).filter((item): item is Listing => Boolean(item))
}
export async function sendEnquiry(listingId: string, message: string, contactPreference: string) {
  const listing = findLocalListingById(listingId)
  const title = listing?.title || 'Listing ' + listingId
  const locality = listing?.locality || 'Pune'
  const city = listing?.city || 'Pune'

  try {
    const raw = localStorage.getItem('campusnet_enquiries') || '[]'
    const list = JSON.parse(raw)
    list.unshift({
      id: 'enq_' + Date.now(),
      listing_id: listingId,
      message,
      contactPreference,
      status: 'new',
      created_at: new Date().toISOString(),
      listings: { title, locality, city }
    })
    localStorage.setItem('campusnet_enquiries', JSON.stringify(list))
    window.dispatchEvent(new Event('campusnet_enquiry_change'))
  } catch {}

  if (supabase && isUuid(listingId)) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (user?.user) {
        await supabase.from('enquiries').insert({ listing_id: listingId, student_id: user.user.id, message, contact_preference: contactPreference })
      }
    } catch {}
  }
}
export async function submitReview(listingId: string, rating: number, comment: string) {
  const listing = findLocalListingById(listingId)
  const cleanComment = comment.trim()
  if (!cleanComment) throw new Error('Please write a short review before submitting.')

  try {
    const raw = localStorage.getItem('campusnet_reviews') || '[]'
    const list = JSON.parse(raw)
    list.unshift({
      id: 'rev_' + Date.now(),
      listing_id: listingId,
      listing_title: listing?.title || 'Listing ' + listingId,
      rating,
      comment: cleanComment,
      created_at: new Date().toISOString()
    })
    localStorage.setItem('campusnet_reviews', JSON.stringify(list))
    window.dispatchEvent(new Event('campusnet_review_change'))
  } catch {}

  if (supabase && isUuid(listingId)) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (user?.user) {
        await supabase.from('reviews').insert({ listing_id: listingId, student_id: user.user.id, rating, comment: cleanComment })
      }
    } catch {}
  }
}

export interface ListingReview {
  id: string
  listing_id: string
  rating: number
  comment: string
  created_at: string
  author?: string
}

export async function fetchListingReviews(listingId: string): Promise<ListingReview[]> {
  const items: ListingReview[] = []
  try {
    const raw = localStorage.getItem('campusnet_reviews') || '[]'
    const localList = JSON.parse(raw)
    if (Array.isArray(localList)) {
      for (const r of localList) {
        if (r?.listing_id === listingId) {
          items.push({
            id: String(r.id),
            listing_id: String(r.listing_id),
            rating: Number(r.rating || 5),
            comment: String(r.comment || ''),
            created_at: String(r.created_at || new Date().toISOString()),
            author: 'Student Review',
          })
        }
      }
    }
  } catch {}

  if (supabase && isUuid(listingId)) {
    try {
      const { data } = await supabase
        .from('reviews')
        .select('id, listing_id, rating, comment, created_at')
        .eq('listing_id', listingId)
        .order('created_at', { ascending: false })
      if (Array.isArray(data)) {
        for (const r of data as any[]) {
          if (!items.some((x) => x.comment === r.comment)) {
            items.push({
              id: String(r.id),
              listing_id: String(r.listing_id),
              rating: Number(r.rating || 5),
              comment: String(r.comment || ''),
              created_at: String(r.created_at || new Date().toISOString()),
              author: 'Verified Student',
            })
          }
        }
      }
    } catch {}
  }
  return items
}
export async function reportListing(listingId: string, reason: string, description: string) {
  try {
    const raw = localStorage.getItem('campusnet_reports') || '[]'
    const list = JSON.parse(raw)
    list.unshift({ id: 'rep_' + Date.now(), listing_id: listingId, reason, description, created_at: new Date().toISOString() })
    localStorage.setItem('campusnet_reports', JSON.stringify(list))
  } catch {}

  if (supabase && isUuid(listingId)) {
    const { data: user } = await supabase.auth.getUser()
    if (user?.user) {
      const { error } = await supabase.from('reports').insert({ listing_id: listingId, reporter_id: user.user.id, reason, description })
      if (error) throw error
    }
  }
}
export async function fetchMyEnquiries() {
  if (supabase) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (user?.user) {
        const { data, error } = await supabase.from('enquiries').select('id,message,status,created_at,listing_id,listings(title,locality,city)').eq('student_id', user.user.id).order('created_at', { ascending: false })
        if (!error && data && data.length > 0) return data
      }
    } catch {}
  }
  try {
    const raw = localStorage.getItem('campusnet_enquiries') || '[]'
    return JSON.parse(raw)
  } catch {
    return []
  }
}
export async function fetchProviderEnquiries() { const client = requireSupabase(); const { data: user } = await client.auth.getUser(); if (!user.user) return []; const { data, error } = await client.from('enquiries').select('id,message,status,created_at,listing_id,student_id,listings!inner(title)').eq('listings.owner_id', user.user.id).order('created_at', { ascending: false }); if (error) throw error; return data ?? [] }
export async function updateEnquiryStatus(id: string, status: 'new' | 'contacted' | 'closed') { const client = requireSupabase(); const { error } = await client.from('enquiries').update({ status }).eq('id', id); if (error) throw error }
