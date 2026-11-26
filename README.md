# Aspiro — Production Release

## Setup & Run

### 1. Backend (Node.js 22+ required for `node:sqlite`)
```bash
cd backend
cp .env.example .env
# Set GEMINI_API_KEY, JWT_SECRET, and STAFF_ACCESS_CODE inside backend/.env
npm install
npm start
```

### 2. Frontend
```bash
npm install
npm run dev
```
