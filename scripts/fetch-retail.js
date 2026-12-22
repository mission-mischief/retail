import 'dotenv/config';
import { AthenaClient, StartQueryExecutionCommand, GetQueryExecutionCommand, GetQueryResultsCommand } from '@aws-sdk/client-athena';
import { writeFileSync, mkdirSync } from 'fs';

const athena = new AthenaClient({ region: process.env.AWS_DEFAULT_REGION || 'us-east-1' });
const OUTPUT_BUCKET = process.env.ATHENA_OUTPUT_BUCKET;

const BRAND_SUBTYPES = {
  'The Home Depot': 'hardware', "Lowe's": 'hardware',
  'Ace Hardware': 'hardware', 'True Value': 'hardware', 'Menards': 'hardware',
  'Foot Locker': 'shoe', 'DSW': 'shoe', 'Famous Footwear': 'shoe',
  'Shoe Carnival': 'shoe', 'Nike': 'shoe', 'Vans': 'shoe', 'Adidas': 'shoe',
  'Dollar Tree': 'dollar', 'Dollar General': 'dollar',
  'Family Dollar': 'dollar', 'Five Below': 'dollar',
  'Best Buy': 'electronics',
  'Hobby Lobby': 'craft', 'Michaels': 'craft', 'Jo-Ann Stores': 'craft',
  'IKEA': 'home', 'HomeGoods': 'home', 'TJ Maxx': 'home',
  'Marshalls': 'home', 'Tuesday Morning': 'home',
  "Dick's Sporting Goods": 'sporting_goods', 'Academy Sports + Outdoors': 'sporting_goods', 'REI': 'sporting_goods',
  'Pottery Barn': 'home_furnishing', 'West Elm': 'home_furnishing', 'Crate and Barrel': 'home_furnishing',
  "Sam's Club": 'big_box',
};

const QUERY = `
SELECT
  id,
  names.primary AS name,
  brand.names.primary AS brand,
  categories.primary AS category,
  addresses[1].freeform AS address,
  addresses[1].locality AS city,
  addresses[1].region AS state,
  addresses[1].postcode AS zip,
  to_hex(cast(geometry AS varbinary)) AS geometry,
  websites[1] AS website,
  phones[1] AS phone
FROM overture.places
WHERE addresses[1].country = 'US'
AND brand.names.primary IN (
  'The Home Depot','Lowe''s','Ace Hardware','True Value','Menards',
  'Foot Locker','DSW','Famous Footwear','Shoe Carnival','Nike','Vans','Adidas',
  'Dollar Tree','Dollar General','Family Dollar','Five Below',
  'Best Buy',
  'Hobby Lobby','Michaels','Jo-Ann Stores',
  'IKEA','HomeGoods','TJ Maxx','Marshalls','Tuesday Morning',
  'Dick''s Sporting Goods','Academy Sports + Outdoors','REI',
  'Pottery Barn','West Elm','Crate and Barrel',
  'Sam''s Club'
)
`;

function parsePoint(geometry) {
  if (!geometry) return null;
  try {
    const buf = Buffer.from(geometry, 'hex');
    if (buf.length < 21) return null;
    const lng = buf.readDoubleLE(5);
    const lat = buf.readDoubleLE(13);
    if (!isFinite(lng) || !isFinite(lat)) return null;
    return { lng, lat };
  } catch { return null; }
}

function slugify(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

async function waitForQuery(queryExecutionId) {
  while (true) {
    const { QueryExecution } = await athena.send(new GetQueryExecutionCommand({ QueryExecutionId: queryExecutionId }));
    const state = QueryExecution.Status.State;
    if (state === 'SUCCEEDED') return;
    if (state === 'FAILED' || state === 'CANCELLED') {
      throw new Error(`Query ${state}: ${QueryExecution.Status.StateChangeReason}`);
    }
    await new Promise(r => setTimeout(r, 3000));
  }
}

async function fetchAllResults(queryExecutionId) {
  const rows = [];
  let nextToken;
  let headers;

  do {
    const params = { QueryExecutionId: queryExecutionId, MaxResults: 1000 };
    if (nextToken) params.NextToken = nextToken;
    const result = await athena.send(new GetQueryResultsCommand(params));

    if (!headers) {
      headers = result.ResultSet.ResultSetMetadata.ColumnInfo.map(c => c.Name);
      result.ResultSet.Rows.slice(1).forEach(r => rows.push(r));
    } else {
      result.ResultSet.Rows.forEach(r => rows.push(r));
    }
    nextToken = result.NextToken;
  } while (nextToken);

  return { headers, rows };
}

function rowToObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row.Data[i]?.VarCharValue ?? null; });
  return obj;
}

async function main() {
  console.log('Starting Athena query...');

  const { QueryExecutionId } = await athena.send(new StartQueryExecutionCommand({
    QueryString: QUERY,
    ResultConfiguration: { OutputLocation: `s3://${OUTPUT_BUCKET}/athena-results/` }
  }));

  console.log(`Query ID: ${QueryExecutionId}`);
  await waitForQuery(QueryExecutionId);
  console.log('Query succeeded. Fetching results...');

  const { headers, rows } = await fetchAllResults(QueryExecutionId);
  console.log(`Fetched ${rows.length} rows`);

  const today = new Date().toISOString().slice(0, 10);

  const places = rows.map(row => {
    const r = rowToObject(headers, row);
    const brand = r.brand || '';
    const state = (r.state || '').replace(/^US-/, '');
    const coords = parsePoint(r.geometry);
    if (!coords) return null;

    const suffix = (r.id || '').slice(-6) || Math.random().toString(36).slice(2, 8);
    return {
      id: `retail_${slugify(state)}_${slugify(r.city)}_${slugify(brand)}_${suffix}`,
      name: r.name || brand,
      brand,
      type: 'retail',
      subtype: BRAND_SUBTYPES[brand] || 'other',
      address: r.address || null,
      city: r.city || null,
      state,
      zip: r.zip || null,
      lat: coords.lat,
      lng: coords.lng,
      website: r.website || null,
      phone: r.phone || null,
      verified: false,
      active: true,
      flagged: false,
      flagCount: 0,
      ratingAvg: null,
      ratingCount: 0,
      overtureId: r.id || null,
      lastUpdated: today
    };
  }).filter(Boolean);

  mkdirSync('data', { recursive: true });
  writeFileSync('data/retail.json', JSON.stringify(places, null, 2));
  console.log(`Wrote ${places.length} places to data/retail.json`);
}

main().catch(err => { console.error(err); process.exit(1); });
