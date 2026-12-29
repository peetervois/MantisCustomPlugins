# 🐛 MantisBT Custom Reports

**Version 2.2.0** *Compatible with MantisBT 2.X*

**Author:** Cristobal Montenegro ([@cristobalmontenegro](https://github.com/cristobalmontenegro)) / Based on the work of Vincent Sels

---

## 🇬🇧 English Documentation

### Description

A powerful plugin for Mantis Bug Tracker that allows administrators to create, manage, and view custom SQL reports directly from the MantisBT interface. This plugin is especially useful for extracting specific metrics, consolidating case data, and generating tailored views for stakeholders without needing external database access.

### Features

- **Custom SQL Queries**: Execute tailored SQL queries directly against your MantisBT database.
- **Integrated Menu**: Adds a dedicated "Custom Reports" option to the MantisBT main menu.
- **Dual Access Control**: Two separate threshold levels for fine-grained permissions:
    - **Admin Threshold**: Controls who can create, edit, and delete reports and access plugin configuration.
    - **View Threshold**: Controls who can see the menu item and run/view reports.
- **Date Range Parameters**: Use `:period_start` and `:period_end` placeholders in your SQL queries to let users filter by date ranges.
- **Smart Filter**: Client-side filtering of report results with support for exclusion terms (prefix with `-`).
- **Column Sorting**: Click column headers to sort report results ascending or descending.
- **CSV Export**: Export report results to CSV (semicolon-delimited, UTF-8 with BOM for Excel compatibility).
- **SQL Security**: Automatically blocks queries containing DDL/DCL keywords (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, TRUNCATE) — only SELECT queries are allowed.
- **CSRF Protection**: All forms include CSRF token validation.

### SQL-driven SVG charts

A report draws a chart when its result has **one X axis** and **at least one plotted series**. Give each column a unique alias. The plugin reads the same rows as the table and draws the SVG in the browser. Reports without a chart definition keep their ordinary table and CSV output.

#### Try a chart without project data

In **Manage reports**, create an administrator-only report. Leave **Period as parameter** off, paste this query, save it and load the report.

```sql
SELECT sample_day AS chart_date_day,
       seats AS step_dashed_capacity,
       booked AS step_area_booked,
       seats - booked AS value_available,
       ROUND(100 * booked / NULLIF(seats, 0), 1) AS percent_occupancy
FROM (
  SELECT '2026-12-01' AS sample_day, 40 AS seats, 12 AS booked
  UNION ALL SELECT '2026-12-02', 40, 25
  UNION ALL SELECT '2026-12-03', 50, 23
  UNION ALL SELECT '2026-12-04', 50, 36
) AS bookings
ORDER BY sample_day
```

The dashed steps show capacity and the shaded steps show bookings. On 4 December the legend shows 14 seats available and 72% occupancy. Change `value_available` to `step_available` to plot the available seats as a third series.

#### Choose the columns

Aliases are case insensitive. The part after the prefix becomes the label, with spaces in place of underscores. For example, `step_dashed_total_scope` displays as **Total scope**. The order of the columns in the query determines the legend order.

| Alias | Meaning |
| --- | --- |
| `chart_date` or `chart_date_day` | One unique ISO date (`YYYY-MM-DD`) per row. Dates are plotted chronologically with calendar spacing. |
| `chart_x` or `chart_x_project` | One nonempty category per row. Categories have equal spacing and follow SQL order. Use `ORDER BY` for a stable order. |
| `line_name` | Straight line segments |
| `dashed_name` | Dashed line segments |
| `area_name` | Line shaded down to the zero baseline |
| `step_name` | Hold each reading until the next observation |
| `step_dashed_name` | Dashed steps |
| `step_area_name` | Steps shaded to the zero baseline |
| `bar_name` | Vertical bars, grouped when the query returns several bar series |
| `value_name` | Numeric reading in the legend only |
| `percent_name` | Percentage in the legend only. SQL supplies the percentage on a 0–100 scale. The chart appends `%`. |
| `hidden_name` | Helper excluded from the chart, HTML table, filter and CSV when the result defines a chart |
| Other columns | Table and CSV only |

Use the same unit for all plotted series. They share a Y axis that includes zero. The legend can show other units using `value_` and `percent_`. These indicators do not affect the scale or count as plotted series. SQL supplies every reading, including differences and percentages.

Signed numbers and decimals are supported. A `NULL` or blank reading leaves a gap. Invalid or duplicate dates and nonnumeric readings leave the table available without a chart. Plain reports retain all columns, so keep sensitive data out of the query.

#### Story point examples

The examples use MariaDB, standard MantisBT table names and a numeric custom field named `Points`. Create each report in **Manage reports** and paste the query from the linked file. Keep access restricted to administrators until you have reviewed the data the query returns. The examples do not apply the viewer's project or private issue permissions.

| SQL file | Period as parameter | What the report shows |
| --- | --- | --- |
| [burnup.sql](examples/burnup.sql) | On | Dashed scope and shaded completed work. SQL computes remaining points and completion percentage for the legend. |
| [burnup-burndown.sql](examples/burnup-burndown.sql) | On | Total scope, completed points and remaining points as three stepped lines. Reopening an issue moves its points back to the remaining series. |
| [points-by-project.sql](examples/points-by-project.sql) | Off | Grouped bars for completed and remaining points across projects with issues and a linked `Points` field. The total stays in the table and CSV. |

For the daily reports, set `b.project_id = 2` to the desired project ID. Start with a short date range. The queries use recursive common table expressions, so keep the range within the database recursion limit. The last day is capped at the database's current date.

The daily queries reconstruct status at the end of each day in the database time zone. They use current estimates and project membership for all dates. Deleted issues and previous estimates cannot be recovered. The examples count statuses of 80 or higher as completed, ignore missing estimates in point totals and round points to one decimal place.

#### Inspect and export

Hover over the chart or focus it and use the arrow keys. Escape returns to the last reading. Filtering redraws the chart and leaves gaps for excluded rows. Sorting the table preserves the axis order. **Hide table** also hides the table in browser print. To save a PDF, use the browser's print dialog. **Export to Excel** downloads the filtered and sorted CSV with its SQL aliases.

#### Check the chart configuration

Run `php tests/CustomReports/chart-columns.php` from the repository root. The [test guide](../../tests/CustomReports/README.md) explains how the [test](../../tests/CustomReports/chart-columns.php) checks column roles, labels, hidden fields and table-only results.

### Requirements

- **MantisBT**: Version 2.0.0 or higher.

### Installation

1. Download or clone this repository to your local machine.
2. Ensure the main plugin folder is named exactly **CustomReports**.
3. Move the `CustomReports` folder into the `plugins/` directory of your MantisBT installation.
4. Log into MantisBT with Administrator privileges.
5. Navigate to **Manage** -> **Manage Plugins**.
6. Locate "Custom Reports" in the list of Available Plugins.
7. Click the **Install** button.

For an existing 2.1.1 installation, replace the plugin files. No schema change is needed. The sample queries are optional and are not installed as reports automatically.

### Configuration

After installation, click on the plugin name in **Manage Plugins** to access the configuration dashboard. The plugin provides a tabbed interface:

-   **Plugin Configuration**: Set the two access thresholds:
    -   **Admin Threshold**: Minimum access level to manage reports (create/edit/delete) and configure the plugin.
    -   **View Threshold**: Minimum access level to see the "Custom Reports" menu and run/view reports.
-   **Manage Reports**: Create, edit, and delete SQL reports. Each report has:
    -   **Name**: A descriptive name for the report.
    -   **View Threshold**: Per-report access level for viewing.
    -   **SQL Query**: The SELECT query to execute. Use `:period_start` and `:period_end` as date placeholders.
    -   **Include Period**: Enable date range parameter inputs for this report.

---

## 🇪🇸 Documentación en Español

### Descripción

Un potente plugin para Mantis Bug Tracker que permite a los administradores crear, administrar y visualizar reportes SQL personalizados directamente desde la interfaz de MantisBT. Este plugin es especialmente útil para extraer métricas específicas, consolidar datos de casos y generar vistas adaptadas a las necesidades de la organización sin requerir acceso directo a la base de datos.

### Características

- **Consultas SQL Personalizadas**: Permite la ejecución de queries a medida en la base de datos de Mantis.
- **Menú Integrado**: Agrega la opción "Custom Reports" al menú principal de MantisBT.
- **Control de Acceso Dual**: Dos niveles de umbral separados para permisos granulares:
    -   **Umbral de Administración**: Controla quién puede crear, editar y eliminar reportes y acceder a la configuración.
    -   **Umbral de Lectura**: Controla quién puede ver el menú y ejecutar/visualizar reportes.
- **Parámetros de Rango de Fechas**: Usa los marcadores `:period_start` y `:period_end` en tus queries SQL para permitir a los usuarios filtrar por rangos de fecha.
- **Filtro Inteligente**: Filtrado del lado del cliente de los resultados con soporte para términos de exclusión (prefijo `-`).
- **Ordenamiento por Columnas**: Haz clic en los encabezados de columna para ordenar resultados ascendente o descendente.
- **Exportación CSV**: Exporta resultados a CSV (delimitado por punto y coma, UTF-8 con BOM para compatibilidad con Excel).
- **Seguridad SQL**: Bloquea automáticamente queries que contengan palabras clave DDL/DCL (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, TRUNCATE) — solo se permiten queries SELECT.
- **Protección CSRF**: Todos los formularios incluyen validación de token CSRF.

### Gráficos SVG definidos por SQL

El reporte muestra un gráfico si la consulta devuelve **un solo eje X** y **al menos una serie para dibujar**. El navegador genera el SVG a partir de las filas de la tabla. Los reportes sin una definición de gráfico conservan la tabla y la exportación CSV.

Para probarlo sin datos del proyecto, crea un reporte para administradores en **Administrar Reportes**. Desactiva el período y pega la [consulta de reservas](#try-a-chart-without-project-data). El 4 de diciembre quedan 14 plazas libres y la ocupación es del 72%. Cambia `value_available` por `step_available` para dibujar las plazas libres como una tercera serie.

#### Elegir las columnas

Usa un alias único por columna. El plugin reconoce los prefijos en mayúsculas o minúsculas. La leyenda sigue el orden de las columnas y sustituye los guiones bajos del nombre por espacios.

| Alias | Función |
| --- | --- |
| `chart_date` o `chart_date_dia` | Una fecha ISO única (`YYYY-MM-DD`) por fila. El eje respeta el orden cronológico y la distancia entre fechas. |
| `chart_x` o `chart_x_proyecto` | Una categoría por fila en el orden de la consulta. Usa `ORDER BY` para fijar el orden. |
| `line_nombre`, `dashed_nombre`, `area_nombre` | Línea continua, línea discontinua o línea con el área sombreada hasta cero |
| `step_nombre`, `step_dashed_nombre`, `step_area_nombre` | Escalones continuos, discontinuos o con el área sombreada hasta cero |
| `bar_nombre` | Barras verticales que se agrupan cuando hay varias series de barras |
| `value_nombre` | Indicador numérico en la leyenda |
| `percent_nombre` | Porcentaje en la leyenda. La consulta calcula el porcentaje en una escala de 0 a 100 y el gráfico añade `%`. |
| `hidden_nombre` | Campo auxiliar que se omite del gráfico, de la tabla, del filtro y del CSV cuando la consulta define un gráfico |
| Otras columnas | Solo tabla y CSV |

Las series comparten un eje Y que incluye el cero. Usa la misma unidad en todas ellas. Los indicadores `value_` y `percent_` aparecen en la leyenda sin modificar la escala. Por sí solos no activan el gráfico. Puedes usar números negativos y decimales. Los valores nulos o vacíos dejan un hueco. Los reportes sin gráfico conservan todas las columnas, así que evita incluir datos confidenciales.

#### Ejemplos con puntos de historia

Los ejemplos usan MariaDB, los nombres de tabla predeterminados de MantisBT y el campo numérico `Points`. Pega cada consulta en un reporte independiente. Restringe el acceso a administradores hasta revisar los datos de proyectos e incidencias privadas. Estas consultas no aplican los permisos individuales de cada usuario.

| Consulta | Período | Resultado |
| --- | --- | --- |
| [burnup.sql](examples/burnup.sql) | Activado | Alcance total y trabajo completado. La consulta calcula los puntos pendientes y el porcentaje completado para la leyenda. |
| [burnup-burndown.sql](examples/burnup-burndown.sql) | Activado | Tres líneas escalonadas para el alcance, el trabajo completado y el trabajo pendiente. |
| [points-by-project.sql](examples/points-by-project.sql) | Desactivado | Barras agrupadas con los puntos completados y pendientes por proyecto. El total se conserva en la tabla y el CSV. |

En las consultas diarias, ajusta el ID del proyecto en `b.project_id = 2`. Elige un período corto que respete el límite de recursión de la base de datos. La fecha final se limita al día actual. El historial permite reconstruir el estado al cierre de cada día según la zona horaria de la base de datos. Se usan las estimaciones y los proyectos actuales. Los ejemplos consideran completados los estados a partir de 80 y omiten las estimaciones vacías al sumar los puntos.

#### Consultar y exportar

Mueve el puntero sobre el gráfico o usa las flechas del teclado con el gráfico seleccionado. Escape vuelve al último dato. El filtro deja huecos en las filas excluidas y la ordenación de la tabla conserva el orden del eje X. Puedes ocultar la tabla antes de imprimir desde el navegador para guardar un PDF. La exportación a Excel descarga un CSV con el filtro y el orden seleccionados.

#### Comprobar la configuración de los gráficos

Desde la raíz del repositorio, ejecuta `php tests/CustomReports/chart-columns.php`. La [guía de pruebas](../../tests/CustomReports/README.md) explica cómo la [prueba](../../tests/CustomReports/chart-columns.php) comprueba los alias, los indicadores, los campos ocultos y los resultados que solo muestran una tabla.

### Requisitos

-   **MantisBT**: Versión 2.0.0 o superior.

### Instalación

1.  Descarga o clona este repositorio.
2.  Asegúrate de que la carpeta se llame **CustomReports**.
3.  Copia la carpeta `CustomReports` al directorio `plugins/` de tu instalación de MantisBT.
4.  Inicia sesión en MantisBT como Administrador.
5.  Ve a **Administrar** -> **Administrar Plugins**.
6.  Busca "Custom Reports" en la lista de plugins disponibles e instálalo.

Desde 2.1.1 basta con reemplazar los archivos del plugin. Los ejemplos se agregan manualmente.

### Configuración

Después de la instalación, haz clic en el nombre del plugin en **Administrar Plugins** para acceder al panel de configuración. El plugin proporciona una interfaz con pestañas:

-   **Configuración del Plugin**: Establece los dos umbrales de acceso:
    -   **Umbral de Administración**: Nivel mínimo de acceso para gestionar reportes (crear/editar/eliminar) y configurar el plugin.
    -   **Umbral de Lectura**: Nivel mínimo de acceso para ver el menú "Custom Reports" y ejecutar/visualizar reportes.
-   **Administrar Reportes**: Crea, edita y elimina reportes SQL. Cada reporte tiene:
    -   **Nombre**: Un nombre descriptivo para el reporte.
    -   **Umbral de Lectura**: Nivel de acceso por reporte para visualización.
    -   **Consulta SQL**: La query SELECT a ejecutar. Usa `:period_start` y `:period_end` como marcadores de fecha.
    -   **Incluir Período**: Habilita entradas de rango de fecha para este reporte.

---

### Change Log / Historial de Cambios

-   **2.2.0:** — Draw SVG charts from SQL aliases. Add stepped lines with optional dashes or shading, numeric and percentage indicators, a table toggle and three example queries.
-   **2.1.1:** — Create the reports table on install or upgrade if it is missing. Preserve existing reports across upgrades and reinstalls.
-   **2.1.0:** Security hardening — CSRF validation, SQL keyword blocking, date sanitization. Fixed HTML typo, replaced hardcoded Spanish strings. Added smart filter and column sorting.
-   **2.0.5:** Added smart filter UI, column sorting, AJAX-based period toggle.
-   **2.0.0:** Major rewrite with dual threshold system, report management CRUD, CSV export.
-   **1.0.5:** Added period parameters and date picker support.
-   **1.0.0:** Initial release with basic SQL report execution.

---

*Developed by [Cristobal Montenegro](https://github.com/cristobalmontenegro)*

---

## ☕ Support me / Apóyame

**EN:** If any of this was useful, you can buy me a coffee. Thanks for the support!

**ES:** Si te resultó útil, puedes invitarme un café. ¡Gracias por el apoyo!

<p align="center">
  <a href="https://ko-fi.com/cristobalmontenegro" target="_blank">
    <img height="36" style="border:0px;height:36px;" src="https://storage.ko-fi.com/cdn/kofi6.png?v=6" border="0" alt="Buy Me a Coffee at ko-fi.com" />
  </a>
</p>

---

## 👤 Author / Autoría

**Cristóbal Montenegro**  
GitHub: [@cristobalmontenegro](https://github.com/cristobalmontenegro)

---

## 📜 License / Licencia

MIT — see [`LICENSE`](../../LICENSE).
