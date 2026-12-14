# CampusNest — Verified Student Living in Pune

CampusNest is a student accommodation and campus-living platform built for Pune universities (COEP, MIT-WPU, MIT AOE, PICT, VIT, SPPU, Symbiosis, Fergusson, AIT, ADYPU, and more). It helps students and parents discover verified Hostels, PGs, shared Flats, student flatmates, and essential everyday campus services with transparent pricing and real property photography.

**Live App:** [campus-net-phi.vercel.app](https://campus-net-phi.vercel.app/)

---

## Key Modules & Features

1. **Accommodation Search & Side-by-Side Comparison (`#search`, `#compare`)**
   - Strictly isolated housing directory (`83` verified Hostels, PGs, and Co-living Flats across Pune localities).
   - **Real Photos Only** filter toggle, rent & deposit cost breakdowns, gender/sharing filters, college proximity badges, and 3-property side-by-side comparison table.

2. **Flatmate Matching (`#flatmates`)**
   - Filter compatible Pune college student profiles by budget, diet, sleep schedule, cleanliness, locality, and move-in timeline.

3. **Essential Services Directory (`#services`)**
   - Directory of student messes & tiffins, laundromats, 24/7 study libraries, medical pharmacies, and grocery supermarts across Pune.
   - Enforces verified **Real Photos Only** filtering backed by authentic Google Maps place photography and campus proximity filtering.

4. **Monthly Expense Estimator (`#expense-estimator`)**
   - Interactive Pune student budget calculator with Budget, Midrange, and Premium living presets plus custom sliders for rent, mess, commute, utilities, Wi-Fi, and laundry.

5. **Interactive Pune Map Explorer (`#map`)**
   - Dual-engine map explorer (**Google Maps JS API** and **Leaflet / OpenStreetMap**) with layer toggles for Accommodations, Essential Services, and Pune Colleges, plus locality quick-jump chips.

6. **College & Nearby Places Hub (`#colleges`)**
   - `14` major Pune college campus cards with authentic campus photography, explicit loading/network-error fallback UI, and an adaptive **2–3 km proximity explorer** guaranteed to surface verified nearby Hostels/PGs, Messes, Laundries, Pharmacies, and Supermarts.

7. **Role Workspaces & Verification (`Supabase + Demo Fallback`)**
   - Student Wishlist/Enquiries, Provider Listing Submission & Vacancy Confirmation, and Admin moderation views secured via Supabase Auth and PostgreSQL Row Level Security (`supabase/schema.sql`), with local demo fallback when offline.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **UI & Motion:** shadcn/ui (Radix UI primitives), Lucide Icons, `cmdk` Quick Jump (`Ctrl+K`), GSAP, `motion` (React Bits)
- **Maps & Geo:** `@types/google.maps` (Google Maps JS API) & Leaflet / `react-leaflet` (OpenStreetMap)
- **Backend & Storage:** Supabase (Auth, Postgres with RLS, Storage bucket `listing-images`, optional Edge Function `parse-search`)
- **Deployment:** Vercel (auto-deployed from `main`)

---

## Local Development Setup

### Prerequisites
- Node.js 20+ and npm

### Steps
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables by copying `.env.example` to `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```
   > Note: The app also runs cleanly in demo mode using local dataset files when Supabase keys are omitted.
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
5. Run automated dataset & asset integrity tests:
   ```bash
   npm test
   ```

---

## Supabase Schema & Optional AI Search

- Run `supabase/schema.sql` in the Supabase SQL Editor to create tables (`profiles`, `listings`, `listing_images`, `saved_listings`, `enquiries`, `reviews`, `reports`, `listing_review_summary`) and Row Level Security policies.
- Create a public Storage bucket named `listing-images` for provider photo uploads.
- *(Optional)* Deploy the natural-language search filter parser Edge Function:
  ```bash
  supabase functions deploy parse-search
  supabase secrets set OPENAI_API_KEY=your-server-side-key OPENAI_MODEL=gpt-4o-mini
  ```
