"use client"

import { useState, useRef, useEffect } from "react"
import { Camera, Send, ImagePlus, MapPin, Mic, CheckCircle2, XCircle, ChevronDown, MicOff, X, Navigation } from "lucide-react"
import { cn } from "@/lib/utils"

type SocraticAnswer = "blocked" | "heavy_rain" | null
type Language = "sg" | "id" | "th" | "my"

interface ChatMessage {
  id: string
  type: "user" | "agent" | "image" | "socratic" | "typing" | "location-card"
  content?: string
  imageUrl?: string
  socraticAnswer?: SocraticAnswer
  locationData?: { name: string; coords: string; district: string }
}

const LANG_META: Record<Language, { flag: string; name: string; locale: string }> = {
  sg: { flag: "🇸🇬", name: "Singapore", locale: "en" },
  my: { flag: "🇲🇾", name: "Malaysia", locale: "ms" },
  id: { flag: "🇮🇩", name: "Indonesia", locale: "id" },
  th: { flag: "🇹🇭", name: "Thailand", locale: "th" },
}

const AGENT_GREETINGS: Record<Language, string> = {
  sg: "Salam! I am the BanjirAlert AI Agent. Please share a photo or description of the flood situation in your area.",
  my: "Salam! Saya BanjirAlert AI Agent. Sila kongsikan gambar atau penerangan situasi banjir di kawasan anda.",
  id: "Salam! Saya BanjirAlert AI Agent. Silakan bagikan foto atau deskripsi situasi banjir di area Anda.",
  th: "สวัสดี! ฉันคือ BanjirAlert AI Agent กรุณาแชร์รูปภาพหรือคำอธิบายสถานการณ์น้ำท่วมในพื้นที่ของคุณ",
}

const SOCRATIC_PROMPTS: Record<Language, string> = {
  sg: "Our sensors show low rainfall in your area. Is this a localized drainage blockage?",
  my: "Penderia kami menunjukkan hujan rendah di kawasan anda. Adakah ini masalah longkang tersumbat?",
  id: "Sensor kami menunjukkan curah hujan rendah di area Anda. Apakah ini masalah saluran drainase yang tersumbat?",
  th: "เซ็นเซอร์ของเราแสดงว่าฝนตกน้อยในพื้นที่ของคุณ นี่คือปัญหาท่อระบายน้ำอุดตันหรือไม่?",
}

const DISPATCH_CONFIRMS: Record<Language, (answer: "blocked" | "heavy_rain") => string> = {
  sg: (a) => a === "blocked"
    ? "Understood. Logging as localized drainage blockage. Notifying the Ketua RT and scheduling maintenance crew dispatch."
    : "Understood. Logging as heavy rainfall event. Cross-referencing BMKG sensor data and alerting Command Center.",
  my: (a) => a === "blocked"
    ? "Baik. Merekodkan sebagai penyumbatan saliran tempatan. Memberitahu Ketua RT dan menjadualkan pasukan penyelenggaraan."
    : "Baik. Merekodkan sebagai kejadian hujan lebat. Menyemak data penderia BMKG dan memaklumkan Pusat Kawalan.",
  id: (a) => a === "blocked"
    ? "Baik. Mencatat sebagai penyumbatan drainase lokal. Memberitahu Ketua RT dan menjadwalkan pengiriman tim pemeliharaan."
    : "Baik. Mencatat sebagai kejadian hujan deras. Merujuk silang data sensor BMKG dan memberi peringatan Pusat Komando.",
  th: (a) => a === "blocked"
    ? "เข้าใจแล้ว บันทึกเป็นท่อระบายน้ำอุดตันในพื้นที่ แจ้งผู้นำชุมชนและกำหนดเวลาส่งทีมซ่อมบำรุง"
    : "เข้าใจแล้ว บันทึกเป็นเหตุการณ์ฝนตกหนัก ตรวจสอบข้อมูลเซ็นเซอร์ BMKG และแจ้งเตือนศูนย์บัญชาการ",
}

const SAMPLE_LOCATIONS: Record<Language, { name: string; coords: string; district: string }> = {
  sg: { name: "Jalan Ampang", coords: "3.1478° N, 101.7171° E", district: "Ampang, KL" },
  my: { name: "Jalan Klang Lama", coords: "3.0833° N, 101.6597° E", district: "Petaling Jaya, Selangor" },
  id: { name: "Jl. Sudirman", coords: "6.2088° S, 106.8456° E", district: "Jakarta Pusat, DKI Jakarta" },
  th: { name: "Thanon Sukhumvit", coords: "13.7369° N, 100.5600° E", district: "Khlong Toei, Bangkok" },
}

