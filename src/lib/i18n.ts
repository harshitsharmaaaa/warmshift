export type Lang = "en" | "hi";

const dict: Record<string, { en: string; hi: string }> = {
  tagline: { en: "Every shift deserves a safer start.", hi: "हर शिफ्ट की सुरक्षित शुरुआत।" },
  navDashboard: { en: "Dashboard", hi: "डैशबोर्ड" },
  navPlan: { en: "Plan shift", hi: "शिफ़्ट बनाएँ" },
  navCheckins: { en: "Check-ins", hi: "चेक-इन" },
  navAlerts: { en: "Alerts", hi: "अलर्ट" },
  goodMorning: { en: "Good morning", hi: "शुभ प्रभात" },
  goodAfternoon: { en: "Good afternoon", hi: "नमस्कार (दोपहर)" },
  goodEvening: { en: "Good evening", hi: "शुभ संध्या" },
  goodNight: { en: "Hello", hi: "नमस्कार" },
  currentWeather: { en: "Current weather", hi: "वर्तमान मौसम" },
  feelsLike: { en: "Feels like", hi: "महसूस तापमान" },
  humidity: { en: "Humidity", hi: "नमी" },
  wind: { en: "Wind", hi: "हवा" },
  precipitation: { en: "Precipitation", hi: "बारिश" },
  updatedAt: { en: "Forecast retrieved", hi: "पूर्वानुमान प्राप्त किया" },
  liveSource: { en: "Live · Open-Meteo", hi: "लाइव · Open-Meteo" },
  upcomingShift: { en: "Your shift", hi: "आपकी शिफ़्ट" },
  startShift: { en: "Start shift", hi: "शिफ़्ट शुरू करें" },
  shiftActive: { en: "Shift in progress", hi: "शिफ़्ट चल रही है" },
  noShiftYet: { en: "No shift planned yet", hi: "अभी कोई शिफ़्ट नहीं बनी है" },
  planShiftCta: { en: "Plan your first shift", hi: "अपनी पहली शिफ़्ट बनाएँ" },
  planningSignal: { en: "Cold-weather planning signal", hi: "ठंड की तैयारी का संकेत" },
  whyThis: { en: "Why this level?", hi: "यह स्तर क्यों?" },
  coldestHour: { en: "Coldest hour in shift", hi: "शिफ़्ट का सबसे ठंडा समय" },
  highestRiskHour: { en: "Highest-risk hour", hi: "सबसे ज़्यादा जोखिम वाला समय" },
  overnightHours: { en: "Overnight / early hours", hi: "रात / सुबह के घंटे" },
  preparationChecklist: { en: "Preparation checklist", hi: "तैयारी की सूची" },
  nextCheckin: { en: "Next buddy check-in", hi: "अगला साथी चेक-इन" },
  recentAlerts: { en: "Recent alerts", hi: "हाल के अलर्ट" },
  seeTimeline: { en: "See hourly timeline", hi: "घंटेवार टाइमलाइन देखें" },
  planTitle: { en: "Plan a shift", hi: "शिफ़्ट की योजना बनाएँ" },
  planSubtitle: {
    en: "Tell us where and when you work. We turn the live forecast into a cold-weather plan.",
    hi: "बताएँ आप कहाँ और कब काम करेंगे। हम लाइव पूर्वानुमान को ठंड-तैयारी योजना में बदल देंगे।",
  },
  searchLocation: { en: "Search city or area", hi: "शहर या क्षेत्र खोजें" },
  location: { en: "Location", hi: "स्थान" },
  occupation: { en: "Occupation", hi: "काम" },
  workerName: { en: "Your name", hi: "आपका नाम" },
  buddyName: { en: "Buddy's first name", hi: "साथी का पहला नाम" },
  buddyHint: { en: "First name only. This person sees in-app alerts if a check-in is missed.", hi: "केवल पहला नाम। चेक-इन छूटने पर इस व्यक्ति को ऐप में अलर्ट दिखेगा।" },
  shiftDate: { en: "Shift date", hi: "शिफ़्ट की तारीख" },
  startTime: { en: "Start time", hi: "शुरू होने का समय" },
  endTime: { en: "End time", hi: "समाप्ति का समय" },
  checkinInterval: { en: "Check-in every", hi: "चेक-इन अंतराल" },
  minutes: { en: "minutes", hi: "मिनट" },
  createShift: { en: "Create shift & build plan", hi: "शिफ़्ट बनाएँ और प्लान देखें" },
  creating: { en: "Building your plan…", hi: "आपका प्लान बन रहा है…" },
  timelineTitle: { en: "Your shift timeline", hi: "आपकी शिफ़्ट टाइमलाइन" },
  timelineSubtitle: {
    en: "Hour by hour: expected cold, planning risk and when to check in with your buddy.",
    hi: "हर घंटा: अपेक्षित ठंड, तैयारी का जोखिम और साथी से चेक-इन का समय।",
  },
  checkinWith: { en: "Check-in", hi: "चेक-इन" },
  completeCheckin: { en: "I'm OK — confirm check-in", hi: "मैं ठीक हूँ — चेक-इन करें" },
  completed: { en: "Completed", hi: "पूरा" },
  stScheduled: { en: "Scheduled", hi: "निर्धारित" },
  stDue: { en: "Due now", hi: "समय हो गया" },
  stCompleted: { en: "Completed", hi: "पूरा" },
  stOverdue: { en: "Overdue", hi: "समय निकल गया" },
  simulateOverdue: { en: "Simulate a missed check-in", hi: "छूटे हुए चेक-इन का डेमो" },
  simulateHint: {
    en: "Creates a check-in that is already overdue and triggers the in-app buddy alert immediately — no waiting.",
    hi: "एक ऐसा चेक-इन बनाता है जिसका समय निकल चुका है और तुरंत ऐप-अलर्ट चालू करता है — इंतज़ार नहीं करना पड़ता।",
  },
  resetDemo: { en: "Reset demo data", hi: "डेमो डेटा रीसेट करें" },
  confirmReset: { en: "Tap again to confirm reset", hi: "रीसेट पक्का करने के लिए फिर दबाएँ" },
  inAppOnly: {
    en: "Buddy escalation is in-app only in this version. No SMS, WhatsApp or email is sent.",
    hi: "इस संस्करण में साथी को अलर्ट केवल ऐप के अंदर दिखता है। कोई SMS, WhatsApp या ईमेल नहीं भेजा जाता।",
  },
  howEscalation: { en: "How buddy alerts work", hi: "साथी अलर्ट कैसे काम करता है" },
  howEscalationText: {
    en: "At each check-in time you confirm you're OK. If a check-in is missed beyond a 15-minute grace period, WarmShift marks it overdue and posts an alert here for your buddy to follow up.",
    hi: "हर चेक-इन समय पर आप पुष्टि करते हैं कि आप ठीक हैं। अगर चेक-इन 15 मिनट की छूट अवधि से ज़्यादा छूट जाए, तो WarmShift उसे देर से (overdue) चिह्नित करके यहाँ आपके साथी के लिए अलर्ट डालता है।",
  },
  noNotifications: { en: "No alerts yet. Missed check-ins will appear here.", hi: "अभी कोई अलर्ट नहीं। छूटे हुए चेक-इन यहाँ दिखेंगे।" },
  noCheckins: { en: "No check-ins for this shift yet.", hi: "इस शिफ़्ट के लिए अभी कोई चेक-इन नहीं है।" },
  dueAt: { en: "Due", hi: "समय" },
  confirmedAt: { en: "Confirmed", hi: "पुष्टि हुई" },
  refresh: { en: "Refresh", hi: "रिफ़्रेश करें" },
  retry: { en: "Retry", hi: "फिर कोशिश करें" },
  loading: { en: "Loading WarmShift…", hi: "WarmShift लोड हो रहा है…" },
  backendDown: {
    en: "The local backend is not responding. Start the full stack with `pnpm dev`.",
    hi: "स्थानीय बैकएंड जवाब नहीं दे रहा। पूरा सेटअप `pnpm dev` से शुरू करें।",
  },
  dashboardIntro: {
    en: "A cold-weather plan for your shift — built from the live forecast, hour by hour.",
    hi: "आपकी शिफ़्ट के लिए ठंड-तैयारी योजना — लाइव पूर्वानुमान से, हर घंटे के हिसाब से।",
  },
  shiftCreated: { en: "Shift created. Your timeline is below.", hi: "शिफ़्ट बन गई। आपकी टाइमलाइन नीचे है।" },
  checkinDone: { en: "Check-in confirmed. Stay safe out there.", hi: "चेक-इन पूरा हो गया। सुरक्षित रहें।" },
  overdueDemoDone: { en: "Overdue check-in created and escalated. See Alerts.", hi: "देर वाला चेक-इन बनकर अलर्ट भेज दिया गया। अलर्ट देखें।" },
  demoResetDone: { en: "Demo reset to the Jaipur morning-shift scenario.", hi: "डेमो जयपुर सुबह की शिफ़्ट वाले हालात पर रीसेट हो गया।" },
  shiftStarted: { en: "Shift started. Check-ins are now live.", hi: "शिफ़्ट शुरू हो गई। चेक-इन अब सक्रिय हैं।" },
  endBeforeStart: { en: "End time must be after start time.", hi: "समाप्ति का समय शुरू से बाद होना चाहिए।" },
  planDisclaimer: {
    en: "Planning indicator only — not an official IMD warning or medical assessment.",
    hi: "यह केवल तैयारी का संकेत है — आधिकारिक IMD चेतावनी या चिकित्सा सलाह नहीं।",
  },
  demoMode: { en: "Local demo · AWS SAM + DynamoDB Local", hi: "स्थानीय डेमो · AWS SAM + DynamoDB Local" },
  chooseShift: { en: "Shift", hi: "शिफ़्ट" },
  buddy: { en: "Buddy", hi: "साथी" },
};

