<?php
define( 'PLUGIN_CR_PARAM_PERIOD_START', ':period_start' );
define( 'PLUGIN_CR_PARAM_PERIOD_END', ':period_end' );

function custom_reports_get_all() {
    $t_reports_table = plugin_table( 'reports' );
    $t_query = "SELECT * FROM $t_reports_table";
    $t_result = db_query( $t_query );
    $t_array = array();
    while ( $row = db_fetch_array( $t_result ) ) {
        $t_array[$row['id']] = $row;
    }
    return $t_array;
}

if ( !function_exists( 'strtotime_safe' ) ) {
    function strtotime_safe( $p_date, $p_allow_null = false ) {
        if( !$p_allow_null && ( $p_date == null || is_blank ( $p_date ) || $p_date === 1 ) ) {
            return date_get_null();
        }
        # Normalizamos la fecha para PHP
        $t_date = str_replace( '/', '-', $p_date );
        return strtotime( $t_date );
    }
}

if ( !function_exists( 'first_day_of_month' ) ) {
    function first_day_of_month( $p_add_months = 0, $p_format = null ) {
        if ( $p_format == null ) { $p_format = config_get( 'short_date_format' ); }
        return date( $p_format, mktime( 0, 0, 0, date( 'm' ) + $p_add_months, 1 ) );
    }
}

if ( !function_exists( 'last_day_of_month' ) ) {
    function last_day_of_month( $p_add_months = 0, $p_format = null ) {
        if ( $p_format == null ) { $p_format = config_get( 'short_date_format' ); }
        return date( $p_format, mktime( 0, 0, 0, date( 'm' ) + $p_add_months + 1, 0 ) );
    }
}

/** Keep in sync with customReportsCompareValues in custom_reports.js. */
function custom_reports_compare_values( $p_a, $p_b ) {
    $t_a = trim( (string)$p_a, " \t\r\n\f\v" );
    $t_b = trim( (string)$p_b, " \t\r\n\f\v" );
    if ( $t_a === '' || $t_b === '' ) {
        return $t_a === $t_b ? 0 : ( $t_a === '' ? -1 : 1 );
    }

    $t_decimal = '/^[+-]?(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)\z/';
    $t_num_a = (float)str_replace( ',', '.', $t_a );
    $t_num_b = (float)str_replace( ',', '.', $t_b );
    $t_numeric_a = preg_match( $t_decimal, $t_a ) && is_finite( $t_num_a );
    $t_numeric_b = preg_match( $t_decimal, $t_b ) && is_finite( $t_num_b );
    if ( $t_numeric_a && $t_numeric_b ) {
        return $t_num_a <=> $t_num_b;
    }
    if ( $t_numeric_a !== $t_numeric_b ) {
        return $t_numeric_a ? -1 : 1;
    }
    // UTF-8 byte order matches Unicode code point order, including ISO dates.
    return strcmp( $t_a, $t_b ) <=> 0;
}

/** Sort CSV rows with SQL order as the tie breaker, including on PHP 7. */
function custom_reports_sort_rows( &$p_rows, $p_column, $p_direction ) {
    if ( !$p_rows ) return;
    $t_keys = array_keys( $p_rows[0] );
    if ( !isset( $t_keys[$p_column] ) ) return;
    $t_key = $t_keys[$p_column];
    $t_direction = $p_direction === 'desc' ? -1 : 1;
    $t_order = array_keys( $p_rows );
    usort( $t_order, function( $a, $b ) use ( $p_rows, $t_key, $t_direction ) {
        return custom_reports_compare_values( $p_rows[$a][$t_key], $p_rows[$b][$t_key] ) * $t_direction
            ?: ( $a <=> $b );
    } );
    $p_rows = array_map( function( $p_index ) use ( $p_rows ) { return $p_rows[$p_index]; }, $t_order );
}

/**
 * Return chart roles keyed by result column. Omit helper columns before either
 * HTML or CSV processing so both use the same filter values and sort indexes.
 */
function custom_reports_prepare_chart( &$p_rows ) {
    if ( empty( $p_rows ) ) {
        return null;
    }

    $t_chart = array();
    $t_hidden = array();
    $t_axes = 0;
    $t_has_series = false;
    foreach ( array_keys( $p_rows[0] ) as $t_key ) {
        if ( preg_match( '/^chart_(date|x)(?:_(.+))?$/i', $t_key, $t_match ) ) {
            $t_axes++;
        } elseif ( preg_match( '/^(step_area|step_dashed|line|step|dashed|area|bar)_(.+)$/i', $t_key, $t_match ) ) {
            $t_has_series = true;
        } elseif ( preg_match( '/^hidden_.+/i', $t_key ) ) {
            $t_hidden[$t_key] = true;
            continue;
        } elseif ( !preg_match( '/^(value|percent)_(.+)$/i', $t_key, $t_match ) ) {
            continue;
        }
        $t_type = strtolower( $t_match[1] );
        $t_name = isset( $t_match[2] ) ? $t_match[2] : $t_type;
        $t_chart[$t_key] = array( 'type' => $t_type, 'label' => ucfirst( str_replace( '_', ' ', $t_name ) ) );
    }

    // Display-only metrics do not turn an ordinary table into a chart.
    if ( $t_axes !== 1 || !$t_has_series ) {
        return null;
    }
    if ( $t_hidden ) {
        foreach ( $p_rows as $t_index => $t_row ) {
            $p_rows[$t_index] = array_diff_key( $t_row, $t_hidden );
        }
    }
    return $t_chart;
}
