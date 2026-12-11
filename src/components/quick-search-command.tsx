/**
 * @file QuickSearchCommand palette (Ctrl/Cmd + K).
 * Provides instant keyboard-driven navigation to CampusNest modules, Pune colleges,
 * popular localities, and real-photo verified listings.
 */
import { useEffect } from 'react'
import {
  Building2,
  Compass,
  GraduationCap,
  IndianRupee,
  Map,
  MapPin,
  Scale,
  ShieldCheck,
  UserCheck,
  Utensils,
} from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { Badge } from '@/components/ui/badge'

export type QuickSearchListingItem = {
  id: string
  title: string
  locality: string
  category: string
  price: number
  hasRealPhotos?: boolean
}

const CAMPUSES = [
  { label: 'COEP Technological University', area: 'Shivajinagar', query: 'COEP' },
  { label: 'MIT World Peace University (MIT-WPU)', area: 'Kothrud', query: 'MIT-WPU' },
  { label: 'Symbiosis (SIT / Law School)', area: 'Viman Nagar / Lavale', query: 'Symbiosis' },
  { label: 'Pune Institute of Computer Technology (PICT)', area: 'Dhankawadi', query: 'PICT' },
  { label: 'VIT Pune', area: 'Bibwewadi', query: 'VIT' },
  { label: 'MIT Academy of Engineering (MIT AOE)', area: 'Alandi', query: 'Alandi' },
  { label: 'Fergusson College & SPPU', area: 'Deccan / Ganeshkhind', query: 'Fergusson' },
]

const LOCALITIES = [
  'Kothrud',
  'Viman Nagar',
  'Shivajinagar',
  'Deccan',
  'Baner',
  'Hinjewadi',
  'Dhankawadi',
  'Alandi',
  'Wakad',
]

export function QuickSearchCommand({
  open,
  onOpenChange,
  onNavigate,
  listings,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (page: string) => void
  listings: QuickSearchListingItem[]
}) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, onOpenChange])

  const jump = (page: string) => {
    onOpenChange(false)
    onNavigate(page)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search Pune colleges, localities, PGs, or CampusNest tools..." />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>No matching campuses, homes, or tools found.</CommandEmpty>

        <CommandGroup heading="CampusNest Tools">
          <CommandItem onSelect={() => jump('search')}>
            <Compass className="mr-2 h-4 w-4 text-[#F97316]" />
            <span>Explore Accommodations & Filters</span>
            <CommandShortcut>Module 1</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('compare')}>
            <Scale className="mr-2 h-4 w-4 text-[#0F2942]" />
            <span>Compare Homes Side-by-Side</span>
            <CommandShortcut>Compare</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('flatmates')}>
            <UserCheck className="mr-2 h-4 w-4 text-[#059669]" />
            <span>Flatmate Matching</span>
            <CommandShortcut>Module 2</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('services')}>
            <Utensils className="mr-2 h-4 w-4 text-[#F97316]" />
            <span>Mess, Tiffin & Student Services</span>
            <CommandShortcut>Module 3</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('expense-estimator')}>
            <IndianRupee className="mr-2 h-4 w-4 text-[#0F2942]" />
            <span>Monthly Expense Calculator</span>
            <CommandShortcut>Module 4</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('map')}>
            <Map className="mr-2 h-4 w-4 text-[#059669]" />
            <span>Interactive Pune Map Explorer</span>
            <CommandShortcut>Module 5</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('colleges')}>
            <GraduationCap className="mr-2 h-4 w-4 text-[#0F2942]" />
            <span>College Proximity Hubs</span>
            <CommandShortcut>Module 6</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => jump('safety')}>
            <ShieldCheck className="mr-2 h-4 w-4 text-[#059669]" />
            <span>Parent & Student Safety Guidelines</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Search Near Pune Campuses">
          {CAMPUSES.map((c) => (
            <CommandItem
              key={c.query}
              value={`${c.label} ${c.area} ${c.query}`}
              onSelect={() => jump(`search?q=${encodeURIComponent(c.query)}`)}
            >
              <GraduationCap className="mr-2 h-4 w-4 text-[#1E40AF]" />
              <span>{c.label}</span>
              <span className="ml-auto text-xs text-muted-foreground">{c.area}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Browse by Locality">
          {LOCALITIES.map((loc) => (
            <CommandItem
              key={loc}
              value={`locality ${loc} pune`}
              onSelect={() => jump(`search?q=${encodeURIComponent(loc)}`)}
            >
              <MapPin className="mr-2 h-4 w-4 text-[#F97316]" />
              <span>{loc}, Pune</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Verified Accommodations">
          {listings.slice(0, 24).map((item) => (
            <CommandItem
              key={item.id}
              value={`${item.title} ${item.locality} ${item.category}`}
              onSelect={() => jump(`listing/${item.id}`)}
            >
              <Building2 className="mr-2 h-4 w-4 shrink-0 text-[#0F2942]" />
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="truncate font-medium">{item.title}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {item.hasRealPhotos && (
                    <Badge className="border-emerald-200 bg-emerald-50 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50">
                      Real Photo
                    </Badge>
                  )}
                  <span className="text-xs font-bold text-[#0F2942]">
                    ₹{item.price.toLocaleString('en-IN')}/mo
                  </span>
                </div>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