const reasons: Record<string, { en: string; hi: string }> = {
  very_cold_feels_like: { en: "Feels-like temperature is very low", hi: "महसूस तापमान बहुत कम है" },
  cold_feels_like: { en: "Feels-like temperature is low", hi: "महसूस तापमान कम है" },
  strong_wind: { en: "Strong wind increases heat loss", hi: "तेज़ हवा से ठंड ज़्यादा लगती है" },
  breezy: { en: "Breezy conditions", hi: "हवादार मौसम है" },
  rain_expected: { en: "Rain expected — wet clothing gets cold fast", hi: "बारिश की उम्मीद है — गीले कपड़ों में ठंड जल्दी लगती है" },
  light_rain_possible: { en: "Light rain possible", hi: "हल्की बारिश संभव है" },
  overnight_hours: { en: "Overnight / early-morning hours", hi: "रात या सुबह जल्दी के घंटे" },
  long_exposure: { en: "Long shift — many hours exposed", hi: "लंबी शिफ़्ट — कई घंटे ठंड में रहना होगा" },
};

const recommendations: Record<string, { en: string; hi: string }> = {
  insulating_layers: { en: "Wear insulating layers you can add or remove through the shift.", hi: "परतदार गर्म कपड़े पहनें जिन्हें ज़रूरत पर उतारा या पहना जा सके।" },
  wind_resistant_layers: { en: "Choose wind-resistant outer layers — wind cuts through thin clothing.", hi: "हवा-रोधी बाहरी कपड़े चुनें — हवा पतले कपड़ों को आसानी से भेदती है।" },
  keep_clothing_dry: { en: "Keep clothing as dry as possible; carry a dry spare layer if you can.", hi: "कपड़े सूखे रखने की कोशिश करें; हो सके तो एक सूखी अतिरिक्त परत साथ रखें।" },
  hand_head_protection: { en: "Use suitable hand and head protection (gloves, cap or muffler).", hi: "हाथ और सिर की सुरक्षा के लिए दस्ताने, टोपी या मफ़लर का उपयोग करें।" },
  warmup_breaks: { en: "Plan short warm-up breaks in shelter during the coldest hours.", hi: "सबसे ठंडे घंटों में सुरक्षित जगह पर थोड़ी देर गर्माहट के लिए रुकें।" },
  sheltered_break_spot: { en: "Identify a sheltered or indoor spot for warm-up breaks before you start.", hi: "शुरू करने से पहले गर्माहट के लिए कोई आड़ वाली या अंदरूनी जगह पहचान लें।" },
  check_official_warnings: { en: "Check official weather warnings (such as IMD) before and during the shift.", hi: "शिफ़्ट से पहले और दौरान आधिकारिक मौसम चेतावनियाँ (जैसे IMD) देखें।" },
  reflective_visibility: { en: "Use reflective items or a light so vehicles can see you in low light.", hi: "कम रोशनी में वाहन आपको देख सकें, इसके लिए रिफ़्लेक्टिव चीज़ या लाइट का उपयोग करें।" },
  hot_drink_and_food: { en: "Carry a warm drink and food to keep energy up during the shift.", hi: "ऊर्जा बनाए रखने के लिए गर्म पेय और खाना साथ रखें।" },
};

