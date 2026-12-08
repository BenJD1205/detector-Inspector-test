import { load } from "cheerio";
import sharp from "sharp";

type ActiveRowSpan = {
  value: string;
  remainingRows: number;
};

function normalizeHeading(value: string): string {
  return value
    .replace(/\[edit\]/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isMarkHeader(value: string): boolean {
  return normalizeHeading(value).startsWith("mark");
}

export async function fetchWikipediaHtml(pageUrl: string): Promise<string> {
  let url: URL;

  try {
    url = new URL(pageUrl);
  } catch {
    throw new Error("A valid Wikipedia article URL is required");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== "en.wikipedia.org" ||
    !url.pathname.startsWith("/wiki/") ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw new Error("Only HTTPS en.wikipedia.org article URLs are supported");
  }

  const response = await fetch(url, {
    headers: {
      "User-Agent": "WikipediaMarkChart/1.0 (educational project)",
    },
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`Wikipedia returned HTTP ${response.status}`);
  }

  return response.text();
}

export function extractOutdoorMarkValues(html: string): number[] {
  const $ = load(html);
  const sectionItems = $("h2, h3, h4, table").toArray();
  let inRecordProgression = false;
  let subsection = "";
  let outdoorTable: (typeof sectionItems)[number] | undefined;
  let directTable: (typeof sectionItems)[number] | undefined;

  for (const item of sectionItems) {
    const element = $(item);

    if (element.is("h2")) {
      if (inRecordProgression) {
        break;
      }

      inRecordProgression =
        normalizeHeading(element.text()) === "record progression";
      subsection = "";
      continue;
    }

    if (!inRecordProgression) {
      continue;
    }

    if (element.is("h3")) {
      subsection = normalizeHeading(element.text());
      continue;
    }

    if (!element.is("table")) {
      continue;
    }

    const rows = element.find("tr").toArray();
    const containsMarkColumn = rows.some((row) =>
      $(row)
        .children("th, td")
        .toArray()
        .some((cell) => isMarkHeader($(cell).text())),
    );

    if (!containsMarkColumn) {
      continue;
    }

    if (subsection === "outdoor") {
      outdoorTable = item;
      break;
    }

    if (!subsection && !directTable) {
      directTable = item;
    }
  }

  const selectedTable = outdoorTable ?? directTable;
  if (!selectedTable) {
    throw new Error("Outdoor record progression table was not found");
  }

  const tableRows = $(selectedTable).find("tr").toArray();
  let markColumnIndex = -1;
  let firstDataRowIndex = -1;

  for (let rowIndex = 0; rowIndex < tableRows.length; rowIndex += 1) {
    const cells = $(tableRows[rowIndex]).children("th, td").toArray();
    const columnIndex = cells.findIndex((cell) => isMarkHeader($(cell).text()));

    if (columnIndex !== -1) {
      markColumnIndex = columnIndex;
      firstDataRowIndex = rowIndex + 1;
      break;
    }
  }

  if (markColumnIndex === -1) {
    throw new Error("Mark column was not found in the progression table");
  }

  const rowSpans: Array<ActiveRowSpan | undefined> = [];
  const values: number[] = [];

  for (
    let rowIndex = firstDataRowIndex;
    rowIndex < tableRows.length;
    rowIndex += 1
  ) {
    const cells = $(tableRows[rowIndex]).children("th, td").toArray();
    const rowValues: string[] = [];
    let columnIndex = 0;

    for (const cell of cells) {
      while (true) {
        const activeSpan = rowSpans[columnIndex];
        if (!activeSpan) {
          break;
        }

        rowValues[columnIndex] = activeSpan.value;
        activeSpan.remainingRows -= 1;
        if (activeSpan.remainingRows === 0) {
          rowSpans[columnIndex] = undefined;
        }
        columnIndex += 1;
      }

      const value = $(cell).text().replace(/\s+/g, " ").trim();
      const columnSpan = Math.max(
        1,
        Number.parseInt($(cell).attr("colspan") ?? "1", 10) || 1,
      );
      const rowSpan = Math.max(
        1,
        Number.parseInt($(cell).attr("rowspan") ?? "1", 10) || 1,
      );

      for (let offset = 0; offset < columnSpan; offset += 1) {
        rowValues[columnIndex + offset] = value;
        if (rowSpan > 1) {
          rowSpans[columnIndex + offset] = {
            value,
            remainingRows: rowSpan - 1,
          };
        }
      }

      columnIndex += columnSpan;
    }

    while (true) {
      const activeSpan = rowSpans[columnIndex];
      if (!activeSpan) {
        break;
      }

      rowValues[columnIndex] = activeSpan.value;
      activeSpan.remainingRows -= 1;
      if (activeSpan.remainingRows === 0) {
        rowSpans[columnIndex] = undefined;
      }
      columnIndex += 1;
    }

    const markText = (rowValues[markColumnIndex] ?? "").replace(/\u00a0/g, " ");
    const match = markText.match(/^\s*(\d+(?:[.,]\d+)?)\s*m\b/i);
    if (match) {
      values.push(Number(match[1].replace(",", ".")));
    }
  }

  if (values.length === 0) {
    throw new Error("No numeric metre values were found in the Mark column");
  }

  return values;
}

export async function renderMarkChartPng(values: number[]): Promise<Buffer> {
  if (
    values.length === 0 ||
    values.some((value) => !Number.isFinite(value) || value <= 0)
  ) {
    throw new Error("At least one positive numeric Mark value is required");
  }

  const width = 960;
  const height = 540;
  const margin = { top: 54, right: 36, bottom: 76, left: 88 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const minValue = Math.floor((Math.min(...values) - 0.05) * 100) / 100;
  const maxValue = Math.ceil((Math.max(...values) + 0.05) * 100) / 100;
  const valueRange = maxValue - minValue || 0.1;
  const points = values.map((value, index) => {
    const x =
      margin.left +
      (values.length === 1
        ? plotWidth / 2
        : (index * plotWidth) / (values.length - 1));
    const y = margin.top + ((maxValue - value) / valueRange) * plotHeight;
    return { x, y, value, index };
  });
  const gridLines = Array.from({ length: 6 }, (_unused, index) => {
    const y = margin.top + (index * plotHeight) / 5;
    const value = maxValue - (index * valueRange) / 5;
    return `<line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" stroke="#d7dee8" />
      <text x="${margin.left - 12}" y="${y + 5}" text-anchor="end" font-size="13" fill="#344054">${value.toFixed(2)}</text>`;
  }).join("");
  const labelStep = Math.max(1, Math.ceil(values.length / 10));
  const xLabels = points
    .filter(
      (point) =>
        point.index % labelStep === 0 || point.index === values.length - 1,
    )
    .map(
      (point) =>
        `<text x="${point.x}" y="${height - margin.bottom + 24}" text-anchor="middle" font-size="12" fill="#344054">${point.index + 1}</text>`,
    )
    .join("");
  const linePoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const circles = points
    .map(
      (point) =>
        `<circle cx="${point.x}" cy="${point.y}" r="3.5" fill="#1769aa" />`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="white" />
    <text x="${width / 2}" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#101828">Women's high jump outdoor record progression</text>
    ${gridLines}
    <line x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}" stroke="#667085" />
    <line x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}" stroke="#667085" />
    <polyline points="${linePoints}" fill="none" stroke="#1769aa" stroke-width="2.5" />
    ${circles}
    ${xLabels}
    <text x="${width / 2}" y="${height - 16}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#101828">Record number</text>
    <text x="22" y="${height / 2}" transform="rotate(-90 22 ${height / 2})" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#101828">Mark (m)</text>
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
