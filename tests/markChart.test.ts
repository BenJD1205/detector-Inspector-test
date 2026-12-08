import {
  extractOutdoorMarkValues,
  fetchWikipediaHtml,
  renderMarkChartPng,
} from "../src/markChart";

const wikipediaHtml = `
  <h2><span class="mw-headline">Record progression</span></h2>
  <h3><span class="mw-headline">Indoor</span></h3>
  <table class="wikitable">
    <tr><th>Mark</th><th>Athlete</th><th>Date</th><th>Venue</th></tr>
    <tr><td>1.482 m (4 ft 10 in)</td><td>Indoor athlete</td><td>1926</td><td>Boston</td></tr>
  </table>
  <h3><span class="mw-headline">Outdoor</span></h3>
  <table class="wikitable">
    <tr><th>Mark</th><th>Athlete</th><th>Date</th><th>Venue</th></tr>
    <tr><td>1.46 m (4 ft 9¼ in)</td><td>Nancy Voorhees</td><td>1922</td><td>Simsbury</td></tr>
    <tr><td rowspan="2">1.485 m (4 ft 10¼ in)</td><td>Elizabeth Stine</td><td>1923</td><td>Leonia</td></tr>
    <tr><td>Sophie Eliott-Lynn</td><td>1923</td><td>Brentwood</td></tr>
    <tr><td>1.524 m (5 ft 0 in)</td><td>Phyllis Green</td><td>1925</td><td>London</td></tr>
  </table>
`;

describe("Generate a chart from the outdoor record progression table", () => {
  it("it should given indoor and outdoor tables, When generating a chart, Then only outdoor Mark values in metres are plotted", async () => {
    const values = extractOutdoorMarkValues(wikipediaHtml);
    expect(values).toEqual([1.46, 1.485, 1.485, 1.524]);
    const png = await renderMarkChartPng(values);

    expect(png.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
  });

  it("it should rejects URLs outside English Wikipedia", async () => {
    await expect(
      fetchWikipediaHtml("http://127.0.0.1/wiki/example"),
    ).rejects.toThrow("Only HTTPS en.wikipedia.org article URLs are supported");
  });

  it("it should rejects a page without the requested progression table", () => {
    expect(() => extractOutdoorMarkValues("<h1>No records here</h1>")).toThrow(
      "Outdoor record progression table was not found",
    );
  });
});
