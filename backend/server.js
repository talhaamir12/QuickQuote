import "dotenv/config";
import express from "express";
import cors from "cors";
import { db } from "./db.js";
import { listMaterials, searchMaterials } from "./services/search.js";
import { createQuotePDF } from "./services/doc.js";
import crypto from "node:crypto";
import path from "node:path";

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Materials
app.get("/api/materials", (_req, res) => res.json(listMaterials()));

// Search (Algolia if configured, else Fuse)
app.get("/api/search", async (req, res) => {
  const q = String(req.query.q || "");
  const results = await searchMaterials(q);
  res.json(results);
});

// Create a quote
app.post("/api/quotes", (req, res) => {
  const { items, subtotal, tax, total } = req.body || {};
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: "items required" });
  }
  const id = `QQ-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const created_at = new Date().toISOString();

  const insQuote = db.prepare(
    `INSERT INTO quotes (id, created_at, subtotal, tax, total) VALUES (?, ?, ?, ?, ?)`
  );
  insQuote.run(id, created_at, subtotal, tax, total);

  const insItem = db.prepare(
    `INSERT INTO quote_items (quote_id, sku, name, unit, price, qty) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const tx = db.transaction((rows) => rows.forEach((it) => {
    insItem.run(id, it.sku, it.name, it.unit || null, it.price, it.qty);
  }));
  tx(items);

  res.status(201).json({ id, created_at });
});

// Export PDF (server-side)
app.post("/api/quotes/:id/pdf", (req, res) => {
  const { id } = req.params;
  const quote = db.prepare(`SELECT * FROM quotes WHERE id = ?`).get(id);
  if (!quote) return res.status(404).json({ error: "not found" });
  const items = db.prepare(`SELECT * FROM quote_items WHERE quote_id = ?`).all(id);

  createQuotePDF({
    id,
    items,
    subtotal: quote.subtotal,
    tax: quote.tax,
    total: quote.total,
  }).then(({ filepath }) => {
    res.json({ id, pdf: path.basename(filepath) });
  }).catch((e) => {
    console.error(e);
    res.status(500).json({ error: "pdf_failed" });
  });
});

// Serve generated PDFs for download
app.get("/api/files/:name", (req, res) => {
  const file = path.join(process.cwd(), "data", req.params.name);
  res.sendFile(file);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log("QuickQuote API listening on http://localhost:" + PORT);
});
