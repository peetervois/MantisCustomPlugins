# Custom Reports column tests

## Table and CSV sorting

Run the same regression cases against the production JavaScript and PHP comparisons:

```sh
node tests/CustomReports/sorting.js
php tests/CustomReports/sorting.php
```

No additional packages or MantisBT installation are required. Both commands exit with status 1 on failure. The shared [fixtures](sort-cases.json) specify ordered groups of equal values. Tests check every pair and both sort directions, including SQL order for ties.

Sorting trims ASCII whitespace. Empty strings and NULL come first in ascending order, then finite signed decimal numbers (one dot or comma as the decimal separator, no grouping), then case-sensitive text in Unicode code point order. ISO `YYYY-MM-DD` dates therefore sort chronologically without date parsing. Exponents such as `1e2`, hexadecimal and malformed numbers remain text. Descending order reverses value comparisons and keeps SQL order for ties. Browser language and PHP locale do not change the result. Mixed columns use the same type order to keep the comparison transitive.

The cases cover decimal commas, negative numbers, numeric SQL values, blanks, same-year dates, leap day, digit suffixes, accents, supplementary Unicode characters, and the `1e2`/`20` regression. The JavaScript test also starts from reversed rows to check the tie breaker after a previous sort. The PHP test covers invalid columns and empty results.

## Chart columns

Run [chart-columns.php](chart-columns.php) from the repository root with PHP CLI. No MantisBT installation, database or test framework is required.

```sh
php tests/CustomReports/chart-columns.php
```

A successful run prints `CustomReports chart column checks passed.` and exits with status 0. A failed check writes its message to standard error and exits with status 1.

The test passes sample rows to [custom_reports_prepare_chart](../../plugins/CustomReports/CustomReports.API.php). It checks that a chart requires exactly one axis and at least one plotted series. It also checks labels, series order, stepped areas, dashed steps, display metrics and removal of hidden columns. Ordinary table results must remain unchanged.

The PHP test covers column handling. Browser rendering has a separate check below.

## SVG rendering

Open the local [chart-render.html](chart-render.html) file from a complete checkout in a modern browser. It loads the plugin's own JavaScript and CSS. No web server or package installation is required.

The page should show **PASS — SVG chart checks passed.** The fixture mixes two plotted series with two numeric indicators. The budget of 98,765 and the percentages must stay out of the plot, whose scale ends at 8. The checks cover dashed steps, area shading, legend order, keyboard inspection and the table toggle. A failed check displays the reason.

For an integration check in MantisBT, run the [example queries](../../plugins/CustomReports/examples/) and compare the filtered rows with the CSV download. Use browser print to inspect the PDF layout.
