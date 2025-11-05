import fs from "node:fs";
import path from "node:path";
import Fuse from "fuse.js";
// If you want to try real Algolia later, uncomment next line and use in code
// import algoliasearch from "algoliasearch";

const materials = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "data", "materials.json"), "utf8")
);

// ---- Fallback: local fuzzy search ----
const fuse = new Fuse(materials, {
  keys: ["name", "sku", "category"],
  threshold: 0.3,
});

export async function searchMaterials(q) {
  const { ALGOLIA_APP_ID, ALGOLIA_API_KEY, ALGOLIA_INDEX_NAME } = process.env;

  // If Algolia creds exist, you’d call it here:
  // if (ALGOLIA_APP_ID && ALGOLIA_API_KEY && ALGOLIA_INDEX_NAME) {
  //   const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_API_KEY);
  //   const index = client.initIndex(ALGOLIA_INDEX_NAME);
  //   const res = await index.search(q, { hitsPerPage: 20 });
  //   return res.hits;
  // }

  // Fallback: local search (or return all if no q)
  if (!q || !q.trim()) return materials;
  return fuse.search(q).map((r) => r.item);
}

export function listMaterials() {
  return materials;
}
