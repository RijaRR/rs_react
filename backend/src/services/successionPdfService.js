import PDFDocument from "pdfkit";

const PAGE_MARGIN = 50;
const PAGE_WIDTH = 595.28;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;

export function formatDate(value) {
  if (!value) {
    return "Non renseignee";
  }

  const [year, month, day] = String(value).split("-");

  if (year && month && day) {
    return `${day}/${month}/${year}`;
  }

  return String(value);
}

export function formatCurrency(value) {
  const numericValue = Number(value || 0);

  if (Number.isNaN(numericValue)) {
    return "0,00 EUR";
  }

  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(numericValue);
}

function sanitizeFilePart(value, fallback = "document") {
  return String(value || fallback)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .trim() || fallback;
}

export function buildFileName(formData) {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const defuntLastName = sanitizeFilePart(formData?.defunt?.lastName, "Succession");

  return `succession_${defuntLastName}_${yyyy}${mm}${dd}.pdf`;
}

function extractHeirs(formData) {
  return Array.isArray(formData?.heritiers?.heirs) ? formData.heritiers.heirs : [];
}

function extractAssets(formData) {
  return Array.isArray(formData?.actifs?.assets) ? formData.actifs.assets : [];
}

function getAssetTypeLabel(type) {
  const labels = {
    "livret-bancaire": "Livret bancaire",
    immobilier: "Bien immobilier",
    vehicule: "Vehicule",
    autre: "Autre"
  };

  return labels[type] || "Non renseigne";
}

function ensureSpace(doc, requiredHeight) {
  if (doc.y + requiredHeight <= doc.page.height - PAGE_MARGIN) {
    return;
  }

  doc.addPage();
}

function drawHeader(doc) {
  doc
    .roundedRect(PAGE_MARGIN, 38, 92, 34, 10)
    .fill("#1D3557");

  doc
    .fillColor("#FFFFFF")
    .font("Helvetica-Bold")
    .fontSize(16)
    .text("JVN LAB", PAGE_MARGIN + 15, 48, {
      width: 62,
      align: "center"
    });

  doc
    .fillColor("#8B5E34")
    .fontSize(11)
    .font("Helvetica-Bold")
    .text("Declaration de succession", PAGE_MARGIN, 92);

  doc
    .fillColor("#132238")
    .fontSize(24)
    .font("Helvetica-Bold")
    .text("Recapitulatif structure", PAGE_MARGIN, 108, {
      width: CONTENT_WIDTH
    });

  doc
    .moveTo(PAGE_MARGIN, 150)
    .lineTo(PAGE_MARGIN + CONTENT_WIDTH, 150)
    .lineWidth(1)
    .strokeColor("#D5DCE5")
    .stroke();

  doc.y = 170;
}

function drawSectionTitle(doc, title, subtitle) {
  ensureSpace(doc, 70);

  doc
    .fillColor("#8B5E34")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(title.toUpperCase(), PAGE_MARGIN, doc.y);

  doc
    .moveDown(0.4)
    .fillColor("#132238")
    .font("Helvetica-Bold")
    .fontSize(17)
    .text(subtitle, PAGE_MARGIN, doc.y);

  doc.moveDown(0.7);
}

function drawInfoGrid(doc, rows) {
  rows.forEach(([label, value]) => {
    ensureSpace(doc, 30);

    const startY = doc.y;
    doc
      .fillColor("#8B5E34")
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(label, PAGE_MARGIN, startY, {
        width: 170
      });

    doc
      .fillColor("#1F2E43")
      .font("Helvetica")
      .fontSize(11)
      .text(value || "Non renseigne", PAGE_MARGIN + 180, startY, {
        width: CONTENT_WIDTH - 180
      });

    doc.y = Math.max(doc.y, startY + 22);

    doc
      .moveTo(PAGE_MARGIN, doc.y)
      .lineTo(PAGE_MARGIN + CONTENT_WIDTH, doc.y)
      .lineWidth(0.6)
      .strokeColor("#E3E8EF")
      .stroke();

    doc.moveDown(0.5);
  });
}

