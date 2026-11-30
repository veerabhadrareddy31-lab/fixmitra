import { MapPin, ShieldCheck, ShieldAlert, ExternalLink, Volume2, CheckCircle2, Circle } from 'lucide-react'
import { btnS, catLabel, fmtDate } from '../lib/constants'
import { SUBMISSION_LABELS, SUBMISSION_METHODS } from '../lib/authorities'
import { locationString } from '../lib/conversation'

export function LocationCard({ coords }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-blue-900"><MapPin size={18} /> Device location captured</div>
      <p className="mt-2 font-mono text-sm text-slate-900">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</p>
      <p className="text-xs text-slate-500">Accuracy about ±{coords.accuracy} m</p>
      <p className="mt-3 text-sm text-slate-600">
        A readable street address needs reverse geocoding, which this prototype does not do. FixMitra will not guess a street name; you will be asked for a street, area or landmark next.
      </p>
    </div>
  )
}

const REASONS = {
  'category-unclear': 'The type of problem is still unclear, so a department cannot be suggested. A clearer description would help.',
  'city-missing': 'No city was given, so the responsible authority cannot be checked.',
  'city-not-in-directory': 'This city is not in the authority directory yet.',
}

export function AuthorityCard({ res, city }) {
  const verified = res.status === 'verified'
  const e = res.entry
  const Icon = verified ? ShieldCheck : ShieldAlert
  const tone = verified ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900' : 'border-amber-200 bg-amber-50/70 text-amber-900'
  return (
    <div className={`rounded-xl border p-4 ${tone}`}>
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon size={18} /> {verified ? 'Verified authority' : 'Responsible authority not yet verified'}
      </div>
      {res.generic && <p className="mt-2 text-sm"><span className="font-semibold">Likely department type:</span> {res.generic}</p>}
      {verified && (
        <dl className="mt-2 space-y-1 text-sm">
          <div><dt className="inline font-semibold">Authority: </dt><dd className="inline">{e.authorityName}{city ? `, ${e.city}` : ''}</dd></div>
          {e.department && <div><dt className="inline font-semibold">Department: </dt><dd className="inline">{e.department}</dd></div>}
          {e.contact?.phone && <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{e.contact.phone}</dd></div>}
          {e.contact?.email && <div><dt className="inline font-semibold">Email: </dt><dd className="inline">{e.contact.email}</dd></div>}
          <div><dt className="inline font-semibold">Verified on: </dt><dd className="inline">{e.verifiedOn}</dd></div>
          <div><dt className="inline font-semibold">Source: </dt><dd className="inline">{e.sourceRef}</dd></div>
          {e.portalUrl && <a href={e.portalUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold underline">Official complaint portal <ExternalLink size={14} /></a>}
        </dl>
      )}
      {res.status === 'unverified' && (
        <p className="mt-2 text-sm">Candidate authority for {e.city}: <strong>{e.authorityName}</strong>. It has no verification date or source yet, so no portal or contact details are shown.</p>
      )}
      {res.status === 'unknown' && <p className="mt-2 text-sm">{REASONS[res.reason]} The correct department could not yet be verified.</p>}
      <p className="mt-3 text-xs opacity-80">Responsibility depends on the city, locality and jurisdiction. Departments are suggested by issue type only as a starting point.</p>
    </div>
  )
}

export function SubmissionLegend({ method }) {
  const rows = [
    [SUBMISSION_METHODS.LOCAL, 'Saved locally in this prototype'],
    [SUBMISSION_METHODS.PREPARED, 'Prepared for an official portal (only when a verified portal exists; you file it yourself)'],
    [SUBMISSION_METHODS.OFFICIAL, 'Submitted through an authorized official integration (not available in this prototype)'],
  ]
  return (
    <ul className="space-y-2 text-sm">
      {rows.map(([m, label]) => (
        <li key={m} className={`flex items-start gap-2 ${m === method ? 'font-semibold text-blue-800' : 'text-slate-400'}`}>
          {m === method ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <Circle size={16} className="mt-0.5 shrink-0" />}
          {label}
        </li>
      ))}
    </ul>
  )
}

export function ReviewCard({ d, res, method, lang, onSpeak }) {
  const dept = res.status === 'verified'
    ? `${res.entry.authorityName} (verified)`
    : res.generic ? `${res.generic} (not yet verified)` : 'Could not yet be verified'
  const rows = [
    ['Problem', d.text],
    ['Category', catLabel(d.category, lang)],
    ['Started', d.startedAt || '—'],
    ['Location', `${locationString(d)}${d.coords ? ` · GPS ${d.coords.lat.toFixed(5)}, ${d.coords.lng.toFixed(5)}` : ''}`],
    ['Date reported', fmtDate(new Date().toISOString())],
    ['Likely department', dept],
    ['Submission method', SUBMISSION_LABELS[method]],
  ]
  return (
    <div>
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 p-4 text-sm sm:grid-cols-3"><dt className="font-semibold text-slate-500">{k}</dt><dd className="text-slate-900 sm:col-span-2">{v}</dd></div>
        ))}
      </div>
      <div className="mt-4 rounded-xl bg-slate-50 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Submission method</p>
        <SubmissionLegend method={method} />
      </div>
      <button onClick={onSpeak} className={`${btnS} mt-4`}><Volume2 size={16} /> Read summary aloud</button>
    </div>
  )
}
