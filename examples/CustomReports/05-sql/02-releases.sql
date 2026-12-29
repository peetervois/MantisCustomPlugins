SELECT project,
       release_name AS chart_x_release,
       COUNT(*) AS stories,
       ROUND(COALESCE(SUM(sp), 0), 1) AS total_sp,
       ROUND(COALESCE(SUM(CASE WHEN status >= 80 THEN sp ELSE 0 END), 0), 1) AS bar_completed,
       ROUND(COALESCE(SUM(CASE WHEN status < 80 THEN sp ELSE 0 END), 0), 1) AS bar_remaining,
       COUNT(*) - COUNT(sp) AS unestimated,
       ROUND(100 * SUM(CASE WHEN status >= 80 THEN sp ELSE 0 END)
             / NULLIF(SUM(sp), 0), 1) AS percent_complete
FROM (
  SELECT b.project_id, p.name AS project, b.target_version AS release_name, b.status,
         CASE WHEN TRIM(s.value) REGEXP '^([0-9]+([.,][0-9]+)?|[.,][0-9]+)$'
            THEN CAST(REPLACE(TRIM(s.value), ',', '.') AS DECIMAL(16,4)) END AS sp
  FROM mantis_bug_table b
  JOIN mantis_project_table p ON p.id = b.project_id
  JOIN mantis_custom_field_table f ON f.name = 'Points'
  JOIN mantis_custom_field_project_table fp
    ON fp.project_id = b.project_id AND fp.field_id = f.id
  LEFT JOIN mantis_custom_field_string_table s
    ON s.bug_id = b.id AND s.field_id = f.id
  WHERE b.target_version <> ''
) stories
GROUP BY project_id, project, release_name
ORDER BY project, release_name
