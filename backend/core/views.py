from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .services.grid_generator import generate_grid_reading
from .services.anomaly_detector import detect_anomaly

# In-memory store (holds readings until Tuesday when we write to DB)
readings_store = []
MAX_STORE_SIZE = 100


def add_reading_to_store(reading: dict, alerts: list):
    """Adds a new reading to the in-memory store."""
    entry = {**reading, "alerts": alerts or []}
    readings_store.append(entry)

    # Keep only last 100 readings
    if len(readings_store) > MAX_STORE_SIZE:
        readings_store.pop(0)


@api_view(['GET'])
def latest_reading(request):
    """
    GET /api/latest
    Returns the most recent grid reading with its alerts.
    """
    if not readings_store:
        # Generate one on the spot if store is empty
        reading = generate_grid_reading()
        alerts = detect_anomaly(reading)
        add_reading_to_store(reading, alerts)

    return Response(readings_store[-1], status=status.HTTP_200_OK)


@api_view(['GET'])
def all_readings(request):
    """
    GET /api/readings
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