SELECT id AS chart_x_story_id,
       project,
       story,
       target_version,
       CASE WHEN status >= 90 THEN 'Closed' WHEN status >= 80 THEN 'Resolved'
            WHEN resolution = 30 THEN 'Reopened' ELSE 'Open' END AS status,
       sp AS bar_points,
       CASE WHEN sp IS NULL THEN 'Unestimated' ELSE '' END AS note
FROM (
  SELECT b.id, p.name AS project, b.summary AS story, b.target_version, b.status, b.resolution,
         CASE WHEN TRIM(s.value) REGEXP '^([0-9]+([.,][0-9]+)?|[.,][0-9]+)$'
            THEN CAST(REPLACE(TRIM(s.value), ',', '.') AS DECIMAL(16,4)) END AS sp
  FROM mantis_bug_table b
  JOIN mantis_project_table p ON p.id = b.project_id
  JOIN mantis_custom_field_table f ON f.name = 'Points'
  JOIN mantis_custom_field_project_table fp
    ON fp.project_id = b.project_id AND fp.field_id = f.id
  LEFT JOIN mantis_custom_field_string_table s
    ON s.bug_id = b.id AND s.field_id = f.id
) stories
ORDER BY project, id
