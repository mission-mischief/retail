# missionmischief-retail

Retail store location data for [Mission Mischief](https://missionmischief.online) — powering missions at hardware stores, shoe stores, dollar stores, electronics, craft stores, home goods, sporting goods, and big box retailers across the US.

## Data Feed

```
https://mission-mischief.github.io/retail/data/retail.json
```

<!-- RECORD_COUNT_START -->53645<!-- RECORD_COUNT_END -->

## Schema

```json
{
  "id": "retail_nj_cape_may_court_house_the_home_depot_139ea6",
  "name": "The Home Depot",
  "brand": "The Home Depot",
  "type": "retail",
  "subtype": "hardware",
  "address": "21 Indian Trail Rd",
  "city": "Cape May Court House",
  "state": "NJ",
  "zip": "08210-2611",
  "lat": 39.04614119,
  "lng": -74.85390514,
  "phone": "+16094638794",
  "website": "https://www.homedepot.com/...",
  "hasEvents": false,
  "overtureId": "c8645577-5b24-43cb-b108-daf89d139ea6",
  "lastUpdated": "2025-01-06"
}
```

## Brands Covered

> Future fields to consider: `verified`, `active`, `flagged`, `flagCount`, `ratingAvg`, `ratingCount` — for moderation and user ratings once that system is built.

| Subtype | Brands |
|---|---|
| `hardware` | The Home Depot, Lowe's, Ace Hardware, True Value, Menards |
| `dollar` | Dollar Tree, Dollar General, Family Dollar, Five Below |
| `home` | IKEA, HomeGoods, TJ Maxx, Marshalls, Tuesday Morning |
| `shoe` | Foot Locker, DSW, Famous Footwear, Shoe Carnival, Nike, Vans, Adidas |
| `craft` | Hobby Lobby, Michaels, Jo-Ann Stores |
| `electronics` | Best Buy |
| `sporting_goods` | Dick's Sporting Goods, Academy Sports + Outdoors, REI |
| `home_furnishing` | Pottery Barn, West Elm, Crate and Barrel |
| `big_box` | Sam's Club |

## How It Works

A GitHub Action runs quarterly, querying the **Overture Maps Places** dataset via **AWS Athena** and writing results to `data/retail.json`. The Mission Mischief app fetches this feed, filters by player location and radius, and uses it to generate mission cards.

## Refresh Schedule

Quarterly — 3AM UTC on the 1st of January, April, July, October.
Can also be triggered manually via `workflow_dispatch` in GitHub Actions.

## Data Source

Location data sourced from the **[Overture Maps Foundation](https://overturemaps.org/) Places dataset**, available under the [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/) license.

> Overture Maps Foundation is a Linux Foundation project providing open, interoperable map data built from OpenStreetMap and other sources.

## License

Copyright (c) 2026 Loyal9 LLC. MIT License — see [LICENSE](./LICENSE) for details.
