import { Trash2, Construction, Droplets, Waves, Lightbulb, Wrench } from 'lucide-react'

export const LANGS = [
  { code: 'en-IN', label: 'English' },
  { code: 'te-IN', label: 'తెలుగు' },
  { code: 'hi-IN', label: 'हिन्दी' },
]

export const CATEGORIES = [
  { id: 'garbage', name: 'Garbage Collection', icon: Trash2, local: { 'te-IN': 'చెత్త సేకరణ', 'hi-IN': 'कचरा संग्रह' },
    keys: ['garbage', 'trash', 'waste', 'dustbin', 'litter', 'dump', 'చెత్త', 'కుప్ప', 'कचरा', 'कूड़ा', 'गंदगी'] },
  { id: 'road', name: 'Road Damage', icon: Construction, local: { 'te-IN': 'రోడ్డు దెబ్బతినడం', 'hi-IN': 'सड़क की क्षति' },
    keys: ['road', 'pothole', 'crack', 'highway', 'footpath', 'రోడ్డు', 'గుంత', 'రహదారి', 'सड़क', 'गड्ढा', 'गड्ढे'] },
  { id: 'water', name: 'Water Leakage', icon: Droplets, local: { 'te-IN': 'నీటి లీకేజీ', 'hi-IN': 'पानी का रिसाव' },
    keys: ['water', 'leak', 'pipe', 'tap', 'supply', 'నీరు', 'నీళ్ళు', 'నీళ్లు', 'లీక్', 'పైపు', 'पानी', 'रिसाव', 'पाइप', 'नल'] },
  { id: 'drainage', name: 'Drainage Problems', icon: Waves, local: { 'te-IN': 'డ్రైనేజీ సమస్యలు', 'hi-IN': 'नाली की समस्या' },
    keys: ['drain', 'sewage', 'sewer', 'overflow', 'manhole', 'clog', 'డ్రైనేజీ', 'మురుగు', 'కాలువ', 'नाली', 'सीवर', 'जलभराव', 'गटर'] },
  { id: 'streetlight', name: 'Streetlight Issues', icon: Lightbulb, local: { 'te-IN': 'వీధి దీపాల సమస్య', 'hi-IN': 'स्ट्रीट लाइट की समस्या' },
    keys: ['streetlight', 'street light', 'lamp', 'light', 'dark', 'bulb', 'వీధి దీపం', 'దీపం', 'లైట్', 'చీకటి', 'बत्ती', 'लाइट', 'अंधेरा', 'बल्ब'] },
  { id: 'other', name: 'Other Civic Issues', icon: Wrench, local: { 'te-IN': 'ఇతర సమస్యలు', 'hi-IN': 'अन्य नागरिक समस्याएँ' }, keys: [] },
]

export const STATUSES = ['Saved Locally', 'Submitted', 'Under Review', 'In Progress', 'Resolved']
export const STATUS_STYLE = {
  'Saved Locally': 'bg-slate-100 text-slate-700 ring-slate-200',
  Submitted: 'bg-slate-100 text-slate-700 ring-slate-200',
  'Under Review': 'bg-amber-50 text-amber-700 ring-amber-200',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

export const DEFAULT_SETTINGS = { name: 'Citizen', lang: 'en-IN', voice: true, silenceSec: 4, autoSend: true, autoListen: true }

export const card = 'rounded-2xl border border-slate-200/70 bg-white shadow-sm shadow-slate-900/5'
export const btnP = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-700/25 transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
export const btnS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50'
export const field = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'

export const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[5]
export const catLabel = (id, lang) => (lang === 'en-IN' ? catById(id).name : catById(id).local[lang] || catById(id).name)
export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function classify(text) {
  const t = text.toLowerCase()
  let best = 'other'
  let bestScore = 0
  for (const c of CATEGORIES) {
    const score = c.keys.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0)
    if (score > bestScore) { best = c.id; bestScore = score }
  }
  return best
}

export function genId() {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `FM-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}
