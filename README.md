# Arena Market - Social Media Dashboard

Technisch dashboard voor het volgen van de social media kanalen (TikTok, Instagram, Facebook) van **arenamarket.nl**.

## Functionaliteit

- **Overzicht**: KPI's per platform — volgers, views, engagement rate, gepubliceerde video's
- **Per platform**: Aparte pagina's voor TikTok, Instagram en Facebook met gedetailleerde statistieken en grafieken
- **Video's**: Doorzoekbare en sorteerbare lijst van alle gepubliceerde video's
- **Planning**: Drag-and-drop content kalender (Ideeën → Filming → Editing → Ingepland → Gepubliceerd)
- **Periodes**: 7d / 30d / 90d / 1 jaar
- **Responsive**: Werkt op desktop, tablet en mobiel
- **Donker thema**: Geoptimaliseerd voor lange werksessies

## Gebruik

Open simpelweg `index.html` in een browser. Er is geen build-stap nodig.

```bash
# Lokaal serveren (optioneel — open kan ook direct)
python3 -m http.server 8000
# Ga naar http://localhost:8000
```

## Bestanden

- `index.html` — dashboard structuur en navigatie
- `styles.css` — alle styling (CSS variabelen, responsive)
- `app.js` — interactiviteit, grafieken (Chart.js), drag-and-drop
- `data.js` — demo data en helper functies

## Echte API's aansluiten

Op dit moment gebruikt het dashboard demo data uit `data.js`. Vervang `DEMO_DATA` met live data via de officiële API's:

### TikTok
- [TikTok for Business API](https://business-api.tiktok.com/portal/docs) — vereist app registratie en OAuth
- Endpoints voor: video lijst, statistieken, demografische data

### Instagram
- [Instagram Graph API](https://developers.facebook.com/docs/instagram-api) (voor Business/Creator accounts)
- Endpoints voor: media, insights, reels metrics

### Facebook
- [Facebook Graph API](https://developers.facebook.com/docs/graph-api) — Page insights
- Endpoints voor: page views, post reach, video metrics, reacties

### Architectuur voor productie

Aanbevolen: zet een lichte backend op (Node.js / Python) die de API's bevraagt en de data cachet. De frontend haalt dan via één endpoint de samengevoegde data op:

```
Frontend → /api/dashboard → Backend → [TikTok | Instagram | Facebook]
                                     ↑
                            tokens veilig opslaan
```

Zo blijven access tokens veilig en kun je rate limits beheren.

## Roadmap

- [ ] Live API integratie (start met Instagram Graph)
- [ ] Export naar CSV/PDF
- [ ] Vergelijkingen tussen periodes
- [ ] Hashtag tracker
- [ ] Concurrentie analyse
- [ ] E-mail rapporten (wekelijks/maandelijks)
- [ ] Mobile native app
