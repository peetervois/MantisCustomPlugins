WITH RECURSIVE calendar AS (
  SELECT CAST(:period_start AS DATE) AS report_day
  WHERE CAST(:period_start AS DATE) <= LEAST(CAST(:period_end AS DATE), CURRENT_DATE)
  UNION ALL
  SELECT DATE_ADD(report_day, INTERVAL 1 DAY)
  FROM calendar
  WHERE report_day < LEAST(CAST(:period_end AS DATE), CURRENT_DATE)
),
stories AS (
  SELECT b.id, b.status, b.date_submitted,
         CASE WHEN TRIM(s.value) REGEXP '^([0-9]+([.,][0-9]+)?|[.,][0-9]+)$'
            THEN CAST(REPLACE(TRIM(s.value), ',', '.') AS DECIMAL(16,4)) END AS sp
  FROM mantis_bug_table b
  JOIN mantis_custom_field_table f ON f.name = 'Points'
  JOIN mantis_custom_field_project_table fp
    ON fp.project_id = b.project_id AND fp.field_id = f.id
  LEFT JOIN mantis_custom_field_string_table s
    ON s.bug_id = b.id AND s.field_id = f.id
  WHERE b.project_id = 3
),
snapshots AS (
  SELECT c.report_day, i.sp,
         COALESCE((
           SELECT CAST(h.old_value AS UNSIGNED)
           FROM mantis_bug_history_table h
           WHERE h.bug_id = i.id AND h.type = 0 AND h.field_name = 'status'
             AND h.date_modified >= UNIX_TIMESTAMP(DATE_ADD(c.report_day, INTERVAL 1 DAY))
           ORDER BY h.date_modified, h.id LIMIT 1
         ), i.status) AS day_status
  FROM calendar c
  LEFT JOIN stories i ON i.date_submitted < UNIX_TIMESTAMP(DATE_ADD(c.report_day, INTERVAL 1 DAY))
),
daily AS (
  SELECT report_day,
         ROUND(COALESCE(SUM(sp), 0), 1) AS total_scope,
         ROUND(COALESCE(SUM(CASE WHEN day_status >= 80 THEN sp ELSE 0 END), 0), 1) AS completed
  FROM snapshots
  GROUP BY report_day
)
SELECT report_day AS chart_date_day,
       total_scope AS step_dashed_total_scope,
       completed AS step_area_completed,
       total_scope - completed AS value_remaining,
       ROUND(100 * completed / NULLIF(total_scope, 0), 1) AS percent_complete
FROM daily
ORDER BY report_day