const PLACEHOLDERS: Record<Language, string> = {
  sg: "Describe the flood...",
  my: "Terangkan banjir...",
  id: "Ceritakan banjir...",
  th: "อธิบายสถานการณ์น้ำท่วม...",
}

const PERCEPTION_REPLIES: Record<Language, string> = {
  sg: "Perception Agent has analyzed the image. Water depth ~0.5m detected near vehicles.",
  my: "Ejen Persepsi telah menganalisis gambar. Kedalaman air ~0.5m dikesan berhampiran kenderaan.",
  id: "Agen Persepsi telah menganalisis gambar. Kedalaman air ~0.5m terdeteksi di dekat kendaraan.",
  th: "ตัวแทนการรับรู้ได้วิเคราะห์ภาพแล้ว ตรวจพบความลึกของน้ำ ~0.5 เมตรใกล้ยานพาหนะ",
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-white"
        style={{ background: "var(--brand-blue-dark)" }}
      >
        AI
      </div>
      <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-card border border-border flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full inline-block"
            style={{
              background: "var(--muted-foreground)",
              animation: `bounce 1.2s ${i * 0.2}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export function ReporterScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "1", type: "agent", content: AGENT_GREETINGS["sg"] },
  ])
  const [inputText, setInputText] = useState("")
  const [showPerception, setShowPerception] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [socraticAnswered, setSocraticAnswered] = useState<SocraticAnswer>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("sg")
  const [showLanguageMenu, setShowLanguageMenu] = useState(false)
  const [askedInitialQuestion, setAskedInitialQuestion] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [locationDetected, setLocationDetected] = useState(false)
  const [isDetectingLocation, setIsDetectingLocation] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [reportSubmitted, setReportSubmitted] = useState(false)

  const fileRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const recordingInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  // Accumulate user messages so the backend gets the full description
  const userTextRef = useRef<string>("")

  const scrollToBottom = () => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100)
  }

  // When language changes, reset chat to that language's greeting
  const handleLanguageChange = (lang: Language) => {
    setSelectedLanguage(lang)
    setShowLanguageMenu(false)
    setMessages([{ id: Date.now().toString(), type: "agent", content: AGENT_GREETINGS[lang] }])
    setAskedInitialQuestion(false)
    setSocraticAnswered(null)
    setShowPerception(false)
    setReportSubmitted(false)
    userTextRef.current = ""
  }

  // Submit a completed report to the backend
  const submitReport = async (
    cause: "drainage" | "rainfall" | "unknown",
    depthMeters: number,
  ) => {
    const loc = locationDetected ? SAMPLE_LOCATIONS[selectedLanguage] : null
    const langCode =
      selectedLanguage === "sg" ? "en"
      : selectedLanguage === "my" ? "ms"
      : selectedLanguage === "id" ? "id"
      : "th"

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: userTextRef.current,
          language: langCode,
          location: loc?.name,
          coords: loc?.coords,
          cause,
          depthMeters,
        }),
      })
      if (!res.ok) return
      const data = await res.json() as { message: string }
      // Append backend confirmation to chat
      addAgentReply(data.message, 1600)
    } catch {
      // silently fail — UI already showed local confirmation
    }
  }

  const addAgentReply = (content: string, delay = 1000) => {
    setIsTyping(true)
    setTimeout(() => {
      setIsTyping(false)
      const msg: ChatMessage = { id: Date.now().toString(), type: "agent", content }
      setMessages((prev) => [...prev, msg])
      scrollToBottom()
    }, delay)
  }

  const handleDetectLocation = () => {
    if (locationDetected) return
    setIsDetectingLocation(true)
    setTimeout(() => {
      setIsDetectingLocation(false)
      setLocationDetected(true)
      const loc = SAMPLE_LOCATIONS[selectedLanguage]
      const locMsg: ChatMessage = {
        id: Date.now().toString(),
        type: "location-card",
        locationData: loc,
      }
      setMessages((prev) => [...prev, locMsg])
      scrollToBottom()
      const confirmTexts: Record<Language, string> = {
        sg: `📍 Location confirmed: ${loc.name}, ${loc.district}. GPS coordinates logged.`,
        my: `📍 Lokasi disahkan: ${loc.name}, ${loc.district}. Koordinat GPS telah direkod.`,
        id: `📍 Lokasi dikonfirmasi: ${loc.name}, ${loc.district}. Koordinat GPS telah dicatat.`,
        th: `📍 ยืนยันตำแหน่ง: ${loc.name}, ${loc.district}. บันทึกพิกัด GPS แล้ว`,
      }
      addAgentReply(confirmTexts[selectedLanguage], 800)
    }, 1500)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setIsAnalyzing(true)
    const imgMsg: ChatMessage = { id: Date.now().toString(), type: "image", imageUrl: url }
    setMessages((prev) => [...prev, imgMsg])
    scrollToBottom()

    setTimeout(() => {
      setShowPerception(true)
      setIsAnalyzing(false)
      const agentMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "agent",
        content: PERCEPTION_REPLIES[selectedLanguage],
      }
      const socraticMsg: ChatMessage = { id: (Date.now() + 2).toString(), type: "socratic" }
      setMessages((prev) => [...prev, agentMsg, socraticMsg])
      scrollToBottom()
    }, 2000)
  }

  const handleSocraticAnswer = (answer: "blocked" | "heavy_rain") => {
    setSocraticAnswered(answer)
    const labels: Record<Language, { blocked: string; rain: string }> = {
      sg: { blocked: "Yes, Blocked Drain", rain: "No, Heavy Rain" },
      my: { blocked: "Ya, Longkang Tersumbat", rain: "Tidak, Hujan Lebat" },
      id: { blocked: "Ya, Saluran Tersumbat", rain: "Tidak, Hujan Deras" },
      th: { blocked: "ใช่ ท่อระบายน้ำอุดตัน", rain: "ไม่ใช่ ฝนตกหนัก" },
    }
    const label = answer === "blocked" ? labels[selectedLanguage].blocked : labels[selectedLanguage].rain
    const userMsg: ChatMessage = { id: Date.now().toString(), type: "user", content: label }
    setMessages((prev) => [...prev, userMsg])
    scrollToBottom()
    addAgentReply(DISPATCH_CONFIRMS[selectedLanguage](answer), 900)
    setReportSubmitted(true)
    // Persist to backend (image-based report, depth estimated at 0.5m from perception)
    void submitReport(answer === "blocked" ? "drainage" : "rainfall", 0.5)
  }

  const handleSend = () => {
    if (!inputText.trim()) return
    const text = inputText.trim()
    // Accumulate text for the backend report
    userTextRef.current = userTextRef.current ? `${userTextRef.current} ${text}` : text

    const msg: ChatMessage = { id: Date.now().toString(), type: "user", content: text }
    setMessages((prev) => [...prev, msg])
    setInputText("")
    scrollToBottom()

    if (!askedInitialQuestion) {
      setAskedInitialQuestion(true)
      const questions: Record<Language, string> = {
        sg: "Is the flood caused by rain or a local blockage? Can you estimate how deep the water is?",
        my: "Adakah banjir ini disebabkan oleh hujan atau penyumbatan tempatan? Boleh anda anggarkan kedalaman air?",
        id: "Apakah banjir ini disebabkan oleh hujan atau penyumbatan lokal? Bisakah Anda memperkirakan kedalaman airnya?",
        th: "น้ำท่วมนี้เกิดจากฝนหรือท่อระบายน้ำอุดตัน? คุณประมาณความลึกของน้ำได้ไหม?",
      }
      addAgentReply(questions[selectedLanguage], 900)
    } else if (!reportSubmitted) {
      const lowerText = text.toLowerCase()
      const isBlocked = lowerText.includes("block") || lowerText.includes("drain") || lowerText.includes("sumbat") || lowerText.includes("อุดตัน")
      const isRain = lowerText.includes("rain") || lowerText.includes("hujan") || lowerText.includes("ฝน")

      const waterDepth = parseFloat((Math.random() * 1.2 + 0.3).toFixed(2))
      const references: Record<Language, string[]> = {
        sg: ["motorcycle tire (55cm diameter)", "car door handle (105cm)", "roadway marker (90cm)", "parking meter (150cm)"],
        my: ["tayar motosikal (55cm diameter)", "pemegang pintu kereta (105cm)", "penanda jalan (90cm)", "meter letak kereta (150cm)"],
        id: ["ban motor (diameter 55cm)", "gagang pintu mobil (105cm)", "marka jalan (90cm)", "meteran parkir (150cm)"],
        th: ["ล้อมอเตอร์ไซค์ (เส้นผ่านศูนย์กลาง 55 ซม.)", "มือจับประตูรถ (105 ซม.)", "เครื่องหมายถนน (90 ซม.)", "มิเตอร์จอดรถ (150 ซม.)"],
      }
      const ref = references[selectedLanguage][Math.floor(Math.random() * 4)]
      const depthReplies: Record<Language, string> = {
        sg: `Perception Agent measured water depth: **${waterDepth}m** using ${ref} as reference. Submitting to Command Center...`,
        my: `Ejen Persepsi mengukur kedalaman air: **${waterDepth}m** menggunakan ${ref} sebagai rujukan. Menghantar ke Pusat Kawalan...`,
        id: `Agen Persepsi mengukur kedalaman air: **${waterDepth}m** menggunakan ${ref} sebagai referensi. Mengirim ke Pusat Komando...`,
        th: `ตัวแทนการรับรู้วัดความลึกของน้ำ: **${waterDepth}m** โดยใช้ ${ref} กำลังส่งไปยังศูนย์บัญชาการ...`,
      }

      const cause: "drainage" | "rainfall" | "unknown" =
        isBlocked ? "drainage" : isRain ? "rainfall" : "unknown"

      if (isBlocked || isRain) {
        setSocraticAnswered(isBlocked ? "blocked" : "heavy_rain")
        addAgentReply(DISPATCH_CONFIRMS[selectedLanguage](isBlocked ? "blocked" : "heavy_rain"), 1000)
      } else {
        addAgentReply(depthReplies[selectedLanguage], 1000)
      }
      setReportSubmitted(true)
      void submitReport(cause, waterDepth)
    }
  }

  const startRecording = () => {
    setIsRecording(true)
    setRecordingSeconds(0)
    recordingInterval.current = setInterval(() => {
      setRecordingSeconds((s) => s + 1)
    }, 1000)
  }

  const stopRecording = () => {
    setIsRecording(false)
    if (recordingInterval.current) clearInterval(recordingInterval.current)
    const duration = recordingSeconds
    setRecordingSeconds(0)
    if (duration > 0) {
      const voiceMsgs: Record<Language, string> = {
        sg: `🎙️ Voice message (${duration}s) — Transcribing...`,
        my: `🎙️ Mesej suara (${duration}s) — Menyalin...`,
        id: `🎙️ Pesan suara (${duration}s) — Mentranskripsikan...`,
        th: `🎙️ ข้อความเสียง (${duration}s) — กำลังถอดความ...`,
      }
      const userMsg: ChatMessage = { id: Date.now().toString(), type: "user", content: voiceMsgs[selectedLanguage] }
      setMessages((prev) => [...prev, userMsg])
      scrollToBottom()
      const transcriptReplies: Record<Language, string> = {
        sg: "Voice message received and transcribed. I detected keywords: 'flood', 'road blocked'. Can you confirm the water level?",
        my: "Mesej suara diterima dan disalin. Saya mengesan kata kunci: 'banjir', 'jalan disekat'. Boleh anda sahkan paras air?",
        id: "Pesan suara diterima dan ditranskripsikan. Saya mendeteksi kata kunci: 'banjir', 'jalan tertutup'. Bisakah Anda mengonfirmasi ketinggian air?",
        th: "ได้รับและถอดความข้อความเสียงแล้ว ตรวจพบคำสำคัญ: 'น้ำท่วม', 'ถนนปิด' คุณยืนยันระดับน้ำได้ไหม?",
      }
      addAgentReply(transcriptReplies[selectedLanguage], 1200)
    }
  }

  const formatRecordingTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

  const locationLabel = isDetectingLocation
    ? (selectedLanguage === "sg" ? "Detecting location..." : selectedLanguage === "my" ? "Mengesan lokasi..." : selectedLanguage === "id" ? "Mendeteksi lokasi..." : "กำลังระบุตำแหน่ง...")
    : locationDetected
    ? SAMPLE_LOCATIONS[selectedLanguage].name + ", " + SAMPLE_LOCATIONS[selectedLanguage].district
    : (selectedLanguage === "sg" ? "Tap to detect location" : selectedLanguage === "my" ? "Ketik untuk kesan lokasi" : selectedLanguage === "id" ? "Ketuk untuk mendeteksi lokasi" : "แตะเพื่อระบุตำแหน่ง")

  return (
    <div className="flex flex-col h-full bg-background">
      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        @keyframes recording-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center gap-3 px-3 sm:px-4 py-3 border-b border-border bg-card">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--brand-blue)" }}>
          <Camera className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-semibold text-sm text-foreground leading-tight">BanjirAlert Reporter</p>
          <p className="text-xs text-muted-foreground">Perception + Socratic Agent Active</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "var(--safe-subtle)" }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--safe)" }} />
          <span className="text-xs font-semibold" style={{ color: "var(--safe-light)" }}>LIVE</span>
        </div>

        {/* Language dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowLanguageMenu(!showLanguageMenu)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-muted transition-colors"
            aria-label="Language menu"
          >
            <span className="text-lg">{LANG_META[selectedLanguage].flag}</span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>

          {showLanguageMenu && (
            <div
              className="absolute top-full right-0 mt-1 rounded-lg border border-border bg-card shadow-lg z-50 min-w-[140px]"
              style={{ boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}
            >
              {(Object.keys(LANG_META) as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={cn(
                    "block w-full text-left px-3 py-2.5 text-xs font-medium transition-colors first:rounded-t-lg last:rounded-b-lg",
                    lang === selectedLanguage
                      ? "text-foreground bg-secondary"
                      : "hover:bg-secondary text-muted-foreground"
                  )}
                >
                  {LANG_META[lang].flag} {LANG_META[lang].name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 flex flex-col gap-3">
        {messages.map((msg) => {
          if (msg.type === "agent") {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-white"
                  style={{ background: "var(--brand-blue-dark)" }}
                >
                  AI
                </div>
                <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-card border border-border flex-1">
                  <p className="text-sm text-foreground leading-relaxed">{msg.content}</p>
                </div>
              </div>
            )
          }

          if (msg.type === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="rounded-2xl rounded-tr-sm px-3.5 py-2.5" style={{ background: "var(--brand-blue)" }}>
                  <p className="text-sm text-white">{msg.content}</p>
                </div>
              </div>
            )
          }

          if (msg.type === "location-card" && msg.locationData) {
            const loc = msg.locationData
            return (
              <div key={msg.id} className="flex justify-end">
                <div
                  className="rounded-2xl rounded-tr-sm px-3.5 py-3 border border-border"
                  style={{ background: "var(--card)", minWidth: 200 }}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--safe)" }} />
                    <span className="text-xs font-bold text-foreground">{loc.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{loc.district}</p>
                  <p className="text-xs font-mono mt-1" style={{ color: "var(--brand-blue-light)" }}>{loc.coords}</p>
                  <div
                    className="mt-2 text-xs px-2 py-1 rounded-full inline-flex items-center gap-1"
                    style={{ background: "var(--safe-subtle)", color: "var(--safe-light)" }}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    GPS Locked
                  </div>
                </div>
              </div>
            )
          }

          if (msg.type === "image") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="relative rounded-2xl overflow-hidden" style={{ width: 220 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={msg.imageUrl} alt="Uploaded flood report" className="w-full object-cover" style={{ height: 160 }} />
                  {isAnalyzing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: "var(--brand-blue-light)", borderTopColor: "transparent" }} />
                        <p className="text-xs text-white font-medium">Analyzing...</p>
                      </div>
                    </div>
                  )}
                  {showPerception && (
                    <div className="absolute inset-0">
                      <div className="absolute border-2 rounded" style={{ left: "10%", top: "35%", width: "35%", height: "45%", borderColor: "var(--caution)" }}>
                        <span className="absolute -top-5 left-0 font-bold px-1 rounded text-white" style={{ background: "var(--caution)", fontSize: 9 }}>
                          Tire Level
                        </span>
                      </div>
                      <div className="absolute border-2 rounded" style={{ left: "52%", top: "40%", width: "32%", height: "40%", borderColor: "var(--caution)" }}>
                        <span className="absolute -top-5 left-0 font-bold px-1 rounded text-white" style={{ background: "var(--caution)", fontSize: 9 }}>
                          Tire Level
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded font-bold text-white text-xs" style={{ background: "var(--danger)", whiteSpace: "nowrap" }}>
                        Water Depth: 0.5m detected
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          }

          if (msg.type === "socratic") {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-white" style={{ background: "var(--brand-blue-dark)" }}>
                  AI
                </div>
                <div className="flex-1">
                  <div className="rounded-2xl rounded-tl-sm px-3.5 py-3 mb-3 bg-card border border-border">
                    <div className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold" style={{ color: "var(--caution-light)" }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--caution)" }} />
                      Socratic Agent
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">
                      {SOCRATIC_PROMPTS[selectedLanguage]}
                    </p>
                  </div>
                  {socraticAnswered === null ? (
                    <div className="flex flex-col gap-2">
                      {[
                        { answer: "blocked" as const, labels: { sg: "Yes, Blocked Drain", my: "Ya, Longkang Tersumbat", id: "Ya, Saluran Tersumbat", th: "ใช่ ท่ออุดตัน" }, icon: <CheckCircle2 className="w-4 h-4" />, bg: "var(--caution)" },
                        { answer: "heavy_rain" as const, labels: { sg: "No, Heavy Rain", my: "Tidak, Hujan Lebat", id: "Tidak, Hujan Deras", th: "ไม่ใช่ ฝนตกหนัก" }, icon: <XCircle className="w-4 h-4" />, bg: null },
                      ].map(({ answer, labels, icon, bg }) => (
                        <button
                          key={answer}
                          onClick={() => handleSocraticAnswer(answer)}
                          className={cn(
                            "w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform",
                            bg ? "text-white" : "bg-muted text-foreground"
                          )}
                          style={bg ? { background: bg } : undefined}
                        >
                          {icon}
                          {labels[selectedLanguage]}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs bg-muted text-muted-foreground">
                      <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--safe)" }} />
                      Response submitted
                    </div>
                  )}
                </div>
              </div>
            )
          }

          return null
        })}

        {isTyping && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Recording overlay */}
      {isRecording && (
        <div
          className="mx-3 mb-2 px-4 py-3 rounded-xl flex items-center justify-between border"
          style={{ background: "var(--danger-subtle)", borderColor: "var(--danger)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: "var(--danger)", animation: "recording-pulse 1s ease-in-out infinite" }}
            />
            <span className="text-sm font-bold font-mono" style={{ color: "var(--danger-light)" }}>
              {formatRecordingTime(recordingSeconds)}
            </span>
            <span className="text-xs text-muted-foreground">Recording voice message...</span>
          </div>
          <button onClick={stopRecording} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white active:scale-95 transition-transform" style={{ background: "var(--danger)" }}>
            <X className="w-3.5 h-3.5" />
            Stop
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="px-3 sm:px-4 py-3 border-t border-border bg-card">
        <div className="flex items-center gap-2">
          <input type="file" accept="image/*" ref={fileRef} onChange={handleImageUpload} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            className="w-9 sm:w-10 h-9 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform bg-muted hover:bg-secondary"
            aria-label="Upload image"
          >
            <ImagePlus className="w-4 sm:w-5 h-4 sm:h-5 text-foreground" />
          </button>
          <button
            onPointerDown={startRecording}
            onPointerUp={stopRecording}
            className={cn(
              "w-9 sm:w-10 h-9 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 transition-all",
              isRecording ? "scale-110" : "active:scale-95 bg-muted hover:bg-secondary"
            )}
            style={isRecording ? { background: "var(--danger)", boxShadow: "0 0 16px rgba(239,68,68,0.5)" } : undefined}
            aria-label="Record audio"
          >
            {isRecording ? <MicOff className="w-4 sm:w-5 h-4 sm:h-5 text-white" /> : <Mic className="w-4 sm:w-5 h-4 sm:h-5 text-foreground" />}
          </button>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={PLACEHOLDERS[selectedLanguage]}
            className="flex-1 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-sm outline-none text-foreground placeholder:text-muted-foreground bg-input border border-border"
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="w-9 sm:w-10 h-9 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform disabled:opacity-40 text-white"
            style={{ background: "var(--brand-blue)" }}
            aria-label="Send message"
          >
            <Send className="w-4 sm:w-5 h-4 sm:h-5" />
          </button>
        </div>

        {/* Location bar */}
        <button
          onClick={handleDetectLocation}
          className="flex items-center gap-1.5 mt-2 w-full justify-center active:scale-95 transition-transform disabled:opacity-70"
          disabled={isDetectingLocation}
        >
          {isDetectingLocation ? (
            <div className="w-3 h-3 rounded-full border-2 animate-spin" style={{ borderColor: "var(--brand-blue)", borderTopColor: "transparent" }} />
          ) : locationDetected ? (
            <Navigation className="w-3 h-3" style={{ color: "var(--safe)" }} />
          ) : (
            <MapPin className="w-3 h-3 text-muted-foreground" />
          )}
          <span
            className="text-xs"
            style={{ color: locationDetected ? "var(--safe-light)" : "var(--muted-foreground)" }}
          >
            {locationLabel}
          </span>
        </button>
      </div>
    </div>
  )
}
