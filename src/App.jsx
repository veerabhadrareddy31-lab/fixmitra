import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard, Mic, FileText, HelpCircle, Settings as SettingsIcon, Menu, X, Search, Sparkles, Activity,
  CheckCircle2, ChevronRight, Keyboard, ShieldCheck, Trash, Inbox, Clock3, ListChecks, Send,
} from 'lucide-react'
import {
  CATEGORIES, STATUSES, DEFAULT_SETTINGS, card, btnP, btnS, field, catById, fmtDate,
} from './lib/constants'
import { SUBMISSION_LABELS, describeAuthority } from './lib/authorities'
import { StatusBadge, CatIcon, LangPicker, PrototypeNote, PageHeader } from './components/ui'
import ReportAssistant from './components/ReportAssistant'

/* ------------------------------------------------------------------ */
/* Navigation, demo data, storage                                      */
/* ------------------------------------------------------------------ */

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'report', label: 'Report a Problem', icon: Mic },
  { id: 'complaints', label: 'My Complaints', icon: FileText },
  { id: 'how', label: 'How It Works', icon: HelpCircle },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString()
const makeDemo = () => [
  { id: 'FM-DEMO-1001', category: 'road', text: 'Large pothole near the bus stop, two-wheelers are slipping.', location: 'Kukatpally Main Road, Hyderabad', details: 'Gets worse after rain.', lang: 'en-IN', createdAt: daysAgo(6), status: 'In Progress', demo: true },
  { id: 'FM-DEMO-1002', category: 'garbage', text: 'Garbage has not been collected for four days.', location: 'Gandhi Nagar, Warangal', details: 'Bins are overflowing onto the street.', lang: 'en-IN', createdAt: daysAgo(4), status: 'Under Review', demo: true },
  { id: 'FM-DEMO-1003', category: 'streetlight', text: 'à°µà±€à°§à°¿ à°¦à±€à°ªà°‚ à°ªà°¨à°¿à°šà±‡à°¯à°¡à°‚ à°²à±‡à°¦à±, à°°à°¾à°¤à±à°°à°¿à°³à±à°³à± à°šà±€à°•à°Ÿà°¿à°—à°¾ à°‰à°‚à°¦à°¿.', location: 'Benz Circle, Vijayawada', details: 'Three lights in a row are off.', lang: 'te-IN', createdAt: daysAgo(2), status: 'Submitted', demo: true },
  { id: 'FM-DEMO-1004', category: 'water', text: 'à¤®à¥à¤–à¥à¤¯ à¤ªà¤¾à¤‡à¤ª à¤¸à¥‡ à¤ªà¤¾à¤¨à¥€ à¤•à¤¾ à¤°à¤¿à¤¸à¤¾à¤µ à¤¹à¥‹ à¤°à¤¹à¤¾ à¤¹à¥ˆà¥¤', location: 'Sector 14, Gurugram', details: 'Water is being wasted since morning.', lang: 'hi-IN', createdAt: daysAgo(9), status: 'Resolved', demo: true },
]

function useStored(key, init) {
  const make = () => (typeof init === 'function' ? init() : init)
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : make()
    } catch { return make() }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage may be unavailable */ }
  }, [key, value])
  return [value, setValue]
}

/* ------------------------------------------------------------------ */
/* Shared components                                                   */
/* ------------------------------------------------------------------ */

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 text-white shadow-md shadow-blue-700/30">
        <Mic size={20} />
      </div>
      <div className="leading-tight">
        <p className="text-lg font-bold tracking-tight text-slate-900">FixMitra</p>
        <p className="text-[11px] font-medium text-slate-500">Civic voice assistant</p>
      </div>
    </div>
  )
}