function drawTable(doc, columns, rows, options = {}) {
  const rowHeight = options.rowHeight || 24;
  const headerHeight = 26;
  let currentY = doc.y;

  const drawHeaderRow = () => {
    ensureSpace(doc, headerHeight + rowHeight);
    currentY = doc.y;

    doc
      .roundedRect(PAGE_MARGIN, currentY, CONTENT_WIDTH, headerHeight, 8)
      .fill("#F1E7DA");

    let cursorX = PAGE_MARGIN;

    columns.forEach((column) => {
      doc
        .fillColor("#7B4E22")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(column.label, cursorX + 8, currentY + 8, {
          width: column.width - 16,
          align: column.align || "left"
        });

      cursorX += column.width;
    });

    doc.y = currentY + headerHeight + 8;
  };

  drawHeaderRow();

  rows.forEach((row, index) => {
    ensureSpace(doc, rowHeight + 8);

    if (doc.y + rowHeight > doc.page.height - PAGE_MARGIN) {
      doc.addPage();
      drawHeaderRow();
    }

    const rowY = doc.y;
    doc
      .rect(PAGE_MARGIN, rowY, CONTENT_WIDTH, rowHeight)
      .fill(index % 2 === 0 ? "#FFFFFF" : "#F8FAFC");

    let cursorX = PAGE_MARGIN;

    columns.forEach((column, columnIndex) => {
      doc
        .fillColor("#203247")
        .font("Helvetica")
        .fontSize(10)
        .text(String(row[columnIndex] ?? ""), cursorX + 8, rowY + 7, {
          width: column.width - 16,
          align: column.align || "left"
        });

      cursorX += column.width;
    });

    doc
      .rect(PAGE_MARGIN, rowY, CONTENT_WIDTH, rowHeight)
      .lineWidth(0.6)
      .strokeColor("#E3E8EF")
      .stroke();

    doc.y = rowY + rowHeight;
  });

  doc.moveDown(0.8);
}

function drawFooter(doc) {
  const footerY = doc.page.height - 35;

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#7B8797")
    .text(
      `JVN LAB - Document genere automatiquement le ${new Date().toLocaleDateString("fr-FR")}`,
      PAGE_MARGIN,
      footerY,
      {
        width: CONTENT_WIDTH,
        align: "center"
      }
    );
}

