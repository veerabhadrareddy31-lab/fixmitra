import { catLabel, fmtDate } from './constants'

export const EMPTY_DATA = {
  text: '', category: 'other', catOk: false, clarifyTries: 0,
  startedAt: '', placeHint: '', hintAsked: false,
  locMode: '', coords: null, gpsConfirmed: false, area: '', city: '', authorityShown: false,
}

// Stages in which the user answers by voice or text.
export const LISTEN_STAGES = new Set(['problem', 'catConfirm', 'catClarify', 'started', 'placeHint', 'locText', 'city'])

export const STAGE_TRACK = ['Problem', 'Category', 'Timing', 'Location', 'Authority', 'Review']
export const STAGE_INDEX = {
  problem: 0, catConfirm: 1, catClarify: 1, started: 2, placeHint: 3, locChoice: 3, gpsConsent: 3, gpsConfirm: 3,
  locText: 3, locManual: 3, city: 3, authority: 4, summary: 5, done: 5,
}

export const SPEECH_ERRORS = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings, or type your answer instead.',
  'service-not-allowed': 'Speech recognition is blocked for this site. Please type your answer instead.',
  'audio-capture': 'No microphone was found. Connect one, or type your answer instead.',
  network: 'Speech recognition needs an internet connection in this browser. Please type your answer instead.',
  'language-not-supported': 'This browser does not support voice input for the selected language. Please type instead.',
  unstable: 'Voice input kept stopping unexpectedly, so it was switched off. Tap the microphone to retry, or type instead.',
  unsupported: 'Voice input is not supported in this browser. Try Chrome or Edge, or type your answer below.',
}

/* ------------------------------ Prompts ------------------------------ */

