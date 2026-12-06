# HarvestBridge Backend — Krishi AI agent

A separate, **API-only** server (it returns JSON only, never web pages).
It powers **Krishi AI**: farmers speak or type in **any language**, Gemini understands them,
replies in the same language, and fills the *Sell Harvest* form for them.
PostgreSQL is optional and stores the conversations.

```
project farmer/
├── frontend/           ← React website (port 8080)
└── backend/            ← this API (port 5000)
    ├── src/server.js   routes
    ├── src/gemini.js   Gemini agent + text-to-speech
    ├── src/db.js       PostgreSQL (optional)
    ├── sql/schema.sql  table definition
    └── scripts/        list-models, init-db
```

## 1. Install (once)

Needs Node.js 20 or newer.

```bash
cd backend
npm install
copy .env.example .env
```

(On macOS/Linux use `cp .env.example .env`.)

## 2. Add your Gemini API key

1. Create a key at https://aistudio.google.com/apikey
2. Open `backend/.env` and set `GEMINI_API_KEY=your-key-here`
3. Check which models your key can use, and update `GEMINI_MODEL` / `GEMINI_TTS_MODEL` in `.env` if the defaults aren't listed:

```bash
npm run models
```

The key stays on the server — it is never sent to the browser. Never commit `.env`.

## 3. Run

```bash
npm run dev
```

You should see `HarvestBridge API on http://localhost:5000`. Check it:
http://localhost:5000/api/health → `"gemini":"configured"`.

Then start the frontend as usual (`cd frontend` → `npm run dev`), open
http://localhost:8080/dashboard as a farmer, and either:

- click **Sell Harvest Goods** and use the green voice bar at the top of the form, or
- click **Krishi AI** in the navbar to chat.

Tap 🎤, speak (e.g. *"मुझे 50 बोरी शरबती गेहूं 2900 रुपये में बेचना है"*), tap ■ — the form fills itself.
The browser will ask for microphone permission the first time.

If the backend runs somewhere other than `localhost:5000`, create `frontend/.env` with
`VITE_AGENT_API_URL=http://your-host:port` and add the frontend's URL to `ALLOWED_ORIGINS` in `backend/.env`.

## 4. Connect PostgreSQL (optional, later)

1. Create a database (in pgAdmin or `psql`):
   ```sql
   CREATE DATABASE harvestbridge;
   ```
2. In `backend/.env` set
   `DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/harvestbridge`
   (if the password contains `@ : / #`, URL-encode those characters).
3. Create the tables and test the connection:
   ```bash
   npm run db:init
   ```
4. Restart `npm run dev`. `/api/health` now shows `"database":"connected"` and every conversation is saved in the `agent_messages` table.

## API

| Method | Path | Body → Response |
|---|---|---|
| GET | `/api/health` | → `{ ok, gemini, model, tts, database }` |
| POST | `/api/agent/chat` | `{ sessionId, message? , audioBase64?, mimeType?, history[], context }` → `{ transcript, language, reply, actions[] }` |
| POST | `/api/agent/speak` | `{ text, language? }` → `{ audioBase64, mimeType: "audio/wav" }` |
| GET | `/api/agent/history/:sessionId` | → `{ messages[] }` (needs PostgreSQL) |

`actions` are one of: `open_sell_form`, `fill_sell_form` (with `fields`), `submit_sell_form`, `navigate` (`page`: dashboard/profile/admin).
The server validates every action (only known crops, positive numbers, allowed grades) before sending it to the browser.

## Troubleshooting

| Message | Fix |
|---|---|
| `GEMINI_API_KEY is not set` | Add the key to `backend/.env`, restart. |
| `Gemini rejected the API key` | Key is wrong or disabled — make a new one in AI Studio. |
| `Model "…" is not available` | Run `npm run models`, put a listed model in `.env`. |
| `Can't reach the Krishi AI server` (in the app) | Backend isn't running, or it's on a different port. |
| `Origin … is not allowed` | Add the frontend URL to `ALLOWED_ORIGINS`. |
| Voice reply is robotic / silent | Set `GEMINI_TTS_MODEL` to a TTS model from `npm run models`; otherwise the browser voice is used. |
