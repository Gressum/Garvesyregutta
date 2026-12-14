// Tester hva den nye nøkkelen gir tilgang til (kun statuskoder og feltnavn, ikke nøkkelen)
const KEY = process.env.POLET_API_KEY2;
if (!KEY) { console.log("Mangler POLET_API_KEY2"); process.exit(0); }
const base = "https://apis.vinmonopolet.no/products/v0/";
const paths = ["details-normal?maxResults=2","details-full?maxResults=2","details-all?maxResults=2","details-extended?maxResults=2","details?maxResults=2","details-restricted?maxResults=2","monthly-sales?maxResults=2","halfyear-sales?maxResults=2"];
function keys(o, p = "", out = []) { if (o && typeof o === "object") { for (const k of Object.keys(o)) keys(Array.isArray(o) ? o[0] : o[k], (p ? p + "." : "") + (Array.isArray(o) ? "[]" : k), out); if (!Array.isArray(o) && !Object.keys(o).length) out.push(p); } else out.push(p); return out; }
(async () => {
  for (const p of paths) {
    try {
      const r = await fetch(base + p, { headers: { "Ocp-Apim-Subscription-Key": KEY } });
      const t = await r.text();
      let info = "";
      try { info = [...new Set(keys(JSON.parse(t)))].slice(0, 80).join(", "); } catch { info = t.slice(0, 200); }
      console.log(r.status, p, "->", info);
    } catch (e) { console.log("ERR", p, e.message); }
    await new Promise(r => setTimeout(r, 1200));
  }
})();
