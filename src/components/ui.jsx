import { Info } from 'lucide-react'
import { LANGS, STATUS_STYLE, catById } from '../lib/constants'

export function StatusBadge({ status }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status]}`}>{status}</span>
}

export function CatIcon({ id, size = 20, className = '' }) {
  const Icon = catById(id).icon
  return (
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ${className}`}>
      <Icon size={size} />
    </span>
  )
}

export function LangPicker({ lang, setLang, dark }) {
  return (
    <div role="radiogroup" aria-label="Language" className={`inline-flex rounded-xl p-1 ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
      {LANGS.map((l) => {
        const active = l.code === lang
        return (
          <button key={l.code} role="radio" aria-checked={active} onClick={() => setLang(l.code)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${active ? (dark ? 'bg-white text-blue-800 shadow' : 'bg-white text-blue-700 shadow') : (dark ? 'text-blue-100 hover:bg-white/10' : 'text-slate-600 hover:text-slate-900')}`}>
            {l.label}
          </button>
        )
      })}
    </div>
  )
}

export function PrototypeNote({ children }) {
  return (
    <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900">
      <Info size={18} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
