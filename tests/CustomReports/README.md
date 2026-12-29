# Custom Reports column tests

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