function renderStructuredSummary(doc, succession) {
  const formData = succession.formData || {};
  const heirs = extractHeirs(formData);
  const assets = extractAssets(formData);
  const totalAssetsValue = assets.reduce((sum, asset) => sum + Number(asset?.estimatedValue || 0), 0);

  drawHeader(doc);

  drawSectionTitle(doc, "Section 1", "Defunt");
  drawInfoGrid(doc, [
    ["Nom", formData?.defunt?.lastName || "Non renseigne"],
    ["Prenom", formData?.defunt?.firstName || "Non renseigne"],
    ["Date de naissance", formatDate(formData?.defunt?.birthDate)],
    ["Date de deces", formatDate(formData?.defunt?.deathDate)],
    ["Commune de deces", formData?.defunt?.deathCity || "Non renseignee"]
  ]);

  drawSectionTitle(doc, "Section 1", "Heritiers");
  drawTable(
    doc,
    [
      { label: "#", width: 36, align: "center" },
      { label: "Nom", width: 130 },
      { label: "Prenom", width: 130 },
      { label: "Parente", width: 120 },
      { label: "Naissance", width: 79, align: "center" }
    ],
    heirs.length > 0
      ? heirs.map((heir, index) => [
          index + 1,
          heir?.lastName || "Non renseigne",
          heir?.firstName || "Non renseigne",
          heir?.relationship || "Non renseigne",
          formatDate(heir?.birthDate)
        ])
      : [["-", "Aucun heritier renseigne", "", "", ""]]
  );

  drawSectionTitle(doc, "Section 1", "Actifs de la succession");
  drawTable(
    doc,
    [
      { label: "#", width: 36, align: "center" },
      { label: "Type", width: 160 },
      { label: "Adresse", width: 245 },
      { label: "Valeur", width: 104, align: "right" }
    ],
    assets.length > 0
      ? assets.map((asset, index) => [
          index + 1,
          getAssetTypeLabel(asset?.type),
          asset?.address || "-",
          formatCurrency(asset?.estimatedValue)
        ])
      : [["-", "Aucun actif renseigne", "", ""]]
  );

  ensureSpace(doc, 40);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#132238")
    .text(`Total des actifs estimes : ${formatCurrency(totalAssetsValue)}`, PAGE_MARGIN, doc.y);

  doc.moveDown(1.2);

  drawSectionTitle(doc, "Section 1", "Coordonnees du declarant");
  drawInfoGrid(doc, [
    ["Nom", formData?.declarant?.lastName || "Non renseigne"],
    ["Prenom", formData?.declarant?.firstName || "Non renseigne"],
    ["Adresse", formData?.declarant?.address || "Non renseignee"],
    ["Email", formData?.declarant?.email || "Non renseigne"],
    ["Telephone", formData?.declarant?.phone || "Non renseigne"],
    ["Role", formData?.declarant?.roleDetails || formData?.declarant?.role || "Non renseigne"]
  ]);

  ensureSpace(doc, 80);
  doc
    .roundedRect(PAGE_MARGIN, doc.y, CONTENT_WIDTH, 56, 10)
    .fill("#F7F3EE");

  doc
    .fillColor("#7B4E22")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Etat du dossier", PAGE_MARGIN + 14, doc.y + 12);

  doc
    .fillColor("#203247")
    .font("Helvetica")
    .fontSize(10)
    .text(
      `Session ${succession.id} - Paiement confirme le ${new Date(
        succession.paidAt || Date.now()
      ).toLocaleString("fr-FR")}.`,
      PAGE_MARGIN + 14,
      doc.y + 28,
      {
        width: CONTENT_WIDTH - 28
      }
    );
}

function renderAiLetter(doc, content) {
  doc.addPage();
  drawHeader(doc);
  drawSectionTitle(doc, "Section 2", "Lettre d'accompagnement (IA)");

  doc
    .fillColor("#1F2E43")
    .font("Helvetica")
    .fontSize(11)
    .text(content || "Contenu en cours de generation...", PAGE_MARGIN, doc.y, {
      width: CONTENT_WIDTH,
      align: "justify",
      lineGap: 4
    });
}

function renderAiChecklist(doc, content) {
  doc.addPage();
  drawHeader(doc);
  drawSectionTitle(doc, "Section 3", "Checklist personnalisee (IA)");

  const lines = (content || "").split("\n");
  
  lines.forEach(line => {
    ensureSpace(doc, 20);
    
    if (line.trim().startsWith("-") || line.trim().match(/^\d+\./)) {
      // It's a list item or a delay
      doc
        .fillColor("#1F2E43")
        .font("Helvetica")
        .fontSize(10)
        .text(line, PAGE_MARGIN + 10, doc.y, {
          width: CONTENT_WIDTH - 10,
          lineGap: 2
        });
    } else if (line.trim() === "") {
      doc.moveDown(0.5);
    } else {
      // Normal text or title
      doc
        .fillColor("#8B5E34")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(line, PAGE_MARGIN, doc.y, {
          width: CONTENT_WIDTH,
          lineGap: 4
        });
    }
  });
}

export async function buildSuccessionPdf({ succession, aiLetter, aiChecklist }) {
  const fileName = buildFileName(succession.formData || {});

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: PAGE_MARGIN,
      size: "A4",
      info: {
        Title: fileName,
        Author: "JVN LAB",
        Subject: "Declaration de succession",
        Keywords: "succession, declaration, pdf"
      }
    });

    const chunks = [];

    doc.on("data", (chunk) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve({
        fileName,
        buffer: Buffer.concat(chunks)
      });
    });

    doc.on("error", reject);

    renderStructuredSummary(doc, succession);
    
    if (aiLetter) {
      renderAiLetter(doc, aiLetter);
    }

    if (aiChecklist) {
      renderAiChecklist(doc, aiChecklist);
    }

    drawFooter(doc);
    doc.end();
  });
}