const PROMPTS = {
  'en-IN': {
    greet: 'Hello, I am FixMitra. Please tell me about the civic problem you see. Take your time, you can pause while you speak.',
    askMore: 'Could you tell me a little more about the problem?',
    confirmCat: (c) => `This sounds like ${c}. Is that right? Say yes, or choose the correct category.`,
    clarifyCat: 'I could not tell what type of problem this is. Please choose a category, or describe it in a few more words.',
    clarifyStill: 'I am still not sure. Please choose a category below, or choose Other Civic Issues.',
    started: 'Since when has this problem been happening?',
    locationAsk: 'Where is the problem? Choose how you would like to tell me.',
    gpsConsent: 'Use your current location only if the problem is right where you are now. Tap Allow location access to continue.',
    gpsConfirm: 'I have your device coordinates. Is this where the problem is?',
    localityAsk: 'Please tell me the street, area or landmark closest to the problem.',
    localityAskGps: 'I have your coordinates, but I cannot turn them into a street name here. Please tell me the nearby street, area or landmark.',
    manualAsk: 'Please type the street, locality or landmark of the problem.',
    placeHint: (h) => `You mentioned ${h}. Is that where the problem is?`,
    cityAsk: 'Which city or town is this in?',
    authVerified: (n) => `The verified authority for this issue is ${n}.`,
    authUnverified: (d) => `The likely department is ${d}, but I could not yet verify the correct authority for this place.`,
    authUnknown: 'I could not yet verify the correct department for this issue. I may need a clearer description or the city.',
    summaryIntro: 'Here is your complaint summary. Nothing is saved until you confirm.',
    saved: (id) => `Your complaint ${id} is saved on this device only. It has not been sent to any government authority.`,
    savedPrepared: (id) => `Your complaint ${id} is prepared for the official portal. It has not been submitted yet. Please file it there yourself.`,
  },
  'te-IN': {
    greet: 'నమస్కారం, నేను ఫిక్స్‌మిత్ర. మీరు చూసిన సమస్య గురించి చెప్పండి. నిదానంగా చెప్పండి, మధ్యలో ఆగవచ్చు.',
    askMore: 'సమస్య గురించి కొంచెం ఎక్కువగా చెప్పగలరా?',
    confirmCat: (c) => `ఇది ${c} గురించి అనిపిస్తోంది. సరైనదేనా? అవును అనండి, లేదా సరైన వర్గాన్ని ఎంచుకోండి.`,
    clarifyCat: 'ఇది ఏ రకమైన సమస్యో నాకు అర్థం కాలేదు. దయచేసి ఒక వర్గాన్ని ఎంచుకోండి లేదా కొంచెం ఎక్కువ వివరించండి.',
    clarifyStill: 'నాకు ఇంకా స్పష్టత లేదు. దయచేసి కింద ఒక వర్గాన్ని ఎంచుకోండి.',
    started: 'ఈ సమస్య ఎప్పటి నుండి ఉంది?',
    locationAsk: 'సమస్య ఎక్కడ ఉంది? ఎలా చెప్పాలో ఎంచుకోండి.',
    gpsConsent: 'సమస్య మీరు ఇప్పుడు ఉన్న చోటే ఉంటే మాత్రమే ప్రస్తుత లొకేషన్ ఉపయోగించండి. కొనసాగించడానికి అనుమతి ఇవ్వండి.',
    gpsConfirm: 'మీ పరికర కోఆర్డినేట్లు వచ్చాయి. సమస్య ఇక్కడేనా?',
    localityAsk: 'సమస్యకు దగ్గరలోని వీధి, ప్రాంతం లేదా గుర్తును చెప్పండి.',
    localityAskGps: 'మీ కోఆర్డినేట్లు ఉన్నాయి, కానీ వాటిని ఇక్కడ వీధి పేరుగా మార్చలేను. దగ్గరలోని వీధి, ప్రాంతం లేదా గుర్తును చెప్పండి.',
    manualAsk: 'దయచేసి సమస్య ఉన్న వీధి, ప్రాంతం లేదా గుర్తును టైప్ చేయండి.',
    cityAsk: 'ఇది ఏ నగరం లేదా పట్టణంలో ఉంది?',
    authVerified: (n) => `ఈ సమస్యకు ధృవీకరించిన అధికారి: ${n}.`,
    authUnverified: (d) => `సంభావ్య విభాగం ${d}. కానీ ఈ ప్రాంతానికి సరైన అధికారిని ఇంకా ధృవీకరించలేదు.`,
    authUnknown: 'ఈ సమస్యకు సరైన విభాగాన్ని ఇంకా ధృవీకరించలేకపోయాను. స్పష్టమైన వివరణ లేదా నగరం అవసరం కావచ్చు.',
    summaryIntro: 'ఇది మీ ఫిర్యాదు సారాంశం. మీరు నిర్ధారించే వరకు ఏదీ సేవ్ కాదు.',
    saved: (id) => `మీ ఫిర్యాదు ${id} ఈ పరికరంలో మాత్రమే సేవ్ అయింది. ఇది ఏ ప్రభుత్వ అధికారికీ పంపబడలేదు.`,
  },
  'hi-IN': {
    greet: 'नमस्ते, मैं फिक्समित्र हूँ। आपको जो नागरिक समस्या दिख रही है, कृपया बताइए। आराम से बोलिए, बीच में रुक सकते हैं।',
    askMore: 'क्या आप समस्या के बारे में थोड़ा और बता सकते हैं?',
    confirmCat: (c) => `यह ${c} की समस्या लगती है। क्या यह सही है? हाँ कहिए, या सही श्रेणी चुनिए।`,
    clarifyCat: 'मैं समझ नहीं पाया कि यह किस प्रकार की समस्या है। कृपया श्रेणी चुनिए या थोड़ा और बताइए।',
    clarifyStill: 'मुझे अब भी स्पष्ट नहीं है। कृपया नीचे से श्रेणी चुनिए।',
    started: 'यह समस्या कब से है?',
    locationAsk: 'समस्या कहाँ है? बताने का तरीका चुनिए।',
    gpsConsent: 'अपना मौजूदा स्थान तभी उपयोग करें जब समस्या ठीक वहीं हो जहाँ आप हैं। आगे बढ़ने के लिए अनुमति दीजिए।',
    gpsConfirm: 'मुझे आपके डिवाइस के निर्देशांक मिल गए हैं। क्या समस्या यहीं है?',
    localityAsk: 'कृपया समस्या के सबसे पास की गली, इलाका या पहचान स्थल बताइए।',
    localityAskGps: 'निर्देशांक मेरे पास हैं, पर मैं उन्हें यहाँ सड़क के नाम में नहीं बदल सकता। कृपया पास की गली, इलाका या पहचान स्थल बताइए।',
    manualAsk: 'कृपया समस्या की गली, इलाका या पहचान स्थल टाइप कीजिए।',
    cityAsk: 'यह किस शहर या कस्बे में है?',
    authVerified: (n) => `इस समस्या के लिए सत्यापित प्राधिकरण ${n} है।`,
    authUnverified: (d) => `संभावित विभाग ${d} है, लेकिन इस स्थान के लिए सही प्राधिकरण अभी सत्यापित नहीं हुआ है।`,
    authUnknown: 'इस समस्या के लिए सही विभाग अभी सत्यापित नहीं हो पाया। मुझे स्पष्ट विवरण या शहर की जरूरत हो सकती है।',
    summaryIntro: 'यह आपकी शिकायत का सार है। आपके पुष्टि करने तक कुछ भी सहेजा नहीं जाएगा।',
    saved: (id) => `आपकी शिकायत ${id} केवल इस डिवाइस पर सहेजी गई है। इसे किसी सरकारी प्राधिकरण को नहीं भेजा गया है।`,
  },
}

export const prompts = (lang) => ({ ...PROMPTS['en-IN'], ...(PROMPTS[lang] || {}) })

