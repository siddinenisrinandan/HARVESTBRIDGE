# HarvestBridge

Farmer-to-buyer harvest marketplace for smartphones, with **Krishi AI**, a voice assistant that speaks 10 Indian languages.

Farmers list their harvest with a price. Buyers browse lots and send offers. The farmer sees every offer (highest price first), accepts or rejects it, and both sides get each other's contact details. An admin site manages listings, mandi rates and users.

```
HARVESTBRIDGE/
├── frontend/   React + Vite + TypeScript website (farmer & buyer site, admin site)
└── backend/    Node.js + Express API (PostgreSQL, Firebase sign-in, Gemini, Sarvam)
```

## Features

- **Sign in** with Google or mobile OTP (Firebase), verified by the backend; one link for farmers and buyers, the portal depends on the account's role
- **Farmers:** list harvest (photos, grade, quantity, price), see buyer requests best price first, accept / reject, call the buyer
- **Buyers:** search and filter lots, send offers, see when a farmer accepts
- **Krishi AI voice agent:** talk in English or 10 Indian languages; it fills the sell form, answers with live mandi prices and speaks back (Gemini + Sarvam AI)
- **Whole site translated** into Hindi, Telugu, Punjabi, Marathi, Gujarati, Tamil, Kannada, Malayalam, Bengali and Odia
- **Live mandi prices** (₹ per quintal) from a free public mandi price API
- **Admin site:** listings, mandi rates, users (verify / suspend), activity log
- **Privacy:** buyer contact details are only visible to that buyer, the listing's farmer and the admin

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, shadcn/ui, Firebase Auth |
| Backend | Node.js 20+, Express 5, PostgreSQL (`pg`), firebase-admin, Nodemailer |
| AI | Google Gemini (replies + form actions), Sarvam AI (Indian-language speech) |

## Run it locally

You need Node.js 20+ and a PostgreSQL database.

**1. Backend** (port 5000)

```bash
cd backend
cp .env.example .env      # then fill in your own keys and DATABASE_URL
npm install
npm start
```

Tables are created automatically on first start.

**2. Farmer & buyer website** (port 8080)

```bash
cd frontend
cp .env.example .env      # Firebase web config + backend URL
npm install
npm run dev
```

**3. Admin website** (port 8082)

```bash
cd frontend
npm run dev:admin
```

Never commit `.env` files. Only the `.env.example` templates are in this repository.
