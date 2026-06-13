# Smart Grid MVP

Real-time Nigerian power grid monitoring system with anomaly detection,
WebSocket streaming, and an operator dashboard.

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Backend   | Python · Django · Django REST Framework |
| Real-time | Django Channels · Daphne ASGI       |
| Database  | Supabase (PostgreSQL)               |
| Frontend  | Next.js 14 · TypeScript · Recharts  |
| Styling   | Tailwind CSS · JetBrains Mono       |

---

## Project Structure

smart-grid/
├── backend/
│   ├── core/
│   │   ├── services/
│   │   │   ├── grid_generator.py     ← Simulates grid readings
│   │   │   ├── anomaly_detector.py   ← Detects anomalies
│   │   │   ├── supabase_client.py    ← DB connection
│   │   │   └── supabase_writer.py    ← Persists to Supabase
│   │   ├── consumers.py              ← WebSocket consumer
│   │   ├── routing.py                ← WebSocket URL routing
│   │   ├── views.py                  ← REST endpoints
│   │   ├── urls.py                   ← URL config
│   │   └── apps.py                   ← App + scheduler config
│   ├── smartgrid/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── asgi.py                   ← ASGI + Channels config
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── hooks/
│   │   │   └── useGridSocket.ts      ← WebSocket hook
│   │   ├── components/
│   │   │   ├── StatusBar.tsx
│   │   │   ├── MetricCard.tsx
│   │   │   ├── FrequencyChart.tsx
│   │   │   ├── DemandChart.tsx
│   │   │   ├── AlertLog.tsx
│   │   │   ├── ThresholdPanel.tsx
│   │   │   └── OperatorToolbar.tsx
│   │   ├── page.tsx                  ← Main dashboard
│   │   ├── layout.tsx
│   │   └── globals.css
│   └── .env.local
├── Day2_UserResearch_Validation.md
├── Day3_Architecture_Design.md
└── README.md

---

## Local Setup

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
# create .env with your Supabase credentials
python manage.py runserver 3001
```

### Frontend
```bash
cd frontend
npm install
# create .env.local with WS and API URLs
npm run dev
```

---

## API Endpoints

| Method | Endpoint           | Description              |
|--------|--------------------|--------------------------|
| GET    | `/api/latest/`     | Most recent grid reading |
| GET    | `/api/readings/`   | Last 100 readings        |
| GET    | `/api/alerts/`     | Last 50 alerts           |
| WS     | `/ws/grid/`        | Real-time stream         |

---

## Anomaly Detection Thresholds

| Level     | Condition           | Default  |
|-----------|---------------------|----------|
| WATCH     | frequency < X Hz    | 49.75 Hz |
| WARNING   | frequency < X Hz    | 49.50 Hz |
| CRITICAL  | frequency < X Hz    | 49.00 Hz |
| EMERGENCY | frequency < X Hz    | 48.75 Hz |
| CRITICAL  | generation < demand | —        |

---

## Operator Features

- Real-time frequency gauge with arc display
- 4-level alert system with live filtering
- Alert acknowledgement per alert or all at once
- Custom threshold configuration
- Collapse scenario simulator
- CSV alert export for post-incident reporting
- Audio alerts for CRITICAL events
- Auto-reconnect WebSocket with exponential backoff

---

## Build Log

| Day | Focus                              | Status |
|-----|------------------------------------|--------|
| 1   | Backend + data generator           | ✅ Done |
| 2   | User research + validation         | ✅ Done |
| 3   | Architecture design                | ✅ Done |
| 4   | Full MVP — backend + frontend      | ✅ Done |
| 5   | Deployment                         | 🔜 Friday |

---

Developed by **Courage World Academy**