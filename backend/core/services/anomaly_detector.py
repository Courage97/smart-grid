import uuid
from datetime import datetime, timezone


# Thresholds
FREQUENCY_WARNING = 49.5    # Hz
FREQUENCY_CRITICAL = 49.0   # Hz


def detect_anomaly(reading: dict):
    """
    Analyzes a grid reading and returns an alert if anomaly detected.
    Returns None if everything is normal.
    """
    alerts = []
    frequency = reading["frequency_hz"]
    generation = reading["generation_mw"]
    demand = reading["demand_mw"]

    # Check frequency thresholds
    if frequency < FREQUENCY_CRITICAL:
        alerts.append({
            "id": str(uuid.uuid4()),
            "reading_id": reading["id"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "severity": "CRITICAL",
            "type": "LOW_FREQUENCY",
            "message": f"Critical frequency drop: {frequency}Hz (threshold: {FREQUENCY_CRITICAL}Hz)",
            "value": frequency,
            "threshold": FREQUENCY_CRITICAL,
        })

    elif frequency < FREQUENCY_WARNING:
        alerts.append({
            "id": str(uuid.uuid4()),
            "reading_id": reading["id"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "severity": "WARNING",
            "type": "LOW_FREQUENCY",
            "message": f"Frequency warning: {frequency}Hz (threshold: {FREQUENCY_WARNING}Hz)",
            "value": frequency,
            "threshold": FREQUENCY_WARNING,
        })

    # Check generation vs demand
    if generation < demand:
        alerts.append({
            "id": str(uuid.uuid4()),
            "reading_id": reading["id"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "severity": "CRITICAL",
            "type": "GENERATION_DEFICIT",
            "message": f"Generation deficit: {generation}MW generated vs {demand}MW demanded",
            "value": generation,
            "threshold": demand,
        })

    return alerts if alerts else None