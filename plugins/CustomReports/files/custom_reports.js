// Keep this comparison in sync with custom_reports_compare_values in the API.
function customReportsCompareValues(a, b) {
    a = String(a == null ? '' : a).replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    b = String(b == null ? '' : b).replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    if (a === '' || b === '') return a === b ? 0 : (a === '' ? -1 : 1);

    var decimal = /^[+-]?(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)$/;
    var numA = decimal.test(a) ? Number(a.replace(',', '.')) : NaN;
    var numB = decimal.test(b) ? Number(b.replace(',', '.')) : NaN;
    var numericA = Number.isFinite(numA);
    var numericB = Number.isFinite(numB);
    if (numericA && numericB) return numA === numB ? 0 : (numA < numB ? -1 : 1);
    if (numericA !== numericB) return numericA ? -1 : 1;

    // Unicode code point order is locale independent; ISO dates sort chronologically.
    var charsA = Array.from(a);
    var charsB = Array.from(b);
    for (var i = 0; i < Math.min(charsA.length, charsB.length); i++) {
        var diff = charsA[i].codePointAt(0) - charsB[i].codePointAt(0);
        if (diff) return diff < 0 ? -1 : 1;
    }
    return charsA.length === charsB.length ? 0 : (charsA.length < charsB.length ? -1 : 1);
}

jQuery(document).ready(function() {
    // Equal values retain SQL order, even after sorting another column first.
    jQuery('#custom_report_table tbody tr').each(function(index) {
        jQuery(this).data('sort-index', index);
    });
    function activateCalendars() {
        var startInput = jQuery('#param_period_start');
        var endInput = jQuery('#param_period_end');

        if (typeof jQuery.fn.datepicker !== 'undefined') {
            jQuery('.datepicker').datepicker({ autoclose: true, todayHighlight: true, format: 'yyyy-mm-dd' });
        } else if (typeof jQuery.fn.datetimepicker !== 'undefined') {
            jQuery('.datepicker').datetimepicker({ format: 'YYYY-MM-DD', keepOpen: false });
        } else {
            startInput.attr('type', 'date');
            endInput.attr('type', 'date');
        }
    }

    jQuery(document).on('click', '.input-group-addon', function() {
        jQuery(this).parent().find('input').focus();
    });

    function checkPeriod() {
        var reportSelect = jQuery('#report_id_select');
        var reportId = reportSelect.val();
        var periodContainer = jQuery('#period_container');
        var ajaxUrl = reportSelect.attr('data-url');

        if(!reportId || !ajaxUrl) {
            periodContainer.hide();
            return;
        }

        jQuery.getJSON(ajaxUrl, { report_id: reportId })
            .done(function(data) {
                if (data && (data.include_period == 1 || data.include_period == "1")) {
                    periodContainer.css('display', 'inline-block');
                    activateCalendars(); 
                } else {
                    periodContainer.hide();
                }
            })
            .fail(function(jqXHR, textStatus, errorThrown) {
                console.error("Error en CustomReports AJAX: " + textStatus);
            });
    }

    jQuery('#report_id_select').change(checkPeriod);
    checkPeriod();
    activateCalendars();

    // ==========================================
    // NUEVO: ACTUALIZACIÓN DINÁMICA DE EXPORTACIÓN
    // ==========================================
    var exportBtn = jQuery('#export_btn');
    if (exportBtn.length) {
        exportBtn.data('base-url', exportBtn.attr('href')); // Guardar URL original
    }

    function updateExportUrl() {
        if (!exportBtn.length) return;
        
        var filterVal = encodeURIComponent(jQuery('#smart_filter').val() || '');
        var table = jQuery('#custom_report_table');
        var sortCol = table.data('sort-col');
        var sortDir = table.data('sort-dir');
        
        sortCol = (sortCol !== undefined) ? encodeURIComponent(sortCol) : '';
        sortDir = (sortDir !== undefined) ? encodeURIComponent(sortDir) : '';

        var newUrl = exportBtn.data('base-url') + '&filter=' + filterVal + '&sort_col=' + sortCol + '&sort_dir=' + sortDir;
        exportBtn.attr('href', newUrl);
    }

    // ==========================================
    // FILTRO INTELIGENTE
    // ==========================================
    jQuery('#smart_filter').on('input', function() {
        var searchText = jQuery(this).val().toLowerCase().trim();
        var tokens = searchText.split(/\s+/);

        if (searchText === '') {
            jQuery('#custom_report_table tbody tr').show();
        } else {
            jQuery('#custom_report_table tbody tr').each(function() {
                var rowText = Array.from(this.cells, cell => cell.textContent).join(' ').toLowerCase();
                var showRow = true;

                for (var i = 0; i < tokens.length; i++) {
                    var token = tokens[i];
                    if (token.startsWith('-') && token.length > 1) {
                        var term = token.substring(1);
                        if (rowText.indexOf(term) !== -1) { showRow = false; break; }
                    } else {
                        if (rowText.indexOf(token) === -1) { showRow = false; break; }
                    }
                }
                jQuery(this).toggle(showRow);
            });
        }
        updateExportUrl(); // Actualizar enlace Excel
    });

    // ==========================================
    // ORDENAMIENTO POR COLUMNAS
    // ==========================================
    jQuery('.cr-sortable-col').click(function() {
        var table = jQuery('#custom_report_table');
        var tbody = table.find('tbody');
        var rows = tbody.find('tr').toArray();
        var colIndex = jQuery(this).data('col');
        
        var isAsc = jQuery(this).hasClass('asc');
        var direction = isAsc ? -1 : 1; // -1 invierte, 1 normal
        
        // Reset iconos y clases visuales
        table.find('th i').removeClass('fa-sort-asc fa-sort-desc').addClass('fa-sort').css('color', '#ccc');
        table.find('th').removeClass('asc desc');
        
        // Asignar el nuevo orden visual
        if (isAsc) {
            jQuery(this).addClass('desc');
            jQuery(this).find('i').removeClass('fa-sort').addClass('fa-sort-desc').css('color', '#333');
            table.data('sort-dir', 'desc');
        } else {
            jQuery(this).addClass('asc');
            jQuery(this).find('i').removeClass('fa-sort').addClass('fa-sort-asc').css('color', '#333');
            table.data('sort-dir', 'asc');
        }
        table.data('sort-col', colIndex);

        // Función de ordenamiento
        rows.sort(function(a, b) {
            var valA = jQuery(a).children('td').eq(colIndex).text();
            var valB = jQuery(b).children('td').eq(colIndex).text();
            
            return customReportsCompareValues(valA, valB) * direction
                || jQuery(a).data('sort-index') - jQuery(b).data('sort-index');
        });
        
        // Renderizar nuevo orden
        jQuery.each(rows, function(index, row) {
            tbody.append(row); 
        });
        
        updateExportUrl(); // Actualizar enlace Excel
    });
});