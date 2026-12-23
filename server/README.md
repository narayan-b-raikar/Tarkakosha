# Tarkakosha on a server

The website of this repository, published on Cloudflare Workers instead of GitHub
Pages, so that

* a reader's browser gets the text of **one page at a time**, never a whole text;
* readers sign in with an **email address** (a code or a link, no password) and
  correct a part **on the page itself**, without a GitHub account;
* every correction becomes a **pull request** that the owner accepts or rejects;
* signed-in readers can download a text with the commentaries they choose, as
  EPUB, Word or PDF;
* the repository can be private.

The same `site/` works on both. `data/site.json` says which version it is, and
nothing here changes the present website until the steps under *Moving* are done.

## How it works

| Part | What it does |
| --- | --- |
| `build.mjs` | Turns the output of `tools/build.py` into the server's files: outlines without words, one file for each page of text, one file for each part for downloads, rows for the search |
| `src/worker.js` | Gives out pages of text at reading speed, answers searches, sign-ins and corrections. All other files are plain static files |
| `src/search.js` | Search in the database, with the same rules and order as `site/assets/js/data.js` |
| `src/account.js`, `src/mail.js` | Sign-in by code or link; the mail goes through Resend |
| `src/changes.js` | Writes `corrections/<date>-<id>.json` on a branch of its own and opens the pull request |
| `sync.mjs`, `sync-search.mjs` | Bring the search up to date, changed passages only |
| `prepare.mjs` | Makes the settings and, the first time, the database |
| `../tools/apply_corrections.py` | Puts accepted corrections into `content/` |

**A correction, step by step.** The reader presses *Correct …* at the end of a part,
changes the text and sends it. The browser works out what differs. The server opens a
pull request with the old and the new words. The check on it tries the change on the
text. *Merge* accepts it: the workflow `corrections.yml` changes `content/`, removes
the small file and publishes the website. *Close* rejects it.

**What is kept about readers.** The email address, the name they chose to show (may be
empty), and the ids of the corrections they sent; all in the database at Cloudflare,
nothing at GitHub. *Remove my email address* deletes it all. To see who sent a
correction, look up its id:
`SELECT u.email FROM sent s JOIN users u ON u.id = s.user WHERE s.id = '…'`.

## Limits of the free plans (December 2026)

| Limit | What it means here |
| --- | --- |
| Workers: 100,000 requests a day | One request for each page of text, search or correction. The site's other files are free |
| D1: 5 million rows read a day | A search in everything reads 7,000 to 14,000 rows: about 500 new searches a day. A repeated search comes from the cache. A search in one category reads far fewer |
| D1: 100,000 rows written a day | The first filling writes about 31,000, a correction about 5 |
| D1: 500 MB for a database | About 160 MB used |
| Workers: 10 ms of processor time a request | The Worker passes texts on unread, and the database does the searching |
| Workers: 20,000 files | About 6,200 used |
| Resend: 100 mails a day | The server stops at 90 (`MAILS_A_DAY`) and says so to the reader |

When the daily rows are used up, search, sign-in and corrections stop until 00:00 UTC;
reading goes on. The paid plan of Workers ends these limits.

## Trying it on your own computer

```
npm ci --prefix server
npm run build --prefix server
cd server && node sync.mjs --local && npx wrangler dev
```

Local secrets go into `server/.dev.vars` (never committed): `SECRET` (32 characters or
more), `RESEND_KEY`, `GITHUB_TOKEN`, `MAIL_FROM`; `RESEND_URL` and `GITHUB_API` can
point to stand-ins. Tests: `npm test --prefix server`.

## Moving

Only the owner can do 1 to 4: they open accounts, accept terms or give access.

1. **Domain.** Buy it, finish the registrar's identity check, add it to Cloudflare
   (free plan) and enter Cloudflare's two name servers at the registrar.
2. **Mail.** Open an account at Resend, add the domain and let it set the records
   at Cloudflare. Make an API key that may only send.
3. **GitHub key.** A fine-grained token for this repository alone, with *Contents*,
   *Pull requests* and *Issues*: read and write.
4. **Cloudflare key.** An API token from the template *Edit Cloudflare Workers*, with
   *D1: Edit* added, for this account and domain only.
5. In this repository, *Settings › Secrets and variables › Actions*:
   secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `RESEND_KEY`,
   `SITE_GITHUB_TOKEN`; variables `DOMAIN` and, when the mails use another name,
   `MAIL_DOMAIN`.
6. Merge this branch and set the variable `SERVER_SITE` to `on`. The workflow
   *Publish on the server* does the rest. The present website goes on beside it.
7. Try it: read, search, sign in, send a correction, merge it, download.
8. Put `redirect/index.html` into a public repository named
   `narayan-b-raikar.github.io`, as `Tarkakosha/index.html`, so that links shared
   before still open the same passage.
9. Set the variable `PAGES_SITE` to `off` and make this repository **private**.
   GitHub then takes the old website down. Copies and forks made before stay public.

Whoever should see all the texts can be invited under *Settings › Collaborators*. On a
personal account GitHub gives every collaborator **write** access: they can also push
and merge, and through a workflow reach the keys. So invite only people trusted that
far. To give read-only access, the repository has to move to a GitHub organization.

GitHub Free includes 2,000 minutes of Actions a month.
