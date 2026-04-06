# TEXHNOLYZE - Missing Persons Identification System

An AI-powered platform for identifying, tracking, and assisting in the recovery of missing persons by aggregating and analyzing multimodal data sources.

##  Project Setup

### Prerequisites
- Python 3.9+
- Node.js 16+
- PostgreSQL 12+
- Git

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Create virtual environment**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Create .env file**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

5. **Set up PostgreSQL database**
```bash
# Using Docker
docker run --name missing_persons_db -e POSTGRES_PASSWORD=password -d postgres:15
```

6. **Run backend server**
```bash
python main.py
```

Backend API runs on: http://localhost:8000

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Run development server**
```bash
npm run dev
```

Frontend runs on: http://localhost:5173

##  Project Structure

```
TEXHNOLYZE/
 backend/
    app/
       models/        # Database models
       routes/        # API endpoints
       services/      # Business logic (face matching, NLP, etc.)
       utils/         # Helper functions
       database/      # DB connection
       config.py      # Configuration
    main.py            # FastAPI entry point
    requirements.txt
 frontend/              # React application
 data/                  # Data storage (uploads, models)
 README.md
```

##  AI Features

### 1. **Face Matching**
- Extract face encodings from profile and sighting images
- Compare faces using face_recognition library
- Calculate confidence scores
- Located in: `backend/app/services/face_matching.py`

### 2. **Person Detection** (Coming Soon)
- Detect persons in CCTV/surveillance footage
- Using OpenCV + deep learning models

### 3. **NLP-based Report Analysis** (Coming Soon)
- Extract locations and keywords from reports
- Sentiment analysis
- Using Google Gemini API

##  API Endpoints

### Persons Management
- `POST /api/persons/create` - Create missing person record
- `GET /api/persons/list` - List all missing persons
- `GET /api/persons/{id}` - Get person details

### Health Check
- `GET /health` - Health check
- `GET /` - Root endpoint

##  Security & Privacy

- No real sensitive data used
- Synthetic/proxy datasets for testing
- CORS protection enabled
- Environment-based configuration

##  Development Notes

- Database: PostgreSQL
- Backend Framework: FastAPI
- Frontend: React with Vite
- AI Libraries: face_recognition, OpenCV
- Ready for 5-day development sprint

##  Next Steps

1. Set up PostgreSQL database
2. Install Python dependencies
3. Install Node.js dependencies
4. Start backend server
5. Start frontend server
6. Begin implementing features

---

**Built for Hackathon: AI for Missing Persons Identification & Human Trafficking Prevention in India**
