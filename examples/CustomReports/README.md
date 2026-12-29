# Custom Reports 2.2.0 · Story points in MantisBT

These seven reports follow 33 stories across three fictional projects. All seven use SQL aliases to select the axis, series and legend indicators.

## Follow a reopened story

On 15 December the Lantern Reef team reopened [Separate snapping shrimp from boat noise](03-projects/issue-lantern.png). Completed work fell from 22 to 14 points while scope stayed at 42.5. Compare the [original daily table](01-original/14-burnup-lantern-reef.png) with [the daily chart query](05-sql/06-burnup-lantern-reef.sql).

![Lantern Reef burnup with 14 completed and 28.5 remaining points on 15 December](02-burnup/lantern-reef-dec-15.png)

## Compare the projects

The [project summary](05-sql/01-summary.sql) separates open, resolved and closed points. Skywhale Post had five points left on 28 December. The Midnight Orchard had 29.

![Grouped bars show open, resolved and closed work across three projects](06-generic/01-summary.png)

## How can the chart show a percentage without changing the scale?

Skywhale Post finished 36 of 41 story points. The filled steps track completed points, and the dashed steps track scope. The SQL query also returns the five remaining points and the completion rate of 87.8%. These two indicators appear in the legend without stretching the Y axis to 87.8.

![Skywhale Post with a filled step chart, five remaining points and 87.8 percent completion](02-burnup/burnup-skywhale-post.png)

The [daily query](05-sql/05-burnup-skywhale-post.sql) calculates the readings in SQL. The same aliases work for other measures such as seats, bookings or costs.

```sql
SELECT report_day AS chart_date_day,
       total_scope AS step_dashed_total_scope,
       completed AS step_area_completed,
       total_scope - completed AS value_remaining,
       ROUND(100 * completed / NULLIF(total_scope, 0), 1) AS percent_complete
FROM daily
ORDER BY report_day
```

[Full report](02-burnup/burnup-skywhale-post-full.png) · [Mobile example](02-burnup/lantern-reef-mobile.png) · [A4 print](02-burnup/Lantern-Reef-print.pdf)

## Run the reports

Each saved query opts in with exactly one axis and at least one plotted series. For the daily reports, enable **Period as parameter** and use 1–28 December 2026. Leave it off for the other reports. See the [SQL alias guide](../../plugins/CustomReports/README.md) for all available styles.

| Query | What to look for | Report | Data |
| --- | --- | --- | --- |
| [01 · Project status](05-sql/01-summary.sql) | Open, resolved and closed points. The legend shows the percentage complete. | [Screenshot](06-generic/01-summary.png) · [SVG](06-generic/01-summary.svg) | [CSV](04-exports/01-summary.csv) |
| [02 · Release progress](05-sql/02-releases.sql) | Completed and remaining points for six releases | [Screenshot](06-generic/02-releases.png) · [SVG](06-generic/02-releases.svg) | [CSV](04-exports/02-releases.csv) |
| [03 · Waiting for estimates](05-sql/03-unestimated.sql) | Days since submission for open stories without an estimate. Values change with the database date. | [Screenshot](06-generic/03-unestimated.png) · [SVG](06-generic/03-unestimated.svg) | [CSV](04-exports/03-unestimated.csv) |
| [04 · Story book](05-sql/04-stories.sql) | Points per story. Missing estimates leave gaps. [Filter by project and status](06-generic/story-filter.png). | [Screenshot](06-generic/04-stories.png) · [SVG](06-generic/04-stories.svg) | [CSV](04-exports/04-stories.csv) |
| [05 · Skywhale Post](05-sql/05-burnup-skywhale-post.sql) | Daily scope, completed points, remaining points and completion percentage | [Screenshot](02-burnup/burnup-skywhale-post.png) · [SVG](02-burnup/burnup-skywhale-post.svg) | [CSV](04-exports/05-burnup-skywhale-post.csv) |
| [06 · Lantern Reef](05-sql/06-burnup-lantern-reef.sql) | The eight-point drop on 15 December | [Screenshot](02-burnup/lantern-reef-dec-15.png) · [SVG](02-burnup/burnup-lantern-reef.svg) | [CSV](04-exports/06-burnup-lantern-reef.csv) |
| [07 · The Midnight Orchard](05-sql/07-burnup-the-midnight-orchard.sql) | The team finishes 26 out of 55 points | [Screenshot](02-burnup/burnup-the-midnight-orchard.png) · [SVG](02-burnup/burnup-the-midnight-orchard.svg) | [CSV](04-exports/07-burnup-the-midnight-orchard.csv) |