function Empty({ title, text, action }) {
  return (
    <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Inbox size={30} /></div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function ComplaintRow({ c, onOpen }) {
  return (
    <button onClick={() => onOpen(c)} className={`${card} group flex w-full items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md`}>
      <CatIcon id={c.category} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold text-slate-900">{catById(c.category).name}</p>
          {c.demo && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Demo</span>}
        </div>
        <p className="truncate text-sm text-slate-500">{c.location || 'Location not provided'}</p>
        <p className="mt-0.5 text-xs text-slate-400">{c.id} Â· {fmtDate(c.createdAt)}</p>
      </div>
      <StatusBadge status={c.status} />
      <ChevronRight size={18} className="hidden text-slate-300 transition group-hover:text-blue-600 sm:block" />
    </button>
  )
}

function DetailModal({ c, onClose, onAdvance, onDelete }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const idx = STATUSES.indexOf(c.status)
  const langLabel = { 'en-IN': 'English', 'te-IN': 'à°¤à±†à°²à±à°—à±', 'hi-IN': 'à¤¹à¤¿à¤¨à¥à¤¦à¥€' }[c.lang] || 'English'
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Complaint details" onClick={(e) => e.stopPropagation()}
        className="fade-up max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <CatIcon id={c.category} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">{catById(c.category).name}</h2>
              <p className="text-sm text-slate-500">{c.id}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close details" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={20} /></button>
        </div>

        <dl className="mt-6 space-y-4 text-sm">
          <div><dt className="font-semibold text-slate-500">Complaint</dt><dd className="mt-1 text-slate-900">{c.text}</dd></div>
          <div className="grid grid-cols-2 gap-4">
            <div><dt className="font-semibold text-slate-500">Location</dt><dd className="mt-1 text-slate-900">{c.location || 'â€”'}</dd></div>
            <div><dt className="font-semibold text-slate-500">Date</dt><dd className="mt-1 text-slate-900">{fmtDate(c.createdAt)}</dd></div>
            <div><dt className="font-semibold text-slate-500">Language</dt><dd className="mt-1 text-slate-900">{langLabel}</dd></div>
            <div><dt className="font-semibold text-slate-500">Status</dt><dd className="mt-1"><StatusBadge status={c.status} /></dd></div>
            {c.coords && (
              <div className="col-span-2"><dt className="font-semibold text-slate-500">Coordinates (device GPS)</dt>
                <dd className="mt-1 font-mono text-slate-900">{c.coords.lat.toFixed(5)}, {c.coords.lng.toFixed(5)} <span className="font-sans text-slate-400">(Â±{c.coords.accuracy} m)</span></dd></div>
            )}
            {c.authority && (
              <div className="col-span-2"><dt className="font-semibold text-slate-500">Likely department</dt><dd className="mt-1 text-slate-900">{describeAuthority(c.authority)}</dd></div>
            )}
            <div className="col-span-2"><dt className="font-semibold text-slate-500">Submission method</dt>
              <dd className="mt-1 text-slate-900">{SUBMISSION_LABELS[c.submission?.method || 'local_prototype']}</dd></div>
          </div>
          {c.details && <div><dt className="font-semibold text-slate-500">Additional details</dt><dd className="mt-1 text-slate-900">{c.details}</dd></div>}
        </dl>

        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-slate-500">Demo Progress (Simulated)</p>
          <ol className="space-y-3">
            {STATUSES.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i <= idx ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-400'}`}>
                  {i <= idx ? <CheckCircle2 size={14} /> : i + 1}
                </span>
                <span className={`text-sm ${i <= idx ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>{i === 0 ? s : `${s} (Demo)`}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-5"><PrototypeNote>These statuses are simulated for demonstration. This complaint is stored only on this device and has not been sent to any government authority.</PrototypeNote></div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button className={btnP} onClick={() => onAdvance(c.id)} disabled={idx === STATUSES.length - 1}><Activity size={16} /> Simulate next status</button>
          <button className={btnS} onClick={() => onDelete(c.id)}><Trash size={16} /> Delete</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

function Dashboard({ complaints, settings, setLang, go, openCategory, openComplaint, clearDemo }) {
  const pending = complaints.filter((c) => c.status !== 'Resolved').length
  const resolved = complaints.length - pending
  const hasDemo = complaints.some((c) => c.demo)

  const stats = [
    {
      label: 'Total complaints',
      value: complaints.length,
      icon: ListChecks,
      description: 'All reports received',
      style: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Pending',
      value: pending,
      icon: Clock3,
      description: 'Awaiting resolution',
      style: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Resolved',
      value: resolved,
      icon: CheckCircle2,
      description: 'Marked as completed',
      style: 'bg-emerald-50 text-emerald-700',
    },
  ]

  return (
    <div className="fade-up space-y-8">
      <PageHeader
        title={`Namaste, ${settings.name}`}
        subtitle="Welcome back. Let's make your neighbourhood better, together."
        action={hasDemo && (
          <button onClick={clearDemo} className={btnS}>
            <Trash size={16} /> Clear demo data
          </button>
        )}
      />

      {/* Premium voice hero */}
      <section className="group relative isolate overflow-hidden rounded-[2rem] bg-[#101f4e] p-6 text-white shadow-2xl shadow-blue-950/15 sm:p-9 lg:p-11">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_15%,rgba(72,126,255,0.42),transparent_38%),radial-gradient(ellipse_at_10%_100%,rgba(20,184,166,0.2),transparent_40%)]" />
        <div className="pointer-events-none absolute -right-24 -top-32 -z-10 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-12 -top-20 -z-10 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative flex flex-col items-center gap-8 text-center lg:flex-row lg:gap-12 lg:text-left">
          <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
            <span className="absolute inset-2 rounded-full border border-white/15" />
            <span className="absolute inset-5 rounded-full border border-white/15" />
            <span className="absolute inset-8 rounded-full bg-blue-400/10 blur-xl" />
            <button
              onClick={() => go('report', true)}
              aria-label="Start voice report"
              className="voice-glow relative flex h-28 w-28 items-center justify-center rounded-full border border-white/70 bg-white text-blue-700 shadow-[0_12px_50px_rgba(0,0,0,0.25)] transition duration-300 hover:scale-110 hover:shadow-[0_15px_60px_rgba(100,150,255,0.4)]"
            >
              <Mic size={42} strokeWidth={1.8} />
            </button>
            <span className="absolute bottom-1 right-1 rounded-full border-4 border-[#101f4e] bg-emerald-400 p-2" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              YOUR VOICE. YOUR CITY. YOUR SOLUTION.
            </div>

            <h2 className="max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.7rem]">
              Every neighbourhood deserves
              <span className="block bg-gradient-to-r from-blue-200 via-white to-teal-200 bg-clip-text text-transparent">
                to be heard.
              </span>
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-blue-100/80 sm:text-base lg:mx-0">
              Tell FixMitra what's happening around you. Speak naturally in your language and create a clear civic complaint in minutes.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <LangPicker lang={settings.lang} setLang={setLang} dark />
              <button
                onClick={() => go('report', false)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/20"
              >
                <Keyboard size={17} /> Type instead
              </button>
            </div>
          </div>
        </div>

        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-blue-100/70 lg:justify-start">
          <span className="flex items-center gap-2"> <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Telugu, Hindi & English</span>
          <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
          <span>Simple guided reporting</span>
          <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
          <span>Review before saving</span>
        </div>
      </section>

      {/* Overview cards */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Your overview</p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900">Community activity</h2>
          </div>
          <span className="text-xs font-medium text-slate-400">Stored on this device</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon, description, style }, index) => (
            <div
              key={label}
              className={`${card} group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5`}
            >
              <div className="flex items-start justify-between">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${style} transition duration-300 group-hover:scale-110`}>
                  <Icon size={22} />
                </span>
                <span className="text-xs font-semibold text-slate-300">0{index + 1}</span>
              </div>
              <p className="mt-5 font-display text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
              <p className="mt-1 text-sm font-semibold text-slate-700">{label}</p>
              <p className="mt-1 text-xs text-slate-400">{description}</p>
              <div className="pointer-events-none absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-slate-50 transition duration-300 group-hover:scale-150" />
            </div>
          ))}
        </div>
      </section>

      {/* Activity and categories */}
      <div className="grid gap-8 xl:grid-cols-5">
        <section className="min-w-0 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Latest updates</p>
              <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900">Recent activity</h2>
            </div>
            {complaints.length > 0 && (
              <button onClick={() => go('complaints', false)} className="text-sm font-semibold text-blue-700 transition hover:text-blue-900">
                View all
              </button>
            )}
          </div>

          {complaints.length === 0 ? (
            <div className={`${card} flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center`}>
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <Mic size={28} />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Your voice can make a difference</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                No complaints yet. Start by speaking or typing about a problem in your neighbourhood.
              </p>
              <button className={`${btnP} mt-5`} onClick={() => go('report', false)}>
                <Mic size={16} /> Report a problem
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 4).map((c) => (
                <div key={c.id} className="transition duration-200 hover:translate-x-1">
                  <ComplaintRow c={c} onOpen={openComplaint} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="xl:col-span-2">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Explore issues</p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900">Complaint categories</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => {
              const Icon = c.icon
              const n = complaints.filter((x) => x.category === c.id).length

              return (
                <button
                  key={c.id}
                  onClick={() => openCategory(c.id)}
                  className={`${card} group relative overflow-hidden p-4 text-left transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition duration-300 group-hover:scale-110 group-hover:bg-blue-700 group-hover:text-white">
                    <Icon size={20} />
                  </span>
                  <p className="mt-4 text-sm font-bold text-slate-800">{c.name}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {n} {n === 1 ? 'complaint' : 'complaints'}
                  </p>
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}


function Complaints({ complaints, catFilter, setCatFilter, openComplaint, go, clearDemo }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return complaints.filter((c) =>
      (catFilter === 'all' || c.category === catFilter) &&
      (status === 'all' || c.status === status) &&
      (!s || [c.id, c.text, c.location, c.details, catById(c.category).name].join(' ').toLowerCase().includes(s))
    )
  }, [complaints, q, catFilter, status])

  const pending = complaints.filter((c) => c.status !== 'Resolved').length
  const resolved = complaints.length - pending

  const stats = [
    { label: 'Total reports', value: complaints.length, icon: FileText, style: 'bg-blue-50 text-blue-700', accent: 'border-blue-100' },
    { label: 'Pending reports', value: pending, icon: Clock3, style: 'bg-amber-50 text-amber-700', accent: 'border-amber-100' },
    { label: 'Resolved reports', value: resolved, icon: CheckCircle2, style: 'bg-emerald-50 text-emerald-700', accent: 'border-emerald-100' },
  ]

  return (
    <div className="fade-up space-y-6">
      <PageHeader
        title="My Complaints"
        subtitle="Every report in one place. Keep track of the issues you have recorded."
        action={
          <div className="flex flex-wrap gap-2">
            {complaints.some((c) => c.demo) && (
              <button className={btnS} onClick={clearDemo}><Trash size={16} /> Clear demo data</button>
            )}
            <button className={btnP} onClick={() => go('report', false)}>
              <Mic size={16} /> New report
            </button>
          </div>
        }
      />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101f4e] via-[#172e68] to-[#244b91] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-6 h-36 w-36 rounded-full border border-white/10" />
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
            <ListChecks size={14} /> YOUR CIVIC ACTIVITY
          </span>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">Your neighbourhood. Your voice.</h2>
          <p className="mt-2 text-sm leading-6 text-blue-100">
            Review your saved reports, find complaint details and follow the prototype progress in one place.
          </p>
        </div>
        <div className="relative mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
          {[
            ['Total', complaints.length],
            ['Pending', pending],
            ['Resolved', resolved],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p>
              <p className="mt-1 text-xs font-medium text-blue-100">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, style, accent }) => (
          <article key={label} className={`${card} border ${accent} p-4 transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-5`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${style}`}><Icon size={19} /></span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">On this device</span>
            </div>
            <p className="mt-4 font-display text-3xl font-extrabold text-slate-900">{value}</p>
            <p className="mt-1 text-sm font-semibold text-slate-500">{label}</p>
          </article>
        ))}
      </section>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <PrototypeNote>
          Statuses shown here are prototype statuses for demonstration, not actual government updates. Complaints are stored in this browser only.
        </PrototypeNote>
      </div>

      <section className={`${card} overflow-hidden`}>
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Find a report</p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">Search and filters</h2>
          <p className="mt-1 text-sm text-slate-500">Search by complaint ID, issue, location or status.</p>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="relative">
            <Search size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
            <input
              aria-label="Search complaints"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search ID, location or issue..."
              className={`${field} pl-10`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <select aria-label="Filter by category" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={field}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
              <option value="all">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-sm text-slate-500">
              Showing <span className="font-bold text-slate-900">{list.length}</span> of {complaints.length} reports
            </p>
            {(q || status !== 'all' || catFilter !== 'all') && (
              <button className="text-sm font-bold text-blue-700 hover:text-blue-900" onClick={() => {
                setQ('')
                setStatus('all')
                setCatFilter('all')
              }}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Your activity</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900">All complaints</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{list.length} results</span>
        </div>

        {complaints.length === 0 ? (
          <Empty
            title="No complaints saved"
            text="Report your first civic problem using your voice."
            action={<button className={btnP} onClick={() => go('report', false)}><Mic size={16} /> Report a problem</button>}
          />
        ) : list.length === 0 ? (
          <Empty
            title="No matching complaints"
            text="Try a different search or clear the filters."
            action={<button className={btnS} onClick={() => {
              setQ('')
              setStatus('all')
              setCatFilter('all')
            }}>Clear filters</button>}
          />
        ) : (
          <div className="space-y-3">
            {list.map((c) => (
              <div key={c.id} className="group rounded-2xl transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                <ComplaintRow c={c} onOpen={openComplaint} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
function HowItWorks({ go }) {
  const steps = [
    { icon: Mic, number: '01', title: 'Speak naturally', tag: 'VOICE FIRST', text: 'Choose Telugu, Hindi or English and describe the civic problem in your own words. No complicated forms to fill.', color: 'from-blue-500 to-indigo-600' },
    { icon: Sparkles, number: '02', title: 'Understand the issue', tag: 'SMART GUIDANCE', text: 'FixMitra uses keyword matching to suggest a complaint category and likely department, then asks one question at a time.', color: 'from-violet-500 to-purple-600' },
    { icon: Send, number: '03', title: 'Review and save', tag: 'YOUR CONFIRMATION', text: 'Check the problem summary and location. Your complaint is saved only after you explicitly confirm.', color: 'from-cyan-500 to-blue-600' },
    { icon: Activity, number: '04', title: 'Track progress', tag: 'STAY INFORMED', text: 'Find your saved complaint in My Complaints using its unique ID and follow the prototype status timeline.', color: 'from-emerald-500 to-teal-600' },
  ]

  return (
    <div className="fade-up">
      <PageHeader title="How It Works" subtitle="From your voice to a clearly organised civic complaint â€” in four simple steps." />

      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#101f4e] via-[#172e68] to-[#244b91] p-6 text-white shadow-xl shadow-blue-950/15 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-5 -top-9 h-44 w-44 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wider text-blue-100">
            <ShieldCheck size={14} /> SIMPLE. ACCESSIBLE. CITIZEN-FIRST.
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Your voice can help<br className="hidden sm:block" /> improve your neighbourhood.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
            FixMitra makes it easier to describe a local issue, organise its details and keep a record of your complaint.
          </p>
          <button className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50" onClick={() => go('report', false)}>
            Try FixMitra <ChevronRight size={17} />
          </button>
        </div>
      </section>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">The journey</p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">Four steps. One easier experience.</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">How FixMitra works</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {steps.map(({ icon: Icon, number, title, tag, text, color }) => (
          <article key={number} className={`${card} group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-6`}>
            <div className="absolute right-5 top-3 text-5xl font-black tracking-tight text-slate-100 transition group-hover:text-blue-50">{number}</div>
            <div className={`relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg`}>
              <Icon size={22} />
            </div>
            <p className="mt-5 text-[10px] font-extrabold tracking-[0.16em] text-blue-700">{tag}</p>
            <h3 className="mt-1 text-lg font-extrabold text-slate-900">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
          </article>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck size={21} className="mt-0.5 shrink-0 text-amber-700" />
          <div>
            <h3 className="font-bold text-amber-950">Prototype transparency</h3>
            <p className="mt-1 text-sm leading-6 text-amber-900/80">
              FixMitra is a hackathon prototype. Complaints are stored in your browser on this device and are not automatically forwarded to any municipal or government body. Department suggestions are indicative and should be verified. Any official filing must be completed separately through the relevant portal.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <h3 className="font-bold text-slate-900">Ready to make your voice heard?</h3>
          <p className="mt-1 text-sm text-slate-500">Start by describing what's happening in your neighbourhood.</p>
        </div>
        <button className={btnP} onClick={() => go('report', false)}>Report a problem <ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
function SettingsPage({ settings, setSettings, complaints, setComplaints, clearDemo }) {
  const hasDemo = complaints.some((c) => c.demo)

  const toggle = (key, title, description) => (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-100 hover:bg-blue-50/40">
      <span className="min-w-0">
        <span className="block text-sm font-bold text-slate-800">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={settings[key]}
        onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
        className="h-5 w-5 shrink-0 cursor-pointer accent-blue-700"
      />
    </label>
  )

  return (
    <div className="fade-up max-w-3xl">
      <PageHeader title="Settings" subtitle="Make FixMitra feel right for you. Manage your language, voice experience and local data." />

      <section className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#101f4e] via-[#172e68] to-[#244b91] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
            <SettingsIcon size={27} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-200">Your experience</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Personalise FixMitra</h2>
            <p className="mt-1 text-sm text-blue-100">Your preferences are saved on this device.</p>
          </div>
        </div>
      </section>

      <section className={`${card} overflow-hidden`}>
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-blue-700">01 Â· Personal preferences</p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">Profile & language</h2>
          <p className="mt-1 text-sm text-slate-500">Choose how FixMitra addresses and communicates with you.</p>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor="name" className="text-sm font-bold text-slate-700">Display name</label>
            <input
              id="name"
              value={settings.name}
              maxLength={30}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              className={`${field} mt-2`}
              placeholder="Enter your name"
            />
            <p className="mt-1.5 text-xs text-slate-400">This name appears on your dashboard.</p>
          </div>

          <div>
            <p className="text-sm font-bold text-slate-700">Preferred language</p>
            <p className="mt-1 text-xs text-slate-500">Select the language you want to use for conversations.</p>
            <div className="mt-3">
              <LangPicker lang={settings.lang} setLang={(l) => setSettings({ ...settings, lang: l })} />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            {toggle('voice', 'Voice responses', 'Speak questions and summaries aloud when the selected language is available.')}
          </div>
        </div>
      </section>

      <section className={`${card} mt-5 overflow-hidden`}>
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-blue-700">02 Â· Accessibility</p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">Voice experience</h2>
          <p className="mt-1 text-sm text-slate-500">Adjust how FixMitra listens and responds during a conversation.</p>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor="silence" className="text-sm font-bold text-slate-700">Silence timeout</label>
            <p className="mt-1 text-xs leading-5 text-slate-500">How long FixMitra waits after you stop speaking before it treats your answer as finished.</p>
            <select
              id="silence"
              value={settings.silenceSec}
              onChange={(e) => setSettings({ ...settings, silenceSec: Number(e.target.value) })}
              className={`${field} mt-3 max-w-xs`}
            >
              {[3, 4, 5, 6, 8].map((s) => <option key={s} value={s}>{s} seconds{s === 4 ? ' (default)' : ''}</option>)}
            </select>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-5">
            {toggle('autoSend', 'Send my answer after silence', 'When off, FixMitra stops listening and waits for you to press Send. Saving a complaint always needs your confirmation.')}
            {toggle('autoListen', 'Listen again after each question', 'Automatically start the microphone after FixMitra finishes speaking, once you have used the microphone.')}
          </div>
        </div>
      </section>

      <section className={`${card} mt-5 overflow-hidden`}>
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-blue-700">03 Â· Device storage</p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">Local data management</h2>
          <p className="mt-1 text-sm text-slate-500">Manage the complaint records stored in this browser.</p>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-blue-700" />
            <p className="text-xs leading-5 text-blue-900">Your prototype complaint records are stored locally on this device. These actions do not submit or delete any government records.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button className={btnS} disabled={!hasDemo} onClick={clearDemo}>
              Clear demo data
            </button>
            <button className={btnS} onClick={() => setComplaints((p) => [...makeDemo(), ...p.filter((c) => !c.demo)])}>
              Restore demo data
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
              onClick={() => window.confirm('Delete ALL complaints saved on this device?') && setComplaints([])}
            >
              Delete all complaints
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
/* ------------------------------------------------------------------ */
/* App shell                                                           */
/* ------------------------------------------------------------------ */

export default function App() {
  const [complaints, setComplaints] = useStored('fixmitra.complaints.v1', makeDemo)
  const [storedSettings, setStoredSettings] = useStored('fixmitra.settings.v1', DEFAULT_SETTINGS)
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...storedSettings }), [storedSettings]) // old saved settings gain new defaults
  const [page, setPage] = useState('dashboard')
  const [autoStart, setAutoStart] = useState(false)
  const [catFilter, setCatFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [menu, setMenu] = useState(false)

  const sorted = useMemo(() => [...complaints].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [complaints])
  const selected = complaints.find((c) => c.id === selectedId)

  const go = (p, auto = false) => { setPage(p); setAutoStart(auto); setMenu(false); window.scrollTo({ top: 0 }) }
  const setSettings = (next) => setStoredSettings(next)
  const setLang = (l) => setStoredSettings((s) => ({ ...s, lang: l }))
  const clearDemo = () => setComplaints((p) => p.filter((c) => !c.demo))
  const advance = (id) => setComplaints((p) => p.map((c) => {
    const i = STATUSES.indexOf(c.status)
    return c.id === id && i < STATUSES.length - 1 ? { ...c, status: STATUSES[i + 1] } : c
  }))
  const remove = (id) => { setComplaints((p) => p.filter((c) => c.id !== id)); setSelectedId(null) }
  const openCategory = (id) => { setCatFilter(id); go('complaints') }
  const initials = (settings.name || 'C').trim().slice(0, 2).toUpperCase()

  
  const sidebar = (
    <div className="flex h-full flex-col overflow-hidden bg-[#101827] text-white">
      <div className="border-b border-white/[0.07] px-6 py-7">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/30">
            <Mic size={23} strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <p className="text-xl font-extrabold tracking-tight text-white">FixMitra<span className="text-blue-400">.</span></p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Civic intelligence</p>
          </div>
        </div>
      </div>

      <div className="px-5 pb-2 pt-8">
        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
      </div>

      <nav className="flex-1 space-y-2 px-4" aria-label="Main navigation">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = page === id
          return (
            <button
              key={id}
              onClick={() => go(id, false)}
              aria-current={active ? 'page' : undefined}
              className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-300 ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-950/40'
                  : 'text-slate-400 hover:translate-x-1 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-cyan-300" />}
              <Icon size={19} strokeWidth={active ? 2.4 : 1.8} />
              <span>{label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" />}
            </button>
          )
        })}
      </nav>

      <div className="mx-4 mb-4 rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles size={15} className="text-cyan-300" />
          <span className="text-xs font-bold text-blue-100">Community impact</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Every reported issue is a step towards a better neighbourhood.
        </p>
      </div>

      <div className="border-t border-white/[0.07] p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 transition hover:bg-white/[0.09]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-extrabold text-white shadow-lg shadow-blue-900/40">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{settings.name}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Citizen workspace</p>
          </div>
          <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
        </div>
      </div>
    </div>
  )


  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button onClick={() => setMenu(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"><Menu size={22} /></button>
      </header>

      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenu(false)} />
          <div className="fade-up absolute inset-y-0 left-0 w-72 shadow-2xl">
            <button onClick={() => setMenu(false)} aria-label="Close menu" className="absolute right-3 top-5 z-10 rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="px-4 py-6 sm:px-8 sm:py-10 lg:ml-72">
        <div className="mx-auto max-w-6xl">
          {page === 'dashboard' && <Dashboard complaints={sorted} settings={settings} setLang={setLang} go={go} openCategory={openCategory} openComplaint={(c) => setSelectedId(c.id)} clearDemo={clearDemo} />}
          {page === 'report' && <ReportAssistant key={String(autoStart)} lang={settings.lang} setLang={setLang} settings={settings} autoStart={autoStart} onSave={(c) => setComplaints((p) => [c, ...p])} go={go} />}
          {page === 'complaints' && <Complaints complaints={sorted} catFilter={catFilter} setCatFilter={setCatFilter} openComplaint={(c) => setSelectedId(c.id)} go={go} clearDemo={clearDemo} />}
          {page === 'how' && <HowItWorks go={go} />}
          {page === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} complaints={complaints} setComplaints={setComplaints} clearDemo={clearDemo} />}
        </div>
      </main>

      {selected && <DetailModal c={selected} onClose={() => setSelectedId(null)} onAdvance={advance} onDelete={remove} />}
    </div>
  )
}

