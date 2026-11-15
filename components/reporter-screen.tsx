"use client";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  MapPin,
  Mic,
  Square,
  Send,
  Sparkles,
  CheckCircle2,
  X,
} from "lucide-react";
import { request, json, errorText } from "@/lib/client";
import type { Alert, Cause } from "@/lib/types";
import { Busy, ErrorNotice, ScreenHeading } from "./workspace-ui";
interface Analysis {
  summary: string;
  question: string;
  cause: Cause;
  depthMeters: number | null;
  location: string | null;
}
const LANGUAGES = [
  {
    id: "en",
    name: "English",
    placeholder:
      "What happened? Describe the water level, time and nearby landmarks.",
  },
  {
    id: "ms",
    name: "Bahasa Melayu",
    placeholder:
      "Apakah yang berlaku? Terangkan paras air, masa dan mercu tanda berdekatan.",
  },
  {
    id: "id",
    name: "Bahasa Indonesia",
    placeholder:
      "Apa yang terjadi? Jelaskan ketinggian air, waktu, dan lokasi terdekat.",
  },
  {
    id: "th",
    name: "ไทย",
    placeholder: "เกิดอะไรขึ้น? อธิบายระดับน้ำ เวลา และสถานที่ใกล้เคียง",
  },
];
export function ReporterScreen({
  onSubmitted,
  active,
}: {
  onSubmitted: (id: string) => void;
  active: boolean;
}) {
  const [text, setText] = useState(""),
    [language, setLanguage] = useState("en"),
    [location, setLocation] = useState(""),
    [coords, setCoords] = useState<{
      latitude: number;
      longitude: number;
    } | null>(null);
  const [depth, setDepth] = useState(""),
    [cause, setCause] = useState<Cause>("unknown"),
    [image, setImage] = useState(""),
    [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [saved, setSaved] = useState<Alert | null>(null),
    [recording, setRecording] = useState(false);
  const id = useRef(""),
    recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (!active && recorder.current?.state === "recording")
      recorder.current.stop();
  }, [active]);
  const invalidate = () => {
    id.current = "";
    setSaved(null);
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setError("");
    invalidate();
    setAnalysis(null);
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 3000000
    ) {
      setError("Choose a JPEG, PNG or WebP photo under 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.onerror = () => setError("Could not read that photo.");
    reader.readAsDataURL(file);
  };
  const locate = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Location is unavailable. Enter a street or landmark instead.");
      return;
    }
    setBusy("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
        });
        invalidate();
        setBusy("");
      },
      () => {
        setError(
          "Could not access your location. Enter a street or landmark instead.",
        );
        setBusy("");
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  };
  const analyze = async () => {
    setBusy("Reviewing your report…");
    setError("");
    setAnalysis(null);
    try {
      const result = await request<Analysis>(
        "/api/analyze",
        json({ text, language, ...(image ? { image } : {}) }),
      );
      setAnalysis(result);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  };
  const apply = () => {
    if (!analysis) return;
    invalidate();
    setCause(analysis.cause);
    if (analysis.depthMeters !== null) setDepth(String(analysis.depthMeters));
    if (!location && analysis.location) setLocation(analysis.location);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("Saving your report…");
    setError("");
    try {
      if (!id.current) id.current = crypto.randomUUID();
      const result = await request<{ alert: Alert }>(
        "/api/reports",
        json({
          id: id.current,
          text,
          language,
          location,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          depthMeters: depth === "" ? null : Number(depth),
          cause,
        }),
      );
      setSaved(result.alert);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  };
  const record = async () => {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError(
        "Voice recording is unavailable in this browser. Type your report instead.",
      );
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const mime = ["audio/webm", "audio/mp4"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      const rec = new MediaRecorder(
        media,
        mime ? { mimeType: mime } : undefined,
      );
      recorder.current = rec;
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = async () => {
        if (timer.current) clearTimeout(timer.current);
        media.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        if (!alive.current) return;
        setRecording(false);
        setBusy("Transcribing your voice note…");
        try {
          const form = new FormData();
          const type = rec.mimeType;
          form.set(
            "file",
            new Blob(chunks, { type }),
            type.includes("mp4") ? "voice.mp4" : "voice.webm",
          );
          form.set("language", language);
          const result = await request<{ text: string }>("/api/transcribe", {
            method: "POST",
            body: form,
          });
          setText((prev) => (prev + " " + result.text).trim());
          invalidate();
          setAnalysis(null);
        } catch (e) {
          setError(errorText(e));
        } finally {
          setBusy("");
        }
      };
      rec.start();
      setRecording(true);
      timer.current = setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 60000);
    } catch {
      setError(
        "Microphone access was not available. You can type your report instead.",
      );
    }
  };
  const reset = () => {
    setText("");
    setImage("");
    setAnalysis(null);
    setDepth("");
    setCause("unknown");
    setSaved(null);
    id.current = "";
    setError("");
  };
  const disabled = !!busy || recording;
  return (
    <div className="screen">
      <ScreenHeading
        eyebrow="01 / Community reporter"
        title="What’s happening near you?"
        action={
          <label className="compact-label">
            Report language
            <select
              value={language}
              disabled={disabled}
              onChange={(e) => {
                setLanguage(e.target.value);
                setAnalysis(null);
                invalidate();
              }}
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        }
      >
        Share an observation. Review the details before it reaches the Command
        Center.
      </ScreenHeading>
      <form onSubmit={submit} className="report-layout">
        <section className="panel report-compose">
          <div className="section-title">
            <span className="step-number">1</span>
            <h2>Tell us what you see</h2>
          </div>
          <label htmlFor="description">Flood description</label>
          <textarea
            id="description"
            required
            minLength={5}
            maxLength={6000}
            rows={7}
            value={text}
            disabled={disabled || !!saved}
            onChange={(e) => {
              setText(e.target.value);
              setAnalysis(null);
              invalidate();
            }}
            placeholder={LANGUAGES.find((l) => l.id === language)?.placeholder}
          />
          <div className="tool-row">
            <label className="button secondary">
              <ImagePlus size={17} />
              Add photo
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp"
                disabled={disabled || !!saved}
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <label className="button secondary">
              <Camera size={17} />
              Camera
              <input
                type="file"
                className="sr-only"
                accept="image/*"
                capture="environment"
                disabled={disabled || !!saved}
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              className="secondary"
              disabled={!!busy || !!saved}
              onClick={record}
            >
              {recording ? <Square size={17} /> : <Mic size={17} />}{" "}
              {recording ? "Stop recording" : "Voice note"}
            </button>
          </div>
          {recording && (
            <p role="status" className="notice">
              Recording · Stops automatically after 60 seconds.
            </p>
          )}
          {image && (
            <div className="photo-preview">
              <img src={image} alt="Photo attached for report review" />
              <button
                type="button"
                className="secondary"
                disabled={disabled || !!saved}
                aria-label="Remove photo"
                onClick={() => {
                  setImage("");
                  setAnalysis(null);
                }}
              >
                <X size={16} />
              </button>
            </div>
          )}
          <p className="hint">
            AI review sends your description and optional photo to Groq. Voice
            notes are sent for transcription; review the text before submitting.
            Media is not saved with the report.
          </p>
          <button
            type="button"
            className="secondary ai-button"
            disabled={disabled || !!saved || (!text.trim() && !image)}
            onClick={analyze}
          >
            <Sparkles size={18} />
            Review with AI
          </button>
          {analysis && (
            <div className="agent-response" aria-live="polite">
              <p className="eyebrow">Perception & clarification</p>
              <p>{analysis.summary}</p>
              <p className="agent-question">{analysis.question}</p>
              <p className="hint">
                Answer in your description, then review again if needed.
                Suggestions are unverified.
              </p>
              <button
                type="button"
                className="secondary"
                disabled={disabled || !!saved}
                onClick={apply}
              >
                Use suggested details
              </button>
            </div>
          )}
        </section>
        <section className="panel report-details">
          <div className="section-title">
            <span className="step-number">2</span>
            <h2>Confirm the details</h2>
          </div>
          <label htmlFor="location">Street, area or landmark</label>
          <input
            id="location"
            required
            minLength={2}
            maxLength={160}
            value={location}
            disabled={disabled || !!saved}
            onChange={(e) => {
              setLocation(e.target.value);
              setCoords(null);
              invalidate();
            }}
            placeholder="e.g. Jalan Ampang, near the junction"
          />
          <button
            type="button"
            className="secondary"
            disabled={disabled || !!saved}
            onClick={locate}
          >
            <MapPin size={16} />
            {coords ? "Refresh GPS position" : "Add GPS position"}
          </button>
          {coords && (
            <p className="hint">
              GPS: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}{" "}
              <button
                type="button"
                className="text-button"
                disabled={disabled || !!saved}
                onClick={() => {
                  setCoords(null);
                  invalidate();
                }}
              >
                Remove
              </button>
            </p>
          )}
          <label htmlFor="depth">
            Reported water depth <span className="hint">(optional)</span>
          </label>
          <div className="input-unit">
            <input
              id="depth"
              type="number"
              min="0"
              max="20"
              step="0.01"
              placeholder="Unknown"
              value={depth}
              disabled={disabled || !!saved}
              onChange={(e) => {
                setDepth(e.target.value);
                invalidate();
              }}
            />
            <span>metres</span>
          </div>
          <p className="hint">
            Leave blank if unknown. Do not enter floodwater to measure it.
          </p>
          <label htmlFor="cause">Suspected cause</label>
          <select
            id="cause"
            value={cause}
            disabled={disabled || !!saved}
            onChange={(e) => {
              setCause(e.target.value as Cause);
              invalidate();
            }}
          >
            <option value="unknown">Not sure</option>
            <option value="rainfall">Heavy rainfall</option>
            <option value="drainage">Blocked drainage</option>
          </select>
          <ErrorNotice message={error} />
          {busy && <Busy>{busy}</Busy>}
          {saved ? (
            <div className="notice success" role="status">
              <CheckCircle2 size={22} />
              <div>
                <strong>Report saved</strong>
                <p>{saved.location} is now in the Command Center.</p>
                <button
                  type="button"
                  className="primary mt-3"
                  onClick={() => onSubmitted(saved.id)}
                >
                  View in Command Center
                </button>
                <button
                  type="button"
                  className="text-button mt-3"
                  onClick={reset}
                >
                  Start another report
                </button>
              </div>
            </div>
          ) : (
            <button type="submit" className="primary" disabled={disabled}>
              <Send size={17} />
              Submit report
            </button>
          )}
          <p className="hint">
            Reports are visible to other demo visitors. Use fictional details
            and avoid personal information. Submitting does not send an
            emergency request.
          </p>
        </section>
      </form>
    </div>
  );
}
