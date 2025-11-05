# 🧾 QuickQuote — Full-Stack Quoting Tool

**QuickQuote** is a minimal full-stack app to generate, save, and export material quotes.  
Frontend: **React + Vite**. Backend: **Express + SQLite** with adapters ready for **Algolia** (search) and **PandaDoc** (documents).

---

## 🚀 Features

- ⚛️ React + Vite frontend (search, cart, totals, client PDF via jsPDF)
- 🧠 Express API backend (quotes persistence, server PDF via PDFKit)
- 🔎 Search adapter (Algolia-ready) with Fuse.js fallback
- 🧾 Document adapter (PandaDoc-ready) with PDFKit fallback
- 🔐 `.env` config; no secrets in client
- 🗄️ SQLite DB (can swap to Postgres later)
