"use client";

import { useState } from "react";

interface OperatorToolbarProps {
  soundEnabled: boolean;
  onSoundToggle: () => void;
  onOpenThresholds: () => void;
  onSimulateCollapse: () => void;
  onExportAlerts: () => void;
  onAcknowledgeAll: () => void;
  onClearAlerts: () => void;
  alertCount: number;
  unacknowledgedCount: number;
}

interface ToolButtonProps {
  label: string;
  icon: string;
  onClick: () => void;
  active?: boolean;
  activeColor?: string;
  danger?: boolean;
  badge?: number;
  title?: string;
}

function ToolButton({
  label, icon, onClick, active, activeColor = "#37F4B5",
  danger, badge, title,
}: ToolButtonProps) {
  const [hovered, setHovered] = useState(false);

  const borderColor = danger
    ? hovered ? "#F44137" : "#F4413740"
    : active
    ? activeColor
    : hovered ? "#0D4A52" : "#0D4A52";

  const bgColor = danger
    ? hovered ? "#F4413715" : "#F4413708"
    : active
    ? `${activeColor}15`
    : hovered ? "#0A3B4030" : "transparent";

  const textColor = danger
    ? "#F44137"
    : active
    ? activeColor
    : hovered ? "#E6FEFF" : "#E6FEFF60";

  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        padding: "8px 14px",
        background: bgColor,
        border: `1px solid ${borderColor}`,
        borderRadius: 10,
        cursor: "pointer",
        transition: "all 0.2s ease",
        minWidth: 72,
      }}
    >
      <span style={{ fontSize: 16 }}>{icon}</span>
      <span style={{
        color: textColor,
        fontSize: 9,
        fontFamily: "monospace",
        fontWeight: "bold",
        letterSpacing: 1,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        transition: "color 0.2s ease",
      }}>
        {label}
      </span>

      {/* Badge */}
      {badge !== undefined && badge > 0 && (
        <div style={{
          position: "absolute",
          top: -6, right: -6,
          background: "#F44137",
          color: "#E6FEFF",
          fontSize: 8,
          fontFamily: "monospace",
          fontWeight: "bold",
          borderRadius: 99,
          padding: "1px 5px",
          minWidth: 16,
          textAlign: "center",
          boxShadow: "0 0 6px #F4413780",
        }}>
          {badge}
        </div>
      )}
    </button>
  );
}

export default function OperatorToolbar({
  soundEnabled,
  onSoundToggle,
  onOpenThresholds,
  onSimulateCollapse,
  onExportAlerts,
  onAcknowledgeAll,
  onClearAlerts,
  alertCount,
  unacknowledgedCount,
}: OperatorToolbarProps) {
  const [simulating, setSimulating] = useState(false);
  const [simCooldown, setSimCooldown] = useState(0);

  function handleSimulate() {
    if (simulating || simCooldown > 0) return;
    setSimulating(true);
    onSimulateCollapse();

    // 10 second cooldown to prevent spam
    let seconds = 10;
    setSimCooldown(seconds);
    const interval = setInterval(() => {
      seconds -= 1;
      setSimCooldown(seconds);
      if (seconds <= 0) {
        clearInterval(interval);
        setSimulating(false);
      }
    }, 1000);
  }

  return (
    <div style={{
      background: "#031E20",
      border: "1px solid #0D4A52",
      borderRadius: 14,
      padding: "12px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 10,
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{
          color: "#E6FEFF40",
          fontSize: 9,
          fontFamily: "monospace",
          letterSpacing: 3,
          textTransform: "uppercase",
        }}>
          Operator Tools
        </span>
        <span style={{
          color: "#37F4B540",
          fontSize: 9,
          fontFamily: "monospace",
        }}>
          {alertCount} alerts · {unacknowledgedCount} unread
        </span>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: "#0D4A52" }} />

      {/* Tool buttons */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
      }}>
        {/* Sound toggle */}
        <ToolButton
          label={soundEnabled ? "Sound On" : "Sound Off"}
          icon={soundEnabled ? "🔔" : "🔕"}
          onClick={onSoundToggle}
          active={soundEnabled}
          activeColor="#37F4B5"
          title="Toggle audio alerts for CRITICAL events"
        />

        {/* Thresholds */}
        <ToolButton
          label="Thresholds"
          icon="⚙️"
          onClick={onOpenThresholds}
          title="Customise alert thresholds for local grid conditions"
        />

        {/* Acknowledge all */}
        <ToolButton
          label="Ack All"
          icon="✓"
          onClick={onAcknowledgeAll}
          badge={unacknowledgedCount}
          activeColor="#37F4B5"
          title="Mark all alerts as acknowledged"
        />

        {/* Export */}
        <ToolButton
          label="Export CSV"
          icon="📥"
          onClick={onExportAlerts}
          title="Download alert log as CSV for post-incident reporting"
        />

        {/* Clear */}
        <ToolButton
          label="Clear Log"
          icon="🗑"
          onClick={onClearAlerts}
          danger
          title="Clear all alerts from the log"
        />

        {/* Simulate collapse */}
        <button
          onClick={handleSimulate}
          disabled={simulating || simCooldown > 0}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
            padding: "8px 14px",
            background: simulating
              ? "#F4413715"
              : simCooldown > 0
              ? "#0A3B4020"
              : "#F4C13710",
            border: `1px solid ${
              simulating
                ? "#F44137"
                : simCooldown > 0
                ? "#0D4A52"
                : "#F4C13740"
            }`,
            borderRadius: 10,
            cursor: simCooldown > 0 ? "not-allowed" : "pointer",
            transition: "all 0.3s ease",
            minWidth: 72,
            opacity: simCooldown > 0 ? 0.5 : 1,
          }}
        >
          <span style={{ fontSize: 16 }}>
            {simulating ? "⚡" : "💥"}
          </span>
          <span style={{
            color: simulating
              ? "#F44137"
              : simCooldown > 0
              ? "#E6FEFF30"
              : "#F4C137",
            fontSize: 9,
            fontFamily: "monospace",
            fontWeight: "bold",
            letterSpacing: 1,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}>
            {simulating
              ? "SIMULATING"
              : simCooldown > 0
              ? `WAIT ${simCooldown}s`
              : "Simulate"}
          </span>
        </button>
      </div>

      {/* Simulation active warning */}
      {simulating && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "#F4413710",
          border: "1px solid #F4413730",
          borderRadius: 8,
          padding: "8px 12px",
          animation: "slideIn 0.3s ease",
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: "50%",
            background: "#F44137",
            animation: "blink 0.5s infinite",
            flexShrink: 0,
          }}/>
          <span style={{
            color: "#F44137",
            fontSize: 10,
            fontFamily: "monospace",
            fontWeight: "bold",
          }}>
            COLLAPSE SCENARIO ACTIVE — monitoring alert response
          </span>
        </div>
      )}
    </div>
  );
}