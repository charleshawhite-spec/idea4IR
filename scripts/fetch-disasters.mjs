// Writes public/news/disasters.json: current humanitarian emergencies from ReliefWeb's public disasters RSS feed
// (UN OCHA). Its API needs an approved app name; the feed does not.
import { readFeed } from "./lib/feeds.mjs";
import { writeNews } from "./lib/http.mjs";

const items = await readFeed({ outlet: "reliefweb", url: "https://reliefweb.int/disasters/rss.xml" });
const disasters = items.filter((d) => d.published).map(({ id, title, summary, url, published, countries }) => ({ id, title, summary: summary.slice(0, 300), url, published, countries }));
writeNews("disasters.json", { disasters });
console.log(`Wrote ${disasters.length} ReliefWeb disasters`);
