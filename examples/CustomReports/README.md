# Custom Reports 2.1.1 · Story points in MantisBT

These seven SQL reports follow 33 stories across three fictional projects. In this revision, Custom Reports creates its own reports table and displays results as tables. The screenshots in `01-original` show the original 2.1.0 table view. The SQL files here use explicit column aliases, so the headings in a new run may differ.

## Compare the projects

On 28 December, Skywhale Post had five points left. The Midnight Orchard had 29. Each team also had one story awaiting an estimate. [Story points by project](05-sql/01-summary.sql) counts these stories separately.

![Project summary with estimates, unestimated stories and completion percentages for three projects](01-original/09-summary.png)

## Inspect a release

[Release progress](05-sql/02-releases.sql) splits each project into two milestones. Skywhale Post finished every estimated point in First Flight. The five remaining points all belong to Winter Mail.

![Six releases with total, completed and remaining story points](01-original/10-releases.png)

## Follow a reopened story

On 15 December the Lantern Reef team reopened [Separate snapping shrimp from boat noise](03-projects/issue-lantern.png). Completed work fell from 22 to 14 points. Scope stayed at 42.5. Compare the original table with [the daily SQL query](05-sql/06-burnup-lantern-reef.sql) and [the exported data](04-exports/06-burnup-lantern-reef.csv).

![The original Lantern Reef table with daily scope and completed points](01-original/14-burnup-lantern-reef.png)

## Project totals on 28 December 2026

| Project | Estimated | Completed | Remaining | Completion | Images |
| --- | ---: | ---: | ---: | ---: | --- |
| Skywhale Post | 41 | 36 | 5 | 87.8% | [Stories](03-projects/stories-skywhale.png) · [Table](01-original/13-burnup-skywhale-post.png) |
| Lantern Reef | 56 | 29.5 | 26.5 | 52.7% | [Stories](03-projects/stories-lantern.png) · [Table](01-original/14-burnup-lantern-reef.png) |
| The Midnight Orchard | 55 | 26 | 29 | 47.3% | [Stories](03-projects/stories-orchard.png) · [Table](01-original/15-burnup-the-midnight-orchard.png) |
| Total | 152 | 91.5 | 60.5 | 60.2% | [Project summary](01-original/09-summary.png) |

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
| [03-projects](03-projects/) | Project setup, individual issues and [fictional story histories](03-projects/stories.json). Day zero is 1 December 2026. |
| [04-exports](04-exports/) | CSV downloads for reports 01–07 |
| [05-sql](05-sql/) | Individual report queries and setup scripts |

The daily queries return 28 rows per project. All 84 snapshots matched the fictional story histories.
