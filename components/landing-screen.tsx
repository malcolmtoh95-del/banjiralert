"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { ArrowRight, Shield, Brain, Zap, Radio } from "lucide-react"

interface LandingScreenProps {
  onEnter: () => void
}

export function LandingScreen({ onEnter }: LandingScreenProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isEntering, setIsEntering] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(t)
  }, [])

  const handleEnter = () => {
    setIsEntering(true)
    setTimeout(() => onEnter(), 600)
  }

  const features = [
    {
      icon: <Brain className="w-4 h-4" />,
      label: "Perception Agent",
      desc: "AI vision analyzes flood depth from photos",
      color: "var(--brand-blue)",
      subtle: "var(--brand-blue-subtle)",
    },
    {
      icon: <Shield className="w-4 h-4" />,
      label: "Socratic Validation",
      desc: "Cross-checks reports against sensor data",
      color: "var(--caution)",
      subtle: "var(--caution-subtle)",
    },
    {
      icon: <Zap className="w-4 h-4" />,
      label: "Planning Agent",
      desc: "Generates hyper-local evacuation plans",
      color: "var(--safe)",
      subtle: "var(--safe-subtle)",
    },
  ]

  return (
    <div
      className="flex flex-col h-full relative overflow-hidden"
      style={{
        background: "var(--background)",
        opacity: isVisible && !isEntering ? 1 : 0,
        transform: isEntering ? "scale(0.96)" : "scale(1)",
        transition: "opacity 0.5s ease, transform 0.6s ease",
      }}
    >
      {/* Animated background blobs */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full pointer-events-none"
        style={{
          width: 340,
          height: 340,
          background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)",
          top: -60,
          animation: "pulse 4s ease-in-out infinite",
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 200,
          height: 200,
          background: "radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)",
          bottom: 140,
          right: -40,
        }}
      />

      {/* Live status bar */}
      <div
        className="flex items-center justify-center gap-2 px-4 py-2.5 border-b border-border"
        style={{ background: "var(--card)" }}
      >
        <Radio className="w-3.5 h-3.5 animate-pulse" style={{ color: "var(--safe)" }} />
        <span className="text-xs font-semibold" style={{ color: "var(--safe-light)" }}>
          LIVE
        </span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs text-muted-foreground">SEA Flood Monitoring Active</span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs font-semibold" style={{ color: "var(--caution-light)" }}>
          4 zones monitored
        </span>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 gap-8">
        {/* Logo + title */}
        <div
          className="flex flex-col items-center gap-5"
          style={{
            transform: isVisible ? "translateY(0)" : "translateY(24px)",
            transition: "transform 0.7s ease",
          }}
        >
          {/* Logo container */}
          <div className="relative rounded-3xl overflow-hidden flex items-center justify-center"
            style={{
              width: 120,
              height: 120,
              background: "linear-gradient(180deg, rgba(59,130,246,0.16), rgba(15,23,42,0.95))",
              border: "1px solid rgba(96,165,250,0.18)",
              boxShadow: "0 0 40px rgba(59,130,246,0.18), 0 8px 32px rgba(0,0,0,0.24)",
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: "radial-gradient(circle at 30% 30%, rgba(96,165,250,0.24), transparent 45%)",
              }}
            />
            <Image
              src="/AppLogo.png"
              alt="BanjirAlert Logo"
              width={110}
              height={110}
              className="object-contain relative z-10"
              priority
            />
          </div>

          {/* App name */}
          <div className="text-center">
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
              Banjir<span style={{ color: "var(--brand-blue-light)" }}>Alert</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1 font-medium">
              AI-Powered Flood Intelligence Platform
            </p>
          </div>

          {/* Tagline */}
          <div
            className="text-center max-w-xs px-4 py-3 rounded-2xl border border-border"
            style={{ background: "var(--card)" }}
          >
            <p className="text-sm text-muted-foreground leading-relaxed">
              Turning community reports into{" "}
              <span className="font-semibold text-foreground">life-saving intelligence</span>{" "}
              for Southeast Asia's last-mile communities.
            </p>
          </div>
        </div>

        {/* Feature pills */}
        <div
          className="w-full max-w-sm flex flex-col gap-2.5"
          style={{
            transform: isVisible ? "translateY(0)" : "translateY(32px)",
            transition: "transform 0.8s ease 0.1s",
            opacity: isVisible ? 1 : 0,
          }}
        >
          {features.map((f) => (
            <div
              key={f.label}
              className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border"
              style={{ background: "var(--card)" }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white"
                style={{ background: f.color }}
              >
                {f.icon}
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">{f.label}</p>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA button + region badges */}
      <div
        className="px-6 pb-8 flex flex-col gap-3 items-center"
        style={{
          transform: isVisible ? "translateY(0)" : "translateY(16px)",
          transition: "transform 0.9s ease 0.2s",
          opacity: isVisible ? 1 : 0,
        }}
      >
        <button
          onClick={handleEnter}
          className="w-full max-w-sm py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-base text-white active:scale-95 transition-transform"
          style={{
            background: "linear-gradient(135deg, var(--brand-blue) 0%, var(--brand-blue-dark) 100%)",
            boxShadow: "0 6px 24px rgba(59,130,246,0.35)",
          }}
        >
          Launch App
          <ArrowRight className="w-5 h-5" />
        </button>

        {/* Region flags */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Serving</span>
          {[
            { flag: "🇲🇾", name: "MY" },
            { flag: "🇮🇩", name: "ID" },
            { flag: "🇹🇭", name: "TH" },
            { flag: "🇸🇬", name: "SG" },
            { flag: "🇵🇭", name: "PH" },
          ].map((r) => (
            <span key={r.name} className="text-xs text-muted-foreground" title={r.name}>
              {r.flag}
            </span>
          ))}
        </div>

        <p className="text-xs text-muted-foreground text-center">
          Powered by SEA-LION LLM · Multi-agent AI system
        </p>
      </div>
    </div>
  )
}
