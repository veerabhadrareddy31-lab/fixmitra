/*
 * Authority identification module.
 *
 * Responsibility for a civic issue depends on the city, locality and jurisdiction, so the
 * category -> department mapping below is only a STARTING POINT ("likely department type").
 * A result is "verified" only when a directory entry has BOTH a verifiedOn date and a sourceRef.
 *
 * HOW TO VERIFY AN ENTRY (project team, before a public demo):
 *   1. Find the official municipal website / gazette page for the city.
 *   2. Fill portalUrl and contact only with details copied from that official source.
 *   3. Set verifiedOn ('YYYY-MM-DD') and sourceRef (URL or document name).
 *   4. Adjust `department`, `categories` and optional `localities` to match real jurisdiction.
 *
 * The entries shipped here are UNVERIFIED CANDIDATES: no portal URL, no contact details,
 * no verification date. The UI labels them "not yet verified". Nothing here is invented as fact.
 */

export const SUBMISSION_METHODS = {
  LOCAL: 'local_prototype',
  PREPARED: 'prepared_for_portal',
  OFFICIAL: 'official_integration', // reserved: no official integration exists in this prototype
}

export const SUBMISSION_LABELS = {
  local_prototype: 'Saved locally in this prototype only (not sent to any authority)',
  prepared_for_portal: 'Prepared for an official portal (not submitted; you must file it there)',
  official_integration: 'Submitted through an authorized official integration',
}

export const GENERIC_DEPARTMENTS = {
  garbage: 'Municipal Sanitation Department',
  road: 'Municipal Roads Department, PWD or the relevant road authority',
  water: 'Municipal Water Department or Water Board',
  drainage: 'Municipal Drainage or Sanitation Department',
  streetlight: 'Municipal Electrical Department',
  other: '',
}

const ALL_FIVE = ['garbage', 'road', 'water', 'drainage', 'streetlight']

const candidate = (id, authorityName, city, state) => ({
  id, authorityName, city, state,
  department: 'To be confirmed per issue type',
  categories: ALL_FIVE,
  localities: [], // optional: restrict this entry to named localities / wards
  portalUrl: null,
  contact: null, // { phone, email } once verified
  verifiedOn: null,
  sourceRef: null,
})

export const AUTHORITY_DIRECTORY = [
  candidate('ghmc', 'Greater Hyderabad Municipal Corporation (GHMC)', 'Hyderabad', 'Telangana'),
  candidate('gwmc', 'Greater Warangal Municipal Corporation (GWMC)', 'Warangal', 'Telangana'),
  candidate('vmc', 'Vijayawada Municipal Corporation (VMC)', 'Vijayawada', 'Andhra Pradesh'),
  candidate('gvmc', 'Greater Visakhapatnam Municipal Corporation (GVMC)', 'Visakhapatnam', 'Andhra Pradesh'),
  candidate('mcg', 'Municipal Corporation of Gurugram (MCG)', 'Gurugram', 'Haryana'),
]

const CITY_TERMS = {
  hyderabad: 'Hyderabad', secunderabad: 'Secunderabad', warangal: 'Warangal', vijayawada: 'Vijayawada',
  visakhapatnam: 'Visakhapatnam', vizag: 'Visakhapatnam', guntur: 'Guntur', tirupati: 'Tirupati',
  gurugram: 'Gurugram', gurgaon: 'Gurugram', delhi: 'Delhi', mumbai: 'Mumbai', pune: 'Pune',
  bengaluru: 'Bengaluru', bangalore: 'Bengaluru', chennai: 'Chennai', kolkata: 'Kolkata',
  'హైదరాబాద్': 'Hyderabad', 'వరంగల్': 'Warangal', 'విజయవాడ': 'Vijayawada', 'విశాఖపట్నం': 'Visakhapatnam',
  'हैदराबाद': 'Hyderabad', 'वारंगल': 'Warangal', 'गुरुग्राम': 'Gurugram', 'दिल्ली': 'Delhi', 'मुंबई': 'Mumbai',
}

export function findCityInText(text = '') {
  const t = text.toLowerCase()
  for (const [term, name] of Object.entries(CITY_TERMS)) if (t.includes(term)) return name
  return ''
}

const normalizeCity = (s = '') => (findCityInText(s) || s).toLowerCase().trim()

export const isVerified = (e) => Boolean(e && e.verifiedOn && e.sourceRef)

export function resolveAuthority({ category, city = '', locality = '' }) {
  const generic = GENERIC_DEPARTMENTS[category] || ''
  if (!generic) return { status: 'unknown', generic: '', entry: null, reason: 'category-unclear' }
  const c = normalizeCity(city)
  if (!c) return { status: 'unknown', generic, entry: null, reason: 'city-missing' }
  const loc = locality.toLowerCase()
  const matches = AUTHORITY_DIRECTORY.filter((e) =>
    normalizeCity(e.city) === c &&
    e.categories.includes(category) &&
    (!e.localities?.length || e.localities.some((l) => loc.includes(l.toLowerCase()))))
  const verified = matches.find(isVerified)
  if (verified) return { status: 'verified', generic, entry: verified }
  if (matches.length) return { status: 'unverified', generic, entry: matches[0] }
  return { status: 'unknown', generic, entry: null, reason: 'city-not-in-directory' }
}

export function submissionMethodFor(res) {
  // Only ever LOCAL or PREPARED. OFFICIAL requires a real, authorized integration (not built).
  return res.status === 'verified' && res.entry.portalUrl ? SUBMISSION_METHODS.PREPARED : SUBMISSION_METHODS.LOCAL
}

export function authoritySnapshot(res) {
  const e = res.entry
  return {
    status: res.status,
    name: e?.authorityName || '',
    department: res.generic || e?.department || '',
    city: e?.city || '',
    portalUrl: res.status === 'verified' ? e.portalUrl : null,
    verifiedOn: res.status === 'verified' ? e.verifiedOn : null,
    sourceRef: res.status === 'verified' ? e.sourceRef : null,
  }
}

export function describeAuthority(a) {
  if (!a) return 'Not identified'
  if (a.status === 'verified') return `${a.name}${a.department ? ` (${a.department})` : ''}, verified ${a.verifiedOn}`
  if (a.status === 'unverified') return `${a.department} (candidate: ${a.name}, not yet verified)`
  return a.department ? `${a.department} (authority for this place not yet verified)` : 'Could not yet be verified'
}
