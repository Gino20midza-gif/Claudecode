# Live API setup — Arena Market Dashboard

Stappenplan om het dashboard te koppelen aan **TikTok, Instagram en Facebook** zodat de cijfers automatisch elke uur worden bijgewerkt.

## Hoe het werkt

```
┌──────────────────┐
│ GitHub Actions   │  ← draait elk uur (cron)
│  (sync workflow) │
└────────┬─────────┘
         │ haalt op met je tokens
         ▼
┌──────────────────────────────────────────┐
│ TikTok API · Instagram Graph · FB Graph  │
└────────┬─────────────────────────────────┘
         │ schrijft data/live.json
         ▼
┌──────────────────┐
│ GitHub Pages     │  ← jouw dashboard
│ (frontend)       │     leest data/live.json
└──────────────────┘
```

Geen aparte server, geen hosting kosten. Alleen GitHub.

---

## Wat heb je nodig

| Platform | Account vereiste |
|---|---|
| **Facebook** | Een Facebook **Page** (geen persoonlijk profiel) |
| **Instagram** | **Business** of **Creator** account, gekoppeld aan de Facebook Page hierboven |
| **TikTok** | Bij voorkeur een **Business** account |

> Als je IG nog een persoonlijk account is: open de Instagram app → Settings → Account → "Switch to professional account" → kies Business of Creator → koppel aan je Facebook Page.

---

## Deel 1 — Meta (Facebook + Instagram)

Beide platforms van Meta gebruiken **dezelfde access token**, dus dit doe je in één keer.

### 1.1 Maak een Meta Developer App

1. Ga naar https://developers.facebook.com en log in met het Facebook account dat eigenaar is van de Arena Market Page
2. Klik **My Apps** → **Create App**
3. Kies use case: **"Other"** → daarna **"Business"**
4. App naam: bv. `Arena Market Dashboard`
5. Klik **Create App**

### 1.2 Voeg producten toe

In de app dashboard, links in het menu:
1. Klik **Add product** → **Instagram Graph API** → Set up
2. Klik **Add product** → **Facebook Login for Business** → Set up

### 1.3 Long-lived Page Access Token genereren

