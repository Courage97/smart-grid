"use client";

import { useState, useEffect, useRef, useCallback } from "react";

// ── Types ─────────────────────────────────────────────────────────────
export interface GridReading {
  id: string;
  timestamp: string;
  frequency_hz: number;
  generation_mw: number;
  demand_mw: number;
  voltage_pu: number;
  is_collapse_scenario: boolean;
}

export interface GridAlert {
  id: string;
  reading_id: string;
  timestamp: string;
  severity: "WATCH" | "WARNING" | "CRITICAL" | "EMERGENCY";
  type: "LOW_FREQUENCY" | "GENERATION_DEFICIT" | "RATE_OF_CHANGE";
  message: string;
  value: number;
  threshold: number;
  acknowledged?: boolean;
  acknowledgedAt?: string;
}

export interface Thresholds {
  watch: number;
  warning: number;
  critical: number;
  emergency: number;
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "reconnecting";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001/ws/grid/";
const MAX_READINGS = 60;
const MAX_ALERTS   = 50;
const MAX_BACKOFF  = 30000;

export const DEFAULT_THRESHOLDS: Thresholds = {
  watch:     49.75,
  warning:   49.5,
  critical:  49.0,
  emergency: 48.75,
};

// ── Hook ──────────────────────────────────────────────────────────────
export function useGridSocket() {
  const [readings,         setReadings]         = useState<GridReading[]>([]);
  const [alerts,           setAlerts]           = useState<GridAlert[]>([]);
  const [latestReading,    setLatestReading]     = useState<GridReading | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [thresholds,       setThresholds]       = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [soundEnabled,     setSoundEnabled]     = useState(false);

  const wsRef           = useRef<WebSocket | null>(null);
  const reconnectDelay  = useRef(1000);
  const reconnectTimer  = useRef<NodeJS.Timeout | null>(null);
  const isMounted       = useRef(true);
  const audioCtxRef     = useRef<AudioContext | null>(null);

  // ── Sound alert ────────────────────────────────────────────────────
  const playAlert = useCallback((severity: string) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx  = audioCtxRef.current;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = severity === "EMERGENCY" ? 880
        : severity === "CRITICAL" ? 660 : 440;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } catch (_) {}
  }, [soundEnabled]);

  // ── Acknowledge alert ───────────────────────────────────────────────
  const acknowledgeAlert = useCallback((alertId: string) => {
    setAlerts(prev => prev.map(a =>
      a.id === alertId
        ? { ...a, acknowledged: true, acknowledgedAt: new Date().toISOString() }
        : a
    ));
  }, []);

  // ── Acknowledge all ─────────────────────────────────────────────────
  const acknowledgeAll = useCallback(() => {
    setAlerts(prev => prev.map(a => ({
      ...a,
      acknowledged: true,
      acknowledgedAt: new Date().toISOString(),
    })));
  }, []);

  // ── Clear alerts ────────────────────────────────────────────────────
  const clearAlerts = useCallback(() => setAlerts([]), []);

  // ── Export alerts as CSV ────────────────────────────────────────────
  const exportAlerts = useCallback(() => {
    if (!alerts.length) return;
    const header = "ID,Timestamp,Severity,Type,Message,Value,Threshold,Acknowledged\n";
    const rows = alerts.map(a =>
      `${a.id},${a.timestamp},${a.severity},${a.type},"${a.message}",${a.value},${a.threshold},${a.acknowledged ? "YES" : "NO"}`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href     = url;
    link.download = `grid-alerts-${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [alerts]);

  // ── WebSocket connect ───────────────────────────────────────────────
  const connect = useCallback(() => {
    if (!isMounted.current) return;
    setConnectionStatus("connecting");

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMounted.current) return;
        setConnectionStatus("connected");
        reconnectDelay.current = 1000;
      };

      ws.onmessage = (event) => {
        if (!isMounted.current) return;
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === "grid_reading") {
            const r: GridReading = msg.data;
            setLatestReading(r);
            setReadings(prev => [...prev.slice(-(MAX_READINGS - 1)), r]);
          }

          if (msg.type === "alert") {
            const a: GridAlert = msg.data;
            setAlerts(prev => [a, ...prev].slice(0, MAX_ALERTS));
            playAlert(a.severity);
          }
        } catch (_) {}
      };

      ws.onclose = () => {
        if (!isMounted.current) return;
        setConnectionStatus("reconnecting");
        reconnectTimer.current = setTimeout(() => {
          reconnectDelay.current = Math.min(reconnectDelay.current * 2, MAX_BACKOFF);
          connect();
        }, reconnectDelay.current);
      };

      ws.onerror = () => ws.close();

    } catch (_) {
      setConnectionStatus("disconnected");
    }
  }, [playAlert]);

  // ── Heartbeat ───────────────────────────────────────────────────────
  useEffect(() => {
    const hb = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "ping" }));
      }
    }, 30000);
    return () => clearInterval(hb);
  }, []);

  // ── Mount / unmount ─────────────────────────────────────────────────
  useEffect(() => {
    isMounted.current = true;
    connect();
    return () => {
      isMounted.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return {
    readings, alerts, latestReading, connectionStatus,
    thresholds, setThresholds,
    soundEnabled, setSoundEnabled,
    acknowledgeAlert, acknowledgeAll, clearAlerts, exportAlerts,
  };
}