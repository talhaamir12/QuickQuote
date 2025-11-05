import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

const fmt = (n) => `$${n.toFixed(2)}`;

export async function createQuotePDF({ id, items, subtotal, tax, total }) {
  // If PandaDoc is configured, you’d hit their REST here and return a link
  // const { PANDADOC_API_KEY } = process.env;
  // if (PANDADOC_API_KEY) { ... }

  // Fallback: generate a PDF on the server, return file path
  const outDir = path.join(process.cwd(), "data");
  const file = path.join(outDir, `quote-${id}.pdf`);

  const doc = new PDFDocument({ size: "LETTER", margin: 40 });
  doc.fontSize(16).text("QuickQuote — Material Estimate");
  doc.moveDown().fontSize(10).text(`Quote ID: ${id}`);
  doc.text(`Date: ${new Date().toLocaleString()}`);
  doc.moveDown();

  doc.fontSize(11);
  doc.text("Item", 40, doc.y);
  doc.text("Qty", 320, doc.y);
  doc.text("Unit", 360, doc.y);
  doc.text("Amount", 520, doc.y, { width: 72, align: "right" });
  doc.moveDown().moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(0.5);

  items.forEach((it) => {
    doc.text(it.name, 40, doc.y);
    doc.text(String(it.qty), 320, doc.y);
    doc.text(it.unit || "", 360, doc.y);
    doc.text(fmt(it.price * it.qty), 520, doc.y, { width: 72, align: "right" });
    doc.moveDown();
  });

  doc.moveDown().moveTo(320, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown();
  doc.text(`Subtotal: ${fmt(subtotal)}`, 520, doc.y, { width: 72, align: "right" });
  doc.text(`Tax: ${fmt(tax)}`, 520, doc.y, { width: 72, align: "right" });
  doc.fontSize(12).text(`Total: ${fmt(total)}`, 520, doc.y, { width: 72, align: "right" });

  const stream = fs.createWriteStream(file);
  doc.pipe(stream);
  doc.end();

  await new Promise((res) => stream.on("finish", res));
  return { filepath: file };
}
