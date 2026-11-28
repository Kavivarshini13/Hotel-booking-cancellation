# Hotel Booking Cancellation Prediction & Revenue Analysis System

An interactive full-stack machine learning dashboard built with **React + Tailwind CSS + Recharts** on the frontend and **Python Flask + Scikit-learn + Pandas + NumPy** on the backend.

## Features

1. **Overview Dashboard**: KPI cards (Total Bookings, Cancelled Bookings, Not Cancelled Bookings, Total Features, Valid Target Rows), Booking Status Distribution Bar Chart, Booking Status Percentage Donut Chart, and searchable Dataset Preview (First 10 Rows).
2. **Dynamic CSV Upload**: Upload any Hotel Booking Demand CSV in the sidebar to inspect its shape/target column, recompute all analytics, and retrain both ML models live.
3. **Cancellation Prediction**: 18-field booking form powered by trained **Decision Tree** and **Logistic Regression** pipelines, displaying prediction verdict, semicircular probability gauge, risk level, input summary, model metadata, and tailored recommended actions.
4. **Revenue Analysis**: Gross revenue, revenue at risk, secured revenue, ADR per night, status breakdown, segment risk chart, monthly revenue trend, Top 10 High-Risk Bookings by Revenue Exposure, and an interactive **Revenue Exposure Calculator**.
5. **Model Performance**: Real evaluation metrics (Accuracy, Precision, Recall, F1-Score, ROC-AUC), grouped comparison bar chart, ROC Curve, Confusion Matrices for both models, Top 10 Feature Importance chart, and model selection toggle.
6. **Dataset Explorer**: Complete dataset viewer with live search, hotel/status filters, column sorting, pagination, and column schema / missing-value audit.

## Running Locally

### 1. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
```
The Flask server starts on `http://localhost:5000`.

### 2. Frontend Setup (Development Mode)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:5000`).

### Production Single-Server Run
```bash
cd frontend
npm install && npm run build
cd ../backend
python app.py
```
Open `http://localhost:5000` — Flask serves both the built React app and `/api/*` endpoints.

## Online Deployment

- **Render (Recommended Single-Service Full Stack)**: Uses `render.yaml` (builds React frontend + runs Flask & Gunicorn with `--workers 1 --threads 4`).
- **Docker**: `docker build -t hotel-cancellation-app . && docker run -p 5000:5000 hotel-cancellation-app`.
- **Split Hosting (Vercel + Render)**: Deploy `frontend/` to Vercel (`vercel.json` included) with `VITE_API_URL` pointing to the Render backend URL.
