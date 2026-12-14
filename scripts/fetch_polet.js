// Henter produktdata fra Vinmonopolets åpne API og lager data/polet.json
const fs = require("fs");
const KEY = process.env.POLET_API_KEY;
if (!KEY) { console.error("Mangler POLET_API_KEY"); process.exit(1); }
const BASE = "https://apis.vinmonopolet.no/products/v0/details-normal";
const PAGE = 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page(start) {
  const url = `${BASE}?maxResults=${PAGE}&start=${start}`;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { "Ocp-Apim-Subscription-Key": KEY, "Cache-Control": "no-cache" } });
    if (r.ok) return r.json();
    console.error("HTTP", r.status, await r.text().catch(() => ""));
    await sleep(5000 * (i + 1));
  }
  throw new Error("Henting feilet ved start=" + start);
}

(async () => {
  let all = [], start = 0;
  while (true) {
    const d = await page(start);
    if (!Array.isArray(d) || !d.length) break;
    all = all.concat(d);
    console.log("Hentet", all.length);
    if (d.length < PAGE) break;
    start += d.length;
    await sleep(1200); // maks 60 kall i minuttet
  }
  fs.mkdirSync("data", { recursive: true });
  // Eksempel på rå struktur, så vi kan se feltene
  fs.writeFileSync("data/polet-sample.json", JSON.stringify(all.slice(0, 3), null, 2));
  const pick = (o, ...paths) => { for (const p of paths) { const v = p.split(".").reduce((a, k) => (a == null ? a : a[k]), o); if (v != null && v !== "") return v; } return ""; };
  const wines = all.map(p => ({
    id: String(pick(p, "basic.productId")),
    name: pick(p, "basic.productShortName", "basic.productLongName"),
    vintage: pick(p, "basic.vintage"),
    volume: pick(p, "basic.volume"),
    price: pick(p, "prices.0.salesPrice", "basic.price", "price"),
    type: pick(p, "classification.productTypeName", "classification.basicTypeName", "basic.productTypeName"),
    country: pick(p, "origins.origin.country", "origin.country", "classification.country"),
    region: pick(p, "origins.origin.region", "origin.region"),
    producer: pick(p, "producer.name", "manufacturer.name", "basic.producerName"),
    grapes: pick(p, "ingredients.grapes", "properties.ingredients"),
    raw_keys: Object.keys(p)
  }));
  fs.writeFileSync("data/polet.json", JSON.stringify({ updated: new Date().toISOString(), count: wines.length, wines }));
  console.log("Ferdig:", wines.length, "produkter");
})().catch(e => { console.error(e); process.exit(1); });
