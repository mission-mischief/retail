# missionmischief-retail — Repo Roadmap & Handoff Notes

## What This Repo Is

Brand location data for Mission Mischief — retail stores.
Hardware, shoe, dollar, electronics, craft, and home stores.
All the "go to a store and do something ridiculous" missions.
Pulls from Overture Maps Places via AWS Athena. Serves via GitHub Pages.

Fetch URL:
```
https://mission-mischief.github.io/missionmischief-retail/data/retail.json
```

---

## Brands Covered

| Category | Brands |
|---|---|
| Hardware | Home Depot, Lowe's, Ace Hardware, True Value, Menards |
| Shoe | Foot Locker, DSW, Famous Footwear, Shoe Carnival, Nike, Vans, Adidas |
| Dollar | Dollar Tree, Dollar General, Family Dollar, Five Below |
| Electronics | Best Buy |
| Craft | Hobby Lobby, Michaels, Jo-Ann Stores |
| Home | IKEA, HomeGoods, TJ Maxx, Marshalls, Tuesday Morning |

---

## Missions That Use This Data

- M29 — Bigfoot: Find largest shoe in shoe store, hold it looking down
- M30 — Sobriety Test: Try on biggest shoes, walk touching nose
- M37 — Daddy Issues: Ask male hardware employee "Are you my daddy?"
- M38 — Bird Cage: Build birdhouse kit, paint Beetlejuice colors (hardware)

New missions unlocked by this data:
- Dollar store chaos — buy the most confusing combo of items
- IKEA maze mission — get lost, find a stranger, ask them for directions to the exit
- Craft store mission — buy googly eyes (already in M41), now with real location
- Best Buy mission — ask employee to explain something that doesn't exist

Confession templates:
```
M29: #ifoundthebiggestshoeat[LOCATION]andhelditupliceitwasmine
M30: #iwalkedaround[LOCATION]inthebiggesshoestheyhadwhiletouchingmynose
M37: #iaskedanemployeeat[LOCATION]iftheyweredaddy
```

---

## Data Source

Overture Maps Places Dataset — same Athena setup as missionmischief-coffee.
See that repo's ROADMAP.md for full Athena setup instructions.
Org-level secrets handle AWS credentials — no per-repo setup needed.

---

## Repo Structure

```
missionmischief-retail/
├── data/
│   └── retail.json
├── scripts/
│   └── fetch-retail.js
├── .github/
│   └── workflows/
│       └── refresh.yml
└── ROADMAP.md
```

---

## The Athena Query

```sql
SELECT
  id,
  names.primary AS name,
  brand.name AS brand,
  categories.primary AS category,
  addresses.list[1].element.freeform AS address,
  addresses.list[1].element.locality AS city,
  addresses.list[1].element.region AS state,
  addresses.list[1].element.postcode AS zip,
  ST_X(ST_GeomFromBinary(geometry)) AS lng,
  ST_Y(ST_GeomFromBinary(geometry)) AS lat,
  websites.list[1].element AS website,
  phones.list[1].element AS phone
FROM overture.release__2025_01_22.place
WHERE addresses.list[1].element.country = 'US'
AND brand.name IN (
  'The Home Depot','Lowe''s','Ace Hardware','True Value','Menards',
  'Foot Locker','DSW','Famous Footwear','Shoe Carnival','Nike','Vans','Adidas',
  'Dollar Tree','Dollar General','Family Dollar','Five Below',
  'Best Buy',
  'Hobby Lobby','Michaels','Jo-Ann Stores',
  'IKEA','HomeGoods','TJ Maxx','Marshalls','Tuesday Morning'
)
```

---

## Output Schema

Same shape as all other brand repos:
```json
{
  "id": "retail_ca_riverside_homedepot_001",
  "name": "The Home Depot",
  "brand": "The Home Depot",
  "type": "retail",
  "subtype": "hardware",
  "address": "7777 Indiana Ave",
  "city": "Riverside",
  "state": "CA",
  "zip": "92504",
  "lat": 33.9934,
  "lng": -117.3712,
  "website": "https://www.homedepot.com",
  "phone": "(951) 688-5678",
  "verified": false,
  "active": true,
  "flagged": false,
  "flagCount": 0,
  "ratingAvg": null,
  "ratingCount": 0,
  "overtureId": "08f2a100...",
  "lastUpdated": "2025-01-01"
}
```

`subtype` derived from brand → category mapping in the fetch script.

---

## Brand → Subtype Mapping

```js
const BRAND_SUBTYPES = {
  'The Home Depot': 'hardware',
  'Lowe\'s': 'hardware',
  'Ace Hardware': 'hardware',
  'True Value': 'hardware',
  'Menards': 'hardware',
  'Foot Locker': 'shoe',
  'DSW': 'shoe',
  'Famous Footwear': 'shoe',
  'Shoe Carnival': 'shoe',
  'Nike': 'shoe',
  'Vans': 'shoe',
  'Adidas': 'shoe',
  'Dollar Tree': 'dollar',
  'Dollar General': 'dollar',
  'Family Dollar': 'dollar',
  'Five Below': 'dollar',
  'Best Buy': 'electronics',
  'Hobby Lobby': 'craft',
  'Michaels': 'craft',
  'Jo-Ann Stores': 'craft',
  'IKEA': 'home',
  'HomeGoods': 'home',
  'TJ Maxx': 'home',
  'Marshalls': 'home',
  'Tuesday Morning': 'home'
};
```

Mission Mischief filters by `subtype` when generating cards —
shoe missions only pull shoe stores, hardware missions only pull hardware stores.

---

## GitHub Action — .github/workflows/refresh.yml

```yaml
name: Refresh Retail Data

on:
  schedule:
    - cron: '0 3 1 */3 *'   # Quarterly — offset 1hr from coffee repo
  workflow_dispatch:

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install dependencies
        run: npm install
      - name: Fetch retail locations from Overture
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          AWS_DEFAULT_REGION: us-east-1
          ATHENA_OUTPUT_BUCKET: ${{ secrets.ATHENA_OUTPUT_BUCKET }}
        run: node scripts/fetch-retail.js
      - name: Commit updated data
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add data/retail.json
          git diff --staged --quiet || git commit -m "chore: refresh retail data $(date -u +%Y-%m-%d)"
          git push
```

---

## package.json

```json
{
  "name": "missionmischief-retail",
  "version": "1.0.0",
  "type": "module",
  "scripts": { "fetch": "node scripts/fetch-retail.js" },
  "dependencies": {
    "@aws-sdk/client-athena": "^3.0.0",
    "@aws-sdk/client-s3": "^3.0.0"
  }
}
```

---

## First Run Checklist

- [ ] Athena connection already set up (shared from coffee repo)
- [ ] Create repo under mission-mischief org
- [ ] Enable GitHub Pages + `.nojekyll` + `_config.yml`
- [ ] `npm install` + `npm run fetch` locally
- [ ] Commit and push `data/retail.json`
- [ ] Add GitHub Action
- [ ] Confirm live at GitHub Pages URL

---

## Status
- [ ] Repo created
- [ ] Initial data seeded
- [ ] GitHub Action running
- [ ] GitHub Pages live