1. Ga naar de [Graph API Explorer](https://developers.facebook.com/tools/explorer/)
2. Bovenaan: kies je app uit de dropdown
3. Klik **Generate Access Token**
4. Vraag deze permissions aan (klik "Add a Permission"):
   - `pages_show_list`
   - `pages_read_engagement`
   - `pages_read_user_content`
   - `read_insights`
   - `instagram_basic`
   - `instagram_manage_insights`
   - `business_management`
5. Klik **Generate Token** → log in → geef toestemming
6. Je krijgt een **kortlevende user token** (1 uur geldig)
7. Verleng hem naar 60 dagen via:
   ```
   GET https://graph.facebook.com/v21.0/oauth/access_token
       ?grant_type=fb_exchange_token
       &client_id=APP_ID
       &client_secret=APP_SECRET
       &fb_exchange_token=KORTE_TOKEN
   ```
   (`APP_ID` en `APP_SECRET` staan in **App Settings → Basic**)
8. Wissel die in voor een **Page Access Token** (nooit verloopt):
   ```
   GET https://graph.facebook.com/v21.0/me/accounts?access_token=LONG_USER_TOKEN
   ```
   In de output zie je per Page een eigen `access_token` — dat is je **Page Access Token**. Die verloopt niet zolang je wachtwoord niet verandert.

### 1.4 Page ID en Instagram User ID vinden

Page ID staat in de output van `/me/accounts` (het `id` veld bij de Arena Market entry).

Instagram User ID:
```
GET https://graph.facebook.com/v21.0/PAGE_ID?fields=instagram_business_account&access_token=PAGE_TOKEN
```

### 1.5 Bewaar deze 3 waardes

- `META_ACCESS_TOKEN` = Page Access Token uit 1.3
- `META_PAGE_ID` = uit 1.4
- `META_IG_USER_ID` = uit 1.4

---

## Deel 2 — TikTok

> **Heads up:** TikTok beperkt analytics endpoints zwaar. Volledige insights (views per video, demografie) vereist **app review** door TikTok, wat dagen tot weken kan duren. Basis info (volgers, video lijst, likes) werkt direct in development mode.

### 2.1 TikTok for Developers app

1. Ga naar https://developers.tiktok.com
2. Log in met je TikTok account (de Arena Market account)
3. **Manage apps** → **Connect an app**
4. App naam: `Arena Market Dashboard`
5. App type: kies **"Web"**

### 2.2 Voeg products toe

Activeer in je app:
- **Login Kit for Web**
- **Display API**
- (Optioneel, voor video analytics: **Content Posting API** — vereist review)

Configureer:
- Redirect URI: `https://gino20midza-gif.github.io/Claudecode/` (voor nu, of laat leeg en gebruik een one-off tool)
- Scopes: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`

### 2.3 Access token genereren

Dit is het lastigste deel — je moet één keer door de OAuth flow.

Bouw de auth URL:
```
https://www.tiktok.com/v2/auth/authorize/
    ?client_key=CLIENT_KEY
    &scope=user.info.basic,user.info.stats,video.list
    &response_type=code
    &redirect_uri=REDIRECT_URI
    &state=test
```

Open in browser, log in, accepteer. Je wordt teruggestuurd naar je redirect URI met `?code=XYZ&state=test` in de URL.

Wissel de code in voor een token:
```bash
curl -X POST 'https://open.tiktokapis.com/v2/oauth/token/' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'client_key=CLIENT_KEY' \
  -d 'client_secret=CLIENT_SECRET' \
  -d 'code=XYZ' \
  -d 'grant_type=authorization_code' \
  -d 'redirect_uri=REDIRECT_URI'
```

Response bevat `access_token` en `refresh_token`. Access token verloopt na 24 uur, refresh token na 365 dagen.

> Voor productie: voeg automatische refresh toe aan `scripts/platforms/tiktok.js` (TODO). Voor nu kun je wekelijks een nieuwe access token genereren.

### 2.4 Bewaar deze 2 waardes

- `TIKTOK_ACCESS_TOKEN` = de access_token uit 2.3
- `TIKTOK_OPEN_ID` = `open_id` uit het token response

---

## Deel 3 — Configureer in GitHub

1. Ga naar https://github.com/Gino20midza-gif/Claudecode/settings/secrets/actions
2. Klik **"New repository secret"** voor elk van deze 5 namen:

| Secret name | Waarde |
|---|---|
| `META_ACCESS_TOKEN` | Page Access Token uit Deel 1 |
| `META_PAGE_ID` | Facebook Page ID |
| `META_IG_USER_ID` | Instagram Business Account ID |
| `TIKTOK_ACCESS_TOKEN` | TikTok access token |
| `TIKTOK_OPEN_ID` | TikTok open_id |

3. Trigger de sync workflow handmatig: https://github.com/Gino20midza-gif/Claudecode/actions/workflows/sync.yml → **"Run workflow"** → kies branch `main` → **"Run workflow"**

4. Wacht ~30 sec. Bij succes verschijnt een commit "Update live social media data" op main.

5. Refresh je dashboard. De demo banner verdwijnt en je ziet echte cijfers.

---

## Test lokaal (optioneel)

Zonder GitHub Actions kun je het script ook lokaal draaien:

```bash
git clone https://github.com/Gino20midza-gif/Claudecode.git
cd Claudecode
export META_ACCESS_TOKEN="..."
export META_PAGE_ID="..."
export META_IG_USER_ID="..."
export TIKTOK_ACCESS_TOKEN="..."
export TIKTOK_OPEN_ID="..."
npm run sync
cat data/live.json
```

---

## Troubleshooting

**"Demo data wordt getoond" blijft staan**
→ Workflow heeft nog niet gedraaid, of `data/live.json` is leeg. Check de Actions tab.

**Workflow faalt met "Invalid OAuth token"**
→ Page Access Token verlopen of permissions ontbreken. Genereer opnieuw (Deel 1.3).

**Instagram cijfers zijn 0**
→ Je IG account is geen Business/Creator account, of niet gekoppeld aan een FB Page.

**TikTok geeft "scope not permitted"**
→ De gevraagde scopes zijn niet goedgekeurd. Vraag ze aan in je TikTok app dashboard.

**Engagement % is overal 0**
→ Eerste run, geen historische snapshot nog. Vanaf de 2e run beginnen change-percentages te werken.

---

## Hoe vaak wordt gesynct?

- Standaard: **elk uur op :15**
- Aanpassen: edit de `cron` regel in `.github/workflows/sync.yml`
- Handmatig: Actions tab → Sync workflow → Run workflow

GitHub Actions gratis tier: 2000 minuten/maand voor private repos, unlimited voor public. Dit verbruikt ~20 sec per run → ~240 min/maand. Geen probleem.
