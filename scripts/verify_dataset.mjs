/**
 * @file Automated dataset, category, and media asset verification suite.
 * Run with `npm test` (or `node --test scripts/verify_dataset.mjs`).
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const PUBLIC_DIR = path.join(ROOT, 'public')

const listings = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/listings.json'), 'utf8'))
const servicesExtra = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/services-extra.json'), 'utf8'))
const dataPuneSource = fs.readFileSync(path.join(ROOT, 'src/data-pune.ts'), 'utf8')

const isInsidePuneBounds = (lat, lng) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  lat >= 18.3 &&
  lat <= 18.85 &&
  lng >= 73.6 &&
  lng <= 74.1

test('listings.json contains unique, housing-only accommodations with valid local photos', () => {
  assert.ok(Array.isArray(listings) && listings.length >= 80, 'Expected at least 80 verified housing listings')

  const seenIds = new Set()
  const allowedCategories = new Set(['Hostel', 'PG', 'Flat'])

  for (const item of listings) {
    assert.ok(item.id, 'Listing must have an id')
    assert.ok(!seenIds.has(item.id), `Duplicate listing id: ${item.id}`)
    seenIds.add(item.id)

    assert.ok(allowedCategories.has(item.category), `Invalid housing category "${item.category}" on "${item.title}"`)
    assert.ok(isInsidePuneBounds(item.latitude, item.longitude), `Out-of-bounds Pune coordinates on "${item.title}"`)

    if (item.hasRealPhotos) {
      assert.ok(Array.isArray(item.images) && item.images.length > 0, `Missing images array for "${item.title}"`)
      for (const rel of item.images) {
        const diskPath = path.join(PUBLIC_DIR, rel.replace(/^\/+/, ''))
        assert.ok(fs.existsSync(diskPath), `Listing photo missing on disk: ${diskPath}`)
      }
    }
  }
})

test('services-extra.json enforces strict service categories and valid unique images', () => {
  assert.ok(Array.isArray(servicesExtra) && servicesExtra.length >= 160, 'Expected at least 160 synced services')

  const seenIds = new Set()
  const seenImages = new Set()
  const allowedCategories = new Set(['mess', 'laundry', 'medical', 'grocery', 'library', 'salon'])
  const bannedHostelPattern = /\b(boys['’]?\s*hostel|girls['’]?\s*hostel|youthville|student housing)\b/i

  for (const svc of servicesExtra) {
    assert.ok(svc.id, 'Service must have an id')
    assert.ok(!seenIds.has(svc.id), `Duplicate service id: ${svc.id}`)
    seenIds.add(svc.id)

    assert.ok(allowedCategories.has(svc.category), `Invalid service category "${svc.category}" on "${svc.name}"`)
    assert.ok(isInsidePuneBounds(svc.latitude, svc.longitude), `Out-of-bounds coordinates on service "${svc.name}"`)

    if (svc.category === 'mess') {
      assert.ok(!bannedHostelPattern.test(svc.name), `Hostel entry leaked into mess category: "${svc.name}"`)
    }

    if (svc.hasRealPhoto) {
      assert.ok(svc.image && svc.image.trim().length > 0, `Service "${svc.name}" marked hasRealPhoto without image`)
      assert.ok(!seenImages.has(svc.image), `Duplicate service image path: ${svc.image}`)
      seenImages.add(svc.image)

      const diskPath = path.join(PUBLIC_DIR, svc.image.replace(/^\/+/, ''))
      assert.ok(fs.existsSync(diskPath), `Service photo missing on disk: ${diskPath}`)
    }
  }
})

test('all Pune college and base service photos in data-pune.ts exist on disk uniquely', () => {
  const collegeMatches = [...dataPuneSource.matchAll(/['"](\/colleges\/[^'"]+)['"]/g)].map((m) => m[1])
  assert.ok(collegeMatches.length >= 14, 'Expected at least 14 college campus image references')
  assert.equal(new Set(collegeMatches).size, collegeMatches.length, 'College campus images must all be unique')

  for (const rel of collegeMatches) {
    const diskPath = path.join(PUBLIC_DIR, rel.replace(/^\/+/, ''))
    assert.ok(fs.existsSync(diskPath), `College image missing on disk: ${diskPath}`)
  }

  const baseServiceImages = [...dataPuneSource.matchAll(/['"](\/services\/[^'"]+)['"]/g)].map((m) => m[1])
  assert.ok(baseServiceImages.length >= 25, 'Expected base Pune service image references')
  for (const rel of baseServiceImages) {
    const diskPath = path.join(PUBLIC_DIR, rel.replace(/^\/+/, ''))
    assert.ok(fs.existsSync(diskPath), `Base service image missing on disk: ${diskPath}`)
  }
})
