import random
import uuid
from datetime import datetime, timezone


# Grid constants
BASE_FREQUENCY = 50.0       # Hz (Nigeria grid standard)
BASE_GENERATION = 4000.0    # MW (realistic Nigerian grid figure)
BASE_DEMAND = 3800.0        # MW


def generate_grid_reading():
    """
    Generates a single realistic grid reading.
    Simulates normal fluctuation + occasional collapse scenarios.
    """

    # 10% chance of a collapse scenario
    is_collapse = random.random() < 0.10

    if is_collapse:
        # Simulate frequency drop (grid instability)
        frequency = round(random.uniform(48.5, 49.4), 3)
        generation = round(random.uniform(2800, 3500), 2)
        demand = round(random.uniform(3600, 4200), 2)
    else:
        # Normal operation with realistic fluctuation
        frequency = round(BASE_FREQUENCY + random.uniform(-0.3, 0.3), 3)
        generation = round(BASE_GENERATION + random.uniform(-200, 200), 2)
        demand = round(BASE_DEMAND + random.uniform(-150, 300), 2)

    return {
        "id": str(uuid.uuid4()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "frequency_hz": frequency,
        "generation_mw": generation,
        "demand_mw": demand,
        "voltage_pu": round(random.uniform(0.95, 1.05), 4),   # per unit voltage
        "is_collapse_scenario": is_collapse,
    }