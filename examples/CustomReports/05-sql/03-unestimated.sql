SELECT b.id AS chart_x_story_id,
       p.name AS project,
       b.summary AS story,
       b.target_version AS target_version,
       DATE(FROM_UNIXTIME(b.date_submitted)) AS submitted,
       DATEDIFF(CURRENT_DATE, FROM_UNIXTIME(b.date_submitted)) AS bar_days_waiting
FROM mantis_bug_table b
JOIN mantis_project_table p ON p.id = b.project_id
JOIN mantis_custom_field_table f ON f.name = 'Points'
JOIN mantis_custom_field_project_table fp
  ON fp.project_id = b.project_id AND fp.field_id = f.id
LEFT JOIN mantis_custom_field_string_table s
  ON s.bug_id = b.id AND s.field_id = f.id
WHERE b.status < 80 AND (CASE WHEN TRIM(s.value) REGEXP '^([0-9]+([.,][0-9]+)?|[.,][0-9]+)$'
            THEN CAST(REPLACE(TRIM(s.value), ',', '.') AS DECIMAL(16,4)) END) IS NULL
ORDER BY p.name, b.id
