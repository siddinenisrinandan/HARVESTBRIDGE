-- HarvestBridge: create the database and a dedicated login for the backend.
--
-- Run this ONCE as the "postgres" superuser:
--   • pgAdmin: right-click "postgres" database → Query Tool → paste → run (F5)
--   • or psql:  "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f create-database.sql
--
-- BEFORE running: replace CHANGE_ME_STRONG_PASSWORD below with your own password.
-- Keep that password to yourself — put it only in backend/.env (never in chat or git).

-- 1) A login just for the app (not the all-powerful "postgres" user)
CREATE ROLE harvestbridge_app WITH LOGIN PASSWORD 'CHANGE_ME_STRONG_PASSWORD';

-- 2) The database, owned by that login
CREATE DATABASE harvestbridge
  OWNER harvestbridge_app
  ENCODING 'UTF8'
  TEMPLATE template0;   -- UTF8 so Hindi, Telugu, Tamil… text is stored correctly

-- 3) Only the app login (and superusers) may connect
REVOKE ALL ON DATABASE harvestbridge FROM PUBLIC;
GRANT CONNECT, TEMPORARY ON DATABASE harvestbridge TO harvestbridge_app;

-- Tables are created automatically by the backend ("npm run db:init" or on start).
-- Their definition is in sql/schema.sql.