export const bands: Record<string, { en: string; hi: string }> = {
  Low: { en: "Low", hi: "कम" },
  Watch: { en: "Watch", hi: "ध्यान दें" },
  Elevated: { en: "Elevated", hi: "बढ़ा हुआ" },
  High: { en: "High", hi: "उच्च" },
};

export const occupations: { en: string; hi: string }[] = [
  { en: "Delivery rider", hi: "डिलीवरी राइडर" },
  { en: "Security guard", hi: "सुरक्षा गार्ड" },
  { en: "Street vendor", hi: "रेहड़ी-पटरी विक्रेता" },
  { en: "Construction worker", hi: "निर्माण मज़दूर" },
  { en: "Traffic / civic worker", hi: "ट्रैफ़िक / नगर कर्मचारी" },
  { en: "Other outdoor work", hi: "अन्य बाहरी काम" },
];

export function t(lang: Lang, key: string): string {
  return dict[key]?.[lang] ?? dict[key]?.en ?? key;
}

export function reasonText(lang: Lang, code: string): string {
  return reasons[code]?.[lang] ?? code;
}

export function recommendationText(lang: Lang, code: string, fallback: string): string {
  return recommendations[code]?.[lang] ?? fallback;
}

export function bandText(lang: Lang, band: string): string {
  return bands[band]?.[lang] ?? band;
}

export function weatherCodeText(lang: Lang, code: number): string {
  if (code === 0) return lang === "hi" ? "साफ़ मौसम" : "Clear";
  if (code <= 2) return lang === "hi" ? "मुख्यतः साफ़" : "Mainly clear";
  if (code === 3) return lang === "hi" ? "बादल छाए हुए" : "Overcast";
  if (code === 45 || code === 48) return lang === "hi" ? "कोहरा" : "Fog";
  if (code >= 51 && code <= 57) return lang === "hi" ? "हल्की बूंदाबांदी" : "Drizzle";
  if (code >= 61 && code <= 65) return lang === "hi" ? "बारिश" : "Rain";
  if (code >= 71 && code <= 77) return lang === "hi" ? "बर्फ़बारी" : "Snow";
  if (code >= 80 && code <= 82) return lang === "hi" ? "झमाझम बारिश" : "Rain showers";
  if (code >= 95) return lang === "hi" ? "आंधी-तूफ़ान" : "Thunderstorm";
  return lang === "hi" ? "बदली" : "Changeable";
}
