<?php
// Run from the repository root with php tests/CustomReports/chart-columns.php
require_once __DIR__ . '/../../plugins/CustomReports/CustomReports.API.php';

function check_chart( $p_condition, $p_message ) {
    if ( !$p_condition ) {
        fwrite( STDERR, $p_message . PHP_EOL );
        exit( 1 );
    }
}

// Without exactly one axis and at least one plotted series, keep the entire table.
foreach ( array(
    'empty result' => array(),
    'ordinary report' => array( array( 'hidden_id' => 1, 'name' => 'Reef' ) ),
    'unprefixed columns' => array( array( 'report_date' => '2026-12-01', 'total_scope' => 42, 'completed' => 14 ) ),
    'missing axis' => array( array( 'line_cost' => 2 ) ),
    'invalid axis' => array( array( 'chart_year' => 2026, 'line_cost' => 2 ) ),
    'missing series' => array( array( 'chart_date' => '2026-12-01', 'hidden_id' => 1 ) ),
    'unnamed series' => array( array( 'chart_x' => 'Reef', 'bar_' => 3 ) ),
    'metrics only' => array( array( 'chart_x' => 'Reef', 'value_cost' => 12, 'percent_paid' => 50, 'hidden_id' => 1 ) ),
    'mixed axes' => array( array( 'chart_date' => '2026-12-01', 'chart_x' => 'Reef', 'bar_work' => 3 ) ),
    'two category axes' => array( array( 'chart_x_name' => 'Reef', 'chart_x_id' => 1, 'bar_work' => 3 ) ),
) as $case => $rows ) {
    $original = $rows;
    check_chart( custom_reports_prepare_chart( $rows ) === null, 'Expected a table only for ' . $case );
    check_chart( $rows === $original, 'Unexpected changes to rows for ' . $case );
}

$rows = array(
    array( 'CHART_X_project' => 'Reef', 'Hidden_id' => 2, 'BaR_work' => 8, 'owner' => 'Sam' ),
    array( 'CHART_X_project' => 'Post', 'Hidden_id' => 1, 'BaR_work' => 5, 'owner' => 'Alex' ),
);
$chart = custom_reports_prepare_chart( $rows );
check_chart( $chart === array(
    'CHART_X_project' => array( 'type' => 'x', 'label' => 'Project' ),
    'BaR_work' => array( 'type' => 'bar', 'label' => 'Work' ),
), 'Match prefixes case-insensitively and keep the original column keys' );
check_chart( $rows === array(
    array( 'CHART_X_project' => 'Reef', 'BaR_work' => 8, 'owner' => 'Sam' ),
    array( 'CHART_X_project' => 'Post', 'BaR_work' => 5, 'owner' => 'Alex' ),
), 'Remove only the hidden helper from each result row' );

$rows = array( array(
    'chart_date' => '2026-12-01', 'line_cost_total' => 22, 'dashed_scope' => 42,
    'step_burnup' => 14, 'step_burndown' => 28, 'area_forecast' => null,
) );
$chart = custom_reports_prepare_chart( $rows );
check_chart( isset( $chart['chart_date'] ) && $chart['chart_date']['label'] === 'Date', 'Expected the default date label' );
check_chart( isset( $chart['line_cost_total'] ) && $chart['line_cost_total']['label'] === 'Cost total', 'Expected a readable series name' );
check_chart( array_column( $chart, 'type' ) === array( 'date', 'line', 'dashed', 'step', 'step', 'area' ),
    'Preserve every series in SQL order, including repeated types and null readings' );

$rows = array( array(
    'chart_date_day' => '2026-12-15', 'percent_complete' => '32.9',
    'step_dashed_total_scope' => '42.5', 'value_remaining' => '28.5', 'step_area_completed' => '14.0',
) );
$original = $rows;
$chart = custom_reports_prepare_chart( $rows );
check_chart( $chart === array(
    'chart_date_day' => array( 'type' => 'date', 'label' => 'Day' ),
    'percent_complete' => array( 'type' => 'percent', 'label' => 'Complete' ),
    'step_dashed_total_scope' => array( 'type' => 'step_dashed', 'label' => 'Total scope' ),
    'value_remaining' => array( 'type' => 'value', 'label' => 'Remaining' ),
    'step_area_completed' => array( 'type' => 'step_area', 'label' => 'Completed' ),
), 'Recognize compound prefixes and interleaved metrics in SELECT order' );
check_chart( $rows === $original, 'Keep numeric strings and SQL-computed metrics unchanged' );

echo "CustomReports chart column checks passed.\n";
