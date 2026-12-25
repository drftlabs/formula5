// Keeps robots and data-centre traffic out of Traffic & analytics.
// Vercel gives us the visitor's city and country; hyperscale data-centre towns are not where our shoppers live.
export const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|okhttp\/|scrapy|httpclient|libwww|phantom|selenium|puppeteer|playwright|gtmetrix|semrush|ahrefs|bytespider|petalbot|whatsapp\/|telegrambot|discord|slack/i;
const DC = new Set(["prineville", "lulea", "boardman", "clonee", "springfield", "fort worth", "ashburn", "council bluffs", "the dalles", "dalles", "quincy", "moses lake", "altoona", "forest city", "henrico", "lenoir", "new albany", "papillion", "eagle mountain", "los lunas", "odense", "stanton springs", "gallatin", "umatilla", "hermiston", "catlett", "midlothian", "new carlisle", "falkenstein", "gunzenhausen", "st. ghislain", "saint-ghislain", "hamina", "eemshaven", "middenmeer", "sterling", "leesburg", "manassas", "dulles", "hillsboro"]);
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/** Outside India, a visit from one of these towns is a server farm. Visits from India are never dropped by this check. */
export function isDataCentre(city, country) {
  if (!country || String(country).toUpperCase() === "IN") return false;
  return DC.has(norm(city));
}
export const isBotVisit = (ua, city, country) => !ua || BOT_UA.test(ua) || isDataCentre(city, country);
