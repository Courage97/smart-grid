import logging
from .supabase_client import supabase

logger = logging.getLogger(__name__)


def write_reading(reading: dict):
    """
    Writes a grid reading to Supabase.
    Excludes the 'alerts' key — that's only for in-memory store.
    """
    try:
        payload = {
            "id": reading["id"],
            "timestamp": reading["timestamp"],
            "frequency_hz": reading["frequency_hz"],
            "generation_mw": reading["generation_mw"],
            "demand_mw": reading["demand_mw"],
            "voltage_pu": reading["voltage_pu"],
            "is_collapse_scenario": reading["is_collapse_scenario"],
        }
        supabase.table("grid_readings").insert(payload).execute()
        logger.info(f"[DB] Reading saved: {reading['id'][:8]}...")

    except Exception as e:
        logger.error(f"[DB] Failed to save reading: {e}")


def write_alert(alert: dict):
    """
    Writes an alert to Supabase.
    """
    try:
        payload = {
            "id": alert["id"],
            "reading_id": alert["reading_id"],
            "timestamp": alert["timestamp"],
            "severity": alert["severity"],
            "type": alert["type"],
            "message": alert["message"],
            "value": float(alert["value"]),
            "threshold": float(alert["threshold"]),
        }
        supabase.table("alerts").insert(payload).execute()
        logger.info(f"[DB] Alert saved: [{alert['severity']}] {alert['type']}")

    except Exception as e:
        logger.error(f"[DB] Failed to save alert: {e}")