<?php
require_once __DIR__ . '/../../plugins/CustomReports/CustomReports.API.php';

function check_sort( $p_condition, $p_message ) {
    if ( !$p_condition ) {
        fwrite( STDERR, $p_message . PHP_EOL );
        exit( 1 );
    }
}

$cases = json_decode( file_get_contents( __DIR__ . '/sort-cases.json' ), true );
check_sort( is_array( $cases ), 'Cannot read sorting fixtures' );
foreach ( $cases as $case ) {
    $ranks = array();
    foreach ( $case['groups'] as $rank => $group ) {
        foreach ( $group as $index ) $ranks[$index] = $rank;
    }
    check_sort( count( $ranks ) === count( $case['values'] ), $case['name'] . ': incomplete fixture' );
    foreach ( $case['values'] as $i => $a ) {
        foreach ( $case['values'] as $j => $b ) {
            check_sort( custom_reports_compare_values( $a, $b ) === ( $ranks[$i] <=> $ranks[$j] ),
                $case['name'] . ': compare ' . json_encode( array( $a, $b ) ) );
        }
    }
    foreach ( array( 'asc', 'desc' ) as $direction ) {
        $rows = array();
        foreach ( $case['values'] as $index => $value ) {
            $rows[] = array( 'value' => $value, 'sql_index' => $index );
        }
        $original = $rows;
        custom_reports_sort_rows( $rows, 99, $direction );
        check_sort( $rows === $original, 'Invalid column must preserve SQL order' );
        custom_reports_sort_rows( $rows, 0, $direction );
        $groups = $direction === 'asc' ? $case['groups'] : array_reverse( $case['groups'] );
        $expected = array();
        foreach ( $groups as $group ) $expected = array_merge( $expected, $group );
        check_sort( array_column( $rows, 'sql_index' ) === $expected, $case['name'] . ': ' . $direction );
    }
}
$empty = array();
custom_reports_sort_rows( $empty, 0, 'asc' );
check_sort( $empty === array(), 'Empty result must remain empty' );
echo 'CustomReports PHP sorting checks passed (' . count( $cases ) . " cases).\n";
