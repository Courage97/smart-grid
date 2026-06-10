# Smart Grid MVP

A real-time power grid monitoring system that simulates grid sensor data,
detects anomalies, and exposes REST endpoints for consumption.

## Tech Stack
- **Backend:** Python, Django, Django REST Framework
- **Database:** Supabase (PostgreSQL)
- **Scheduler:** APScheduler (background data generation)

## Project Structure
smart-grid/
├── backend/
│   ├── core/                  ← Django app
│   │   ├── services/
│   │   │   ├── grid_generator.py     ← Simulates grid readings
│   │   │   ├── anomaly_detector.py   ← Detects grid anomalies
│   │   │   └── supabase_client.py    ← Database connection
│   │   ├── views.py           ← API endpoints
│   │   ├── urls.py            ← URL routing
│   │   └── apps.py            ← Background scheduler
│   ├── smartgrid/             ← Django project settings
│   ├── manage.py
│   └── .env                   ← Never commit this
├── frontend/                  ← Coming Day 3
└── README.md

## Setup Instructions

### 1. Clone the repo
```bash
git clone <your-repo-url>
cd smart-grid/backend
```

### 2. Create virtual environment
```bash
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

### 3. Install dependencies
```bash
pip install django djangorestframework supabase python-dotenv psycopg2-binary apscheduler
```

### 4. Create `.env` file
SUPABASE_URL=your_project_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_role_key
DEBUG=True
SECRET_KEY=your-secret-key

### 5. Run the server
```bash
python manage.py runserver 3001
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/latest/` | Returns most recent grid reading |
| GET | `/api/readings/` | Returns last 100 readings |

## Sample Response — `/api/latest/`
```json
{
    "id": "uuid-here",
    "timestamp": "2024-01-15T10:30:00Z",
    "frequency_hz": 49.98,
    "generation_mw": 4123.45,
    "demand_mw": 3756.23,
    "voltage_pu": 1.0021,
    "is_collapse_scenario": false,
    "alerts": []
}
```

## Anomaly Detection Thresholds

| Condition | Severity |
|-----------|----------|
| Frequency < 49.5Hz | WARNING |
| Frequency < 49.0Hz | CRITICAL |
| Generation < Demand | CRITICAL |

