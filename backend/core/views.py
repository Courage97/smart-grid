from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .services.grid_generator import generate_grid_reading
from .services.anomaly_detector import detect_anomaly

# In-memory stores
readings_store = []
alerts_store = []
MAX_READINGS = 100
MAX_ALERTS = 50


def add_reading_to_store(reading: dict, alerts: list):
    """Adds a new reading and any alerts to their stores."""
    entry = {**reading, "alerts": alerts or []}
    readings_store.append(entry)

    if len(readings_store) > MAX_READINGS:
        readings_store.pop(0)

    if alerts:
        for alert in alerts:
            alerts_store.append(alert)
            if len(alerts_store) > MAX_ALERTS:
                alerts_store.pop(0)


@api_view(['GET'])
def latest_reading(request):
    """
    GET /api/latest/
    Returns the most recent grid reading.
    """
    if not readings_store:
        reading = generate_grid_reading()
        alerts = detect_anomaly(reading)
        add_reading_to_store(reading, alerts)

    return Response(readings_store[-1], status=status.HTTP_200_OK)


@api_view(['GET'])
def all_readings(request):
    """
    GET /api/readings/
    Returns last 100 readings in reverse chronological order.
    """
    if not readings_store:
        return Response(
            {"message": "No readings yet. Server is warming up."},
            status=status.HTTP_200_OK
        )

    return Response(
        {
            "count": len(readings_store),
            "readings": list(reversed(readings_store))
        },
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
def all_alerts(request):
    """
    GET /api/alerts/
    Returns last 50 alerts in reverse chronological order.
    """
    if not alerts_store:
        return Response(
            {
                "count": 0,
                "alerts": [],
                "message": "No alerts yet. Grid is stable."
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {
            "count": len(alerts_store),
            "alerts": list(reversed(alerts_store))
        },
        status=status.HTTP_200_OK
    )