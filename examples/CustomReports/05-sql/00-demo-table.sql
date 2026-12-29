-- Demo setup only. Run once on an empty test installation of Custom Reports 2.1.0.
-- Standard MantisBT table prefixes, MariaDB or MySQL. Outside the report editor.
CREATE TABLE IF NOT EXISTS mantis_plugin_CustomReports_reports_table (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  view_threshold SMALLINT NOT NULL DEFAULT 90,
  query LONGTEXT NOT NULL,
  include_period TINYINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