const LABELS = {
  'en-IN': { problem: 'Problem', category: 'Category', location: 'Location', date: 'Date reported', dept: 'Likely department', method: 'Submission', notVerified: 'not verified', local: 'saved on this device only, not sent to any authority', prepared: 'prepared for the official portal, not submitted', none: 'could not yet be verified' },
  'te-IN': { problem: 'సమస్య', category: 'వర్గం', location: 'ప్రాంతం', date: 'నివేదించిన తేదీ', dept: 'సంభావ్య విభాగం', method: 'సమర్పణ', notVerified: 'ధృవీకరించలేదు', local: 'ఈ పరికరంలో మాత్రమే సేవ్ అవుతుంది, ఏ అధికారికీ పంపబడదు', prepared: 'అధికారిక పోర్టల్ కోసం సిద్ధం, ఇంకా సమర్పించలేదు', none: 'ఇంకా ధృవీకరించలేదు' },
  'hi-IN': { problem: 'समस्या', category: 'श्रेणी', location: 'स्थान', date: 'रिपोर्ट की तारीख', dept: 'संभावित विभाग', method: 'जमा करने का तरीका', notVerified: 'सत्यापित नहीं', local: 'केवल इस डिवाइस पर सहेजी जाएगी, किसी प्राधिकरण को नहीं भेजी जाएगी', prepared: 'आधिकारिक पोर्टल के लिए तैयार, अभी जमा नहीं', none: 'अभी सत्यापित नहीं हो पाया' },
}

export const locationString = (d) => [d.area, d.city].filter(Boolean).join(', ')

export function authorityLine(p, res) {
  if (res.status === 'verified') return p.authVerified(res.entry.authorityName)
  if (res.generic) return p.authUnverified(res.generic)
  return p.authUnknown
}

export function summarySpeech(lang, d, res, method) {
  const l = LABELS[lang] || LABELS['en-IN']
  const dept = res.status === 'verified' ? res.entry.authorityName : res.generic ? `${res.generic} (${l.notVerified})` : l.none
  const how = method === 'prepared_for_portal' ? l.prepared : l.local
  return `${l.problem}: ${d.text}. ${l.category}: ${catLabel(d.category, lang)}. ${l.location}: ${locationString(d)}. ${l.date}: ${fmtDate(new Date().toISOString())}. ${l.dept}: ${dept}. ${l.method}: ${how}.`
}

/* ------------------------- Understanding helpers ------------------------- */

const YES = ['yes', 'yeah', 'yep', 'correct', 'right', 'ok', 'okay', 'sure', 'continue', 'అవును', 'సరే', 'సరైనది', 'हाँ', 'हां', 'सही', 'ठीक']
const NO = ['no', 'nope', 'wrong', 'not right', 'not correct', 'కాదు', 'లేదు', 'వద్దు', 'नहीं', 'गलत']
const SKIP = ['skip', 'not sure', 'no idea', "don't know", 'dont know', 'తెలియదు', 'पता नहीं']

const hit = (text, list) => {
  const s = text.toLowerCase()
  return list.some((w) => (/^[a-z' ]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(s) : s.includes(w)))
}
export const isNo = (t) => hit(t, NO)
export const isYes = (t) => !isNo(t) && hit(t, YES)
export const isSkip = (t) => hit(t, SKIP)

const STARTED_RE = {
  'en-IN': /(since [^.,;]+|for (?:the )?(?:last |past )?\w+ (?:hours?|days?|weeks?|months?)|yesterday|last (?:night|week|month)|\d+ (?:days?|weeks?|months?) ago)/i,
  'te-IN': /((?:\d+|[౦-౯]+)\s*(?:రోజులు|రోజుల|వారాలు|నెలలు)[^.,;]*|నిన్న[^.,;]*|వారం[^.,;]*|నెల[^.,;]*)/,
  'hi-IN': /((?:\d+)\s*(?:दिन|हफ्त|महीन)[^.,;]*|कल से[^.,;]*|कल[^.,;]*)/,
}
export function extractStarted(text, lang) {
  const m = text.match(STARTED_RE[lang] || STARTED_RE['en-IN'])
  return m ? m[1].trim().slice(0, 100) : ''
}

const PLACE_RE = /\b(?:near|opposite|beside|behind|next to|in front of|at)\s+((?:the\s+)?[A-Za-z0-9][A-Za-z0-9 .'-]{2,40}?)(?=\s+(?:since|for|and|from|but|because|is|are|has|have|was|were)\b|[,.;!?]|$)/i
const PLACE_NOISE = /^(?:the\s+)?(?:night|morning|evening|moment|present|least|all|home|work|times?|once|first|last)$/i
export function extractPlace(text) {
  const m = text.match(PLACE_RE)
  if (!m) return ''
  const hint = m[1].trim()
  return PLACE_NOISE.test(hint) ? '' : hint
}

export function nextStage(d) {
  if (!d.text) return 'problem'
  if (!d.catOk) return d.category === 'other' ? 'catClarify' : 'catConfirm'
  if (!d.startedAt) return 'started'
  if (!d.area) {
    if (d.placeHint && !d.hintAsked) return 'placeHint'
    if (!d.locMode) return 'locChoice'
    if (d.locMode === 'gps') {
      if (!d.coords) return 'gpsConsent'
      if (!d.gpsConfirmed) return 'gpsConfirm'
      return 'locText'
    }
    if (d.locMode === 'manual') return 'locManual'
    return 'locText'
  }
  if (!d.city) return 'city'
  if (!d.authorityShown) return 'authority'
  return 'summary'
}