## Project totals on 28 December 2026

| Project | Estimated | Completed | Remaining | Completion | Images |
| --- | ---: | ---: | ---: | ---: | --- |
| Skywhale Post | 41 | 36 | 5 | 87.8% | [Stories](03-projects/stories-skywhale.png) · [2.1.0 table](01-original/13-burnup-skywhale-post.png) · [Burnup](02-burnup/burnup-skywhale-post-full.png) · [SVG](02-burnup/burnup-skywhale-post.svg) |
| Lantern Reef | 56 | 29.5 | 26.5 | 52.7% | [Stories](03-projects/stories-lantern.png) · [2.1.0 table](01-original/14-burnup-lantern-reef.png) · [Burnup](02-burnup/burnup-lantern-reef-full.png) · [SVG](02-burnup/burnup-lantern-reef.svg) |
| The Midnight Orchard | 55 | 26 | 29 | 47.3% | [Stories](03-projects/stories-orchard.png) · [2.1.0 table](01-original/15-burnup-the-midnight-orchard.png) · [Burnup](02-burnup/burnup-the-midnight-orchard-full.png) · [SVG](02-burnup/burnup-the-midnight-orchard.svg) |
| Total | 152 | 91.5 | 60.5 | 60.2% | [Project summary](06-generic/01-summary.png) |

Each project has eleven stories, two target versions and one story awaiting an estimate. A missing estimate contributes no points. The demo uses a [floating-point custom field called Points](03-projects/points-field.png). The daily query uses current estimates and project membership. The end-of-day status is reconstructed from history. A resolved or closed story counts toward completed work. With a different workflow, adjust the threshold of 80. The demo rounds to one decimal place.

## Reproduce the demo in a disposable database

The captures use MantisBT 2.29.0, PHP 8.4.27, MariaDB 11.8.9 and Chromium 156. The daily reports cover **1–28 December 2026** in UTC. The waiting-time report was captured on 29 December 2026.

1. Install MantisBT with the default table names and UTC. Copy [CustomReports](../../plugins/CustomReports/) into the MantisBT `plugins/` directory and install it through **Manage → Manage Plugins**. Set both plugin access thresholds to administrator.
2. The plugin creates the reports table automatically. The [missing table screenshot](01-original/00-fresh-install-missing-table.png) and [manual table script](05-sql/00-demo-table.sql) document the original 2.1.0 release only. Skip that script for this revision.
3. **Use an empty test database only.** The fixtures assume administrator ID 1, the global General category and empty project, issue, custom field and report tables. They insert fixed IDs. Import [00-demo-stories.sql](05-sql/00-demo-stories.sql) followed by [00-demo-reports.sql](05-sql/00-demo-reports.sql) with the MariaDB client. Keep these setup scripts out of the report editor.
4. To enter the reports by hand, skip the report seed in step 3. Paste queries **01–07** separately under **Manage reports**. Enable **Period as parameter** for **05–07** only. The [report list](05-sql/reports.json) gives the exact names and settings.
5. For a daily report, enter `2026-12-01` through `2026-12-28`. The query caps the end date at the database's current day. MariaDB must support recursive common table expressions and the recursion limit must cover the selected range.

Keep the demo restricted to administrators. The sample queries read data directly and do not apply the current viewer's project and private issue permissions.

## Files in this directory

| Directory | Contents |
| --- | --- |
| [01-original](01-original/) | Original 2.1.0 [settings](01-original/01-configuration.png), [report list](01-original/05-manage-reports.png), [add](01-original/03-new-report.png), [edit](01-original/06-edit-period-report.png), [selection](01-original/07-select-report.png), [date parameters](01-original/08-period-parameters.png) and [filtering](01-original/16-filter-and-sort.png) |
| [02-burnup](02-burnup/) | Daily SVG charts, [mobile view](02-burnup/lantern-reef-mobile.png), [filtered dates](02-burnup/lantern-reef-filtered.png) and an [A4 print](02-burnup/Lantern-Reef-print.pdf) |
| [03-projects](03-projects/) | Project setup, individual issues and [fictional story histories](03-projects/stories.json). Day zero is 1 December 2026. |
| [04-exports](04-exports/) | CSV downloads for reports 01–07 |
| [05-sql](05-sql/) | Individual report queries and setup scripts |
| [06-generic](06-generic/) | The four category reports and their SVGs |

The daily queries return 28 rows per project. All 84 snapshots matched the fictional story histories. The seven CSV downloads include the SQL aliases and all table columns. The browser produces the PDF through print.
