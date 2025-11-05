import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";

const TAX_RATE = 0.13; // ON HST
const fmt = (n) => `$${n.toFixed(2)}`;


export default function App() {
  // Data state
  const [materials, setMaterials] = useState(null);
  const [error, setError] = useState("");

  // UI state
  const [query, setQuery] = useState("");

  // Quote/cart state (persisted)
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qq_cart") || "[]");
    } catch {
      return [];
    }
  });

  // Load materials once
  useEffect(() => {
    fetch("/materials.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setMaterials)
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    localStorage.setItem("qq_cart", JSON.stringify(cart));
  }, [cart]);

  const filtered = useMemo(() => {
    const list = materials ?? [];                   // treat null as empty list
    const q = query.toLowerCase().trim();
    if (!q) return list;
    return list.filter((m) =>
      [m.name, m.sku, m.category].some((field) =>
        field.toLowerCase().includes(q)
      )
    );
  }, [query, materials]);

  // Totals (derived, no hooks)
  const subtotal = cart.reduce((sum, it) => sum + it.price * it.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  // Cart helpers
  const add = (item) => {
    setCart((prev) => {
      const idx = prev.findIndex((p) => p.sku === item.sku);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { sku: item.sku, name: item.name, unit: item.unit, price: item.price, qty: 1 },
      ];
    });
  };

  const updateQty = (sku, delta) =>
    setCart((prev) =>
      prev.map((it) =>
        it.sku === sku ? { ...it, qty: Math.max(1, it.qty + delta) } : it
      )
    );

  const remove = (sku) => setCart((prev) => prev.filter((it) => it.sku !== sku));

  // Render branches (now AFTER hooks)
  if (error) return <div style={{ padding: 24, color: "red" }}>Error: {error}</div>;
  if (materials === null) return <div style={{ padding: 24 }}>Loading materials…</div>;

  const saveQuote = () => {
    if (!cart.length) return alert("Add items to the quote first.");
    const quotes = JSON.parse(localStorage.getItem("qq_quotes") || "[]");
    const id = "QQ-" + Date.now();
  
    const payload = {
      id,
      createdAt: new Date().toISOString(),
      items: cart,
      subtotal,
      tax,
      total,
    };
  
    localStorage.setItem("qq_quotes", JSON.stringify([payload, ...quotes]));
    alert(`Saved quote ${id}`);
  };
  
  const exportPDF = () => {
    if (!cart.length) return alert("Add items to the quote first.");
    const doc = new jsPDF({ unit: "pt" }); // pt = pixels-ish
  
    // Header
    doc.setFontSize(16);
    doc.text("QuickQuote — Material Estimate", 40, 40);
    doc.setFontSize(10);
    doc.text(`Date: ${new Date().toLocaleString()}`, 40, 58);
  
    // Table headers
    let y = 90;
    doc.setFontSize(11);
    doc.text("Item", 40, y);
    doc.text("Qty", 320, y);
    doc.text("Unit", 360, y);
    doc.text("Amount", 540, y, { align: "right" });
    y += 8;
    doc.line(40, y, 560, y);
    y += 16;
  
    // Items
    cart.forEach((it) => {
      doc.text(it.name, 40, y);
      doc.text(String(it.qty), 320, y);
      doc.text(it.unit || "", 360, y);
      doc.text(fmt(it.price * it.qty), 540, y, { align: "right" });
      y += 18;
      if (y > 700) {             // simple page break
        doc.addPage();
        y = 40;
      }
    });
  
    // Totals
    y += 10;
    doc.line(320, y, 560, y);
    y += 18;
    doc.text(`Subtotal: ${fmt(subtotal)}`, 540, y, { align: "right" });
    y += 16;
    doc.text(`Tax (13%): ${fmt(tax)}`, 540, y, { align: "right" });
    y += 16;
    doc.setFontSize(12);
    doc.text(`Total: ${fmt(total)}`, 540, y, { align: "right" });
  
    doc.save("quote.pdf");
  };
  

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 340px",
        gap: 16,
        padding: 24,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      {/* Left: search + materials list */}
      <main>
        <h1 style={{ margin: 0 }}>QuickQuote</h1>
        <p style={{ color: "#555", marginTop: 6 }}>
          Search materials and add them to your quote.
        </p>

        <input
          type="text"
          placeholder="Search by name, SKU, or category"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            padding: 8,
            width: "100%",
            maxWidth: 480,
            borderRadius: 6,
            border: "1px solid #ccc",
            marginTop: 12,
          }}
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 12,
            marginTop: 16,
          }}
        >
          {filtered.map((m) => (
            <div
              key={m.sku}
              style={{
                border: "1px solid #eee",
                borderRadius: 10,
                padding: 12,
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ fontWeight: 600 }}>{m.name}</div>
              <div style={{ fontSize: 12, color: "#666" }}>
                {m.sku} • {m.unit}
              </div>
              <div style={{ marginTop: 8, fontWeight: 600 }}>
                ${m.price.toFixed(2)}
              </div>
              <button
                onClick={() => add(m)}
                style={{
                  marginTop: 8,
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: "1px solid #ddd",
                  cursor: "pointer",
                }}
              >
                Add to quote
              </button>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ color: "#888" }}>No results found.</div>
          )}
        </div>
      </main>

      {/* Right: quote panel */}
      <aside
        style={{
          border: "1px solid #eee",
          borderRadius: 10,
          padding: 12,
          height: "fit-content",
          boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Quote</h2>
        {cart.length === 0 ? (
          <div style={{ color: "#888" }}>No items yet</div>
        ) : (
          <>
            {cart.map((it) => (
              <div
                key={it.sku}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {it.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#666" }}>{it.sku}</div>
                </div>
                <div>
                  <button onClick={() => updateQty(it.sku, -1)}>-</button>
                  <span style={{ margin: "0 8px" }}>{it.qty}</span>
                  <button onClick={() => updateQty(it.sku, +1)}>+</button>
                </div>
                <div style={{ width: 80, textAlign: "right" }}>
                  ${(it.price * it.qty).toFixed(2)}
                </div>
                <button onClick={() => remove(it.sku)} style={{ marginLeft: 4 }}>
                  ×
                </button>
              </div>
            ))}

            <hr />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span>
              <b>${subtotal.toFixed(2)}</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Tax (13%)</span>
              <b>${tax.toFixed(2)}</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              <span>Total</span>
              <b>${total.toFixed(2)}</b>
            </div>

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={saveQuote} disabled={!cart.length}>Save Quote</button>
            <button onClick={exportPDF} disabled={!cart.length}>Export as PDF</button>
          </div>

          </>
        )}
      </aside>
    </div>
  );
}
