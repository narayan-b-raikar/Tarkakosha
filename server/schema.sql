-- The server's database (Cloudflare D1). Every statement can be run again safely.

-- ---------- readers who send corrections ----------
-- Only what signing in and sending a correction need: the address, and the name
-- the reader wants shown beside a correction (may be empty).
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
-- A sign-in that was asked for and not finished. Codes and links are kept only
-- as keyed hashes, and a row is removed when it is used or an hour old.
CREATE TABLE IF NOT EXISTS signins (
  email TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  link TEXT NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS signins_link ON signins (link);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user);
-- Which reader sent which correction. The pull request carries only this id.
CREATE TABLE IF NOT EXISTS sent (
  id TEXT PRIMARY KEY,
  user TEXT NOT NULL,
  created INTEGER NOT NULL,
  number INTEGER
);
CREATE INDEX IF NOT EXISTS sent_user ON sent (user, created);
-- Counters that keep the sign-in mails and corrections within bounds.
CREATE TABLE IF NOT EXISTS counts (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  expires INTEGER NOT NULL
);

-- ---------- search ----------
-- A passage's number is grantha.num * 10000 + its place in the text, and a row
-- of its text has the number doc * 100 + the row's place. The passages of one
-- text therefore stand together, and a search in one category reads only them.
CREATE TABLE IF NOT EXISTS grantha (
  num INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  cat TEXT NOT NULL,
  ord INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS doc (
  id INTEGER PRIMARY KEY,
  hash TEXT NOT NULL,
  path TEXT NOT NULL,
  has INTEGER NOT NULL,
  dterm BLOB NOT NULL, dabove BLOB NOT NULL,
  rterm BLOB NOT NULL, rabove BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS dtext (id INTEGER PRIMARY KEY, x BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS rtext (id INTEGER PRIMARY KEY, x BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS raw (id INTEGER PRIMARY KEY, x TEXT NOT NULL);
