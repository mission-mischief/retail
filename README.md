# missionmischief-retail

Retail store location data for [Mission Mischief](https://github.com/mission-mischief) — powering missions that take place in hardware, shoe, dollar, electronics, craft, and home stores across the US.

Served as a static JSON feed via GitHub Pages:
```
https://mission-mischief.github.io/missionmischief-retail/data/retail.json
```

## Brands Covered

| Category | Brands |
|---|---|
| Hardware | Home Depot, Lowe's, Ace Hardware, True Value, Menards |
| Shoe | Foot Locker, DSW, Famous Footwear, Shoe Carnival, Nike, Vans, Adidas |
| Dollar | Dollar Tree, Dollar General, Family Dollar, Five Below |
| Electronics | Best Buy |
| Craft | Hobby Lobby, Michaels, Jo-Ann Stores |
| Home | IKEA, HomeGoods, TJ Maxx, Marshalls, Tuesday Morning |

## How It Works

A GitHub Action runs quarterly, querying the Overture Maps Places dataset via AWS Athena and writing the results to `data/retail.json`. The feed is consumed by the Mission Mischief app to generate mission cards filtered by store category.

## Data Source

Location data sourced from the **[Overture Maps Foundation](https://overturemaps.org/) Places dataset**, made available under the [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/) license.

> Overture Maps Foundation is a Linux Foundation project providing open, interoperable map data.

## License

Copyright (c) 2026 Loyal9 LLC. MIT License — see [LICENSE](./LICENSE) for details.
