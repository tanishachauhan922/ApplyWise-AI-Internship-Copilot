# ApplyWise – AI Internship Copilot

ApplyWise is a full-stack SaaS web application designed to empower students and early-career candidates during their internship search. Powered by Google Gemini AI, it parses resumes, evaluates candidate alignment against job descriptions, identifies critical skill gaps, creates personalized interview prep guides, and tracks applications across the hiring pipeline.

---

## 🌟 Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Axios, React Router v7
- **Backend:** Node.js, Express, Multer, PDF-Parse
- **Database:** MongoDB (via Mongoose)
- **AI Engine:** Google Gemini API (`@google/generative-ai`)
- **Authentication:** JWT (JSON Web Tokens) & Bcrypt password hashing

---

## 🚀 Core Features

1. **Resume Vault (PDF Upload & Text Extraction):**
   - Upload PDF resumes up to 10MB.
   - Text extracted directly using `pdf-parse` with automatic multi-page support.
   - Gemini-powered automatic skill and experience summary extraction.
   - Resume preview and raw text inspector.
   - Multi-resume management with active resume switching.

2. **Job Description Analyzer & Match Score:**
   - Evaluates resume text against any internship posting.
   - Overall match score (0–100%) plus category breakdown:
     - Technical Skills
     - Experience & Projects
     - Soft Skills & Culture
     - Education & Prerequisites
   - Executive Summary Verdict highlighting candidate positioning.
   - Direct matching strengths identification.

3. **Skill Gap Analysis:**
   - Detects missing skills categorized by priority: `Critical`, `Important`, and `Nice to have`.
   - Actionable bridging recommendations for each gap (projects to build, topics to learn).
   - High-impact improvement strategies.
   - Tailored, quantified resume bullet suggestions to address JD requirements.

4. **AI Interview Preparation Kit:**
   - Generates tailored interview questions based on the target job description:
     - **Technical Questions:** Difficulty, category, concepts tested, and sample model answers.
     - **Behavioral Questions:** Interviewer intent, STAR method guidance, and response frameworks.
     - **Situational Questions:** Real-world workplace scenarios interns face.
     - **Role-Specific Tips:** High-impact tactics to stand out in the interview.
   - One-click copy guide to clipboard.

5. **Application Tracker:**
   - Full pipeline status management: `Applied`, `Interview`, `Shortlisted`, `Rejected`.
   - Store company, role, location, stipend/salary, job URL, notes, and match score.
   - Quick status update switcher, search bar, and sorting.
   - Real-time KPI dashboard metrics (Total applications, active interviews, shortlisted count, average match score).

6. **Authentication & Security:**
   - User registration and login with bcrypt-hashed passwords.
   - Protected API routes and client-side route guards.
   - Secret keys managed via environment variables and customizable in-app Gemini Key configuration.

---

## 📂 Project Architecture

```
job-portal/
├── client/                     # Frontend (React + Vite + Tailwind CSS)
│   ├── src/
│   │   ├── api/                # API clients (auth, resume, analyzer, interview, tracker)
│   │   ├── components/         # Reusable UI (Navbar, Sidebar, ScoreMeter, StatusBadge, Modals)
│   │   ├── context/            # AuthContext & ApiKeyContext
│   │   ├── pages/              # Dashboard, ResumeManager, JobAnalyzer, InterviewPrep, Tracker, Login, Register
│   │   ├── App.jsx             # Main Router & protected layout
│   │   ├── index.css           # Tailwind base styles & glass UI design
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── server/                     # Backend API (Node.js + Express + MongoDB)
│   ├── config/
│   │   └── db.js               # MongoDB Mongoose connection
│   ├── middleware/
│   │   ├── auth.js             # JWT Bearer verification
│   │   └── upload.js           # Multer PDF file filter and storage
│   ├── models/
│   │   ├── User.js             # User credentials schema
│   │   ├── Resume.js           # Uploaded PDF metadata & extracted text
│   │   ├── Analysis.js         # Match scores, breakdown, gaps, bullets
│   │   ├── InterviewPrep.js    # AI technical & HR questions
│   │   └── Application.js      # Tracker entries & statuses
│   ├── routes/
│   │   ├── authRoutes.js       # /api/auth (register, login, me)
│   │   ├── resumeRoutes.js     # /api/resumes (upload, list, activate, delete)
│   │   ├── analysisRoutes.js   # /api/analysis (analyze, get, delete)
│   │   ├── interviewRoutes.js  # /api/interview (generate, get, delete)
│   │   └── applicationRoutes.js# /api/applications (stats, CRUD, status patch)
│   ├── services/
│   │   ├── geminiService.js    # Gemini API prompts and JSON parsers
│   │   └── pdfService.js       # PDF text extraction
│   ├── .env.example
│   ├── .env
│   ├── package.json
│   └── server.js
└── package.json
```

---

## ⚙️ Setup & Running

### 1. Backend Configuration
Navigate to the `server` folder:
```bash
cd server
```

Create or verify `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/applywise
JWT_SECRET=applywise_jwt_secret_token_key_internship_copilot_2026
GEMINI_API_KEY=your_gemini_api_key_here
```
> **Note:** You can also configure the Gemini API key directly from the UI header using the "Configure Gemini Key" button. Get your free key at [Google AI Studio](https://aistudio.google.com/app/apikey).

Start the backend:
```bash
npm start
# or for live reloading:
npm run dev
```
The server will run on `http://localhost:5000`.

### 2. Frontend Configuration
In another terminal, navigate to the `client` folder:
```bash
cd client
npm run dev
```
The client will start at `http://localhost:5173`. Vite proxies `/api` requests directly to `http://localhost:5000`.

---

## 🧪 Verification & Health Check

You can verify the backend health status at:
```http
GET http://localhost:5000/api/health
```
Response:
```json
{
  "status": "ok",
  "app": "ApplyWise – AI Internship Copilot API",
  "database": "Connected",
  "geminiKeyConfigured": true
}
```
