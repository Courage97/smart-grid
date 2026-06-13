"use client";

import { useState } from "react";
import { Thresholds, DEFAULT_THRESHOLDS } from "../hooks/useGridSocket";

interface ThresholdPanelProps {
  thresholds: Thresholds;
  onUpdate: (t: Thresholds) => void;
  onClose: () => void;
}

const LEVELS = [
  { key: "watch",     label: "WATCH",     color: "#FEF08A", desc: "Heads-up — below grid code minimum" },
  { key: "warning",   label: "WARNING",   color: "#F4C137", desc: "Approaching danger zone"             },
  { key: "critical",  label: "CRITICAL",  color: "#F44137", desc: "Imminent collapse risk"              },
  { key: "emergency", label: "EMERGENCY", color: "#FF2D2D", desc: "Past stress limit — cascade likely"  },
] as const;

export default function ThresholdPanel({ thresholds, onUpdate, onClose }: ThresholdPanelProps) {
  const [local, setLocal] = useState<Thresholds>({ ...thresholds });
  const [saved,  setSaved]  = useState(false);

  function handleChange(key: keyof Thresholds, raw: string) {
    const val = parseFloat(raw);
    if (!isNaN(val) && val > 45 && val < 55) {
      setLocal(prev => ({ ...prev, [key]: val }));
    }
  }

  function handleSave() {
    onUpdate(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleReset() {
    setLocal({ ...DEFAULT_THRESHOLDS });
    onUpdate(DEFAULT_THRESHOLDS);
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(2,31,33,0.85)",
      backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: "#031E20",
        border: "1px solid #0D4A52",
        borderRadius: 16,
        padding: 28,
        width: "100%",
        maxWidth: 480,
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ color: "#E6FEFF", fontSize: 14, fontFamily: "monospace",
              fontWeight: "bold", letterSpacing: 2, textTransform: "uppercase" }}>
              Threshold Settings
            </h2>
            <p style={{ color: "#E6FEFF40", fontSize: 10, fontFamily: "monospace", marginTop: 4 }}>
              Adjust alert thresholds to match local grid conditions
            </p>
          </div>
          <button onClick={onClose} style={{
            background: "transparent", border: "1px solid #0D4A52",
            color: "#E6FEFF60", borderRadius: 8, padding: "4px 10px",
            cursor: "pointer", fontFamily: "monospace", fontSize: 11,
          }}>
            ESC
          </button>
        </div>

        {/* Current Nigeria context note */}
        <div style={{
          background: "#37F4B508", border: "1px solid #37F4B520",
          borderRadius: 10, padding: "10px 14px",
        }}>
          <p style={{ color: "#37F4B580", fontSize: 9, fontFamily: "monospace", letterSpacing: 1 }}>
            ⚡ NERC CONTEXT — Nigeria grid daily avg: ~49.28 Hz (Q1 2025).
            WATCH threshold fires frequently — this is expected behaviour.
          </p>
        </div>

        {/* Threshold inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {LEVELS.map(({ key, label, color, desc }) => (
            <div key={key} style={{
              display: "flex", alignItems: "center", gap: 14,
              padding: "12px 14px", borderRadius: 10,
              background: `${color}08`, border: `1px solid ${color}20`,
            }}>
              {/* Dot */}
              <div style={{ width: 8, height: 8, borderRadius: "50%",
                background: color, flexShrink: 0,
                boxShadow: `0 0 6px ${color}80` }}/>

              {/* Label + desc */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color, fontSize: 10, fontWeight: "bold",
                  fontFamily: "monospace", letterSpacing: 2 }}>
                  {label}
                </div>
                <div style={{ color: "#E6FEFF30", fontSize: 9,
                  fontFamily: "monospace", marginTop: 2 }}>
                  {desc}
                </div>
              </div>

              {/* Input */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "#E6FEFF30", fontSize: 10,
                  fontFamily: "monospace" }}>
                  &lt;
                </span>
                <input
                  type="number"
                  step="0.05"
                  min="48"
                  max="51"
                  value={local[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  style={{
                    background: "#021F21",
                    border: `1px solid ${color}40`,
                    borderRadius: 6,
                    color,
                    fontSize: 13,
                    fontFamily: "monospace",
                    fontWeight: "bold",
                    padding: "4px 8px",
                    width: 72,
                    textAlign: "right",
                    outline: "none",
                  }}
                />
                <span style={{ color: "#E6FEFF30", fontSize: 10,
                  fontFamily: "monospace" }}>
                  Hz
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Validation warning */}
        {local.emergency >= local.critical ||
         local.critical  >= local.warning  ||
         local.warning   >= local.watch    ? (
          <div style={{
            background: "#F4413710", border: "1px solid #F4413730",
            borderRadius: 8, padding: "8px 12px",
          }}>
            <p style={{ color: "#F44137", fontSize: 10, fontFamily: "monospace" }}>
              ⚠ Thresholds must be in order: EMERGENCY &lt; CRITICAL &lt; WARNING &lt; WATCH
            </p>
          </div>
        ) : null}

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button onClick={handleReset} style={{
            background: "transparent",
            border: "1px solid #0D4A52",
            color: "#E6FEFF50",
            borderRadius: 8, padding: "8px 16px",
            cursor: "pointer", fontFamily: "monospace", fontSize: 11,
            letterSpacing: 1,
          }}>
            Reset to defaults
          </button>
          <button onClick={handleSave} style={{
            background: saved ? "#37F4B520" : "#37F4B515",
            border: `1px solid ${saved ? "#37F4B560" : "#37F4B530"}`,
            color: "#37F4B5",
            borderRadius: 8, padding: "8px 20px",
            cursor: "pointer", fontFamily: "monospace",
            fontSize: 11, fontWeight: "bold", letterSpacing: 1,
            transition: "all 0.3s ease",
          }}>
            {saved ? "✓ Saved" : "Apply thresholds"}
          </button>
        </div>
      </div>
    </div>
  );
}