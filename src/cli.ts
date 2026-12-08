import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  extractOutdoorMarkValues,
  fetchWikipediaHtml,
  renderMarkChartPng,
} from "./markChart";

/**
 * Main function to execute the chart generation script.
 */
async function main(): Promise<void> {
  const [pageUrl, requestedOutputPath] = process.argv.slice(2);
  if (!pageUrl) {
    throw new Error("Usage: yarn chart <Wikipedia URL> [output.png]");
  }

  const html = await fetchWikipediaHtml(pageUrl);
  const values = extractOutdoorMarkValues(html);
  const png = await renderMarkChartPng(values);
  const outputPath = resolve(requestedOutputPath ?? "mark-values.png");

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, png);
  console.log(`Saved ${values.length} Mark values to ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
