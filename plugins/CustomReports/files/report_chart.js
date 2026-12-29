/* Native SVG from report rows. The PHP column map is shared with the CSV export. */
(function () {
    'use strict';
    const host = document.querySelector('.cr-chart');
    const table = document.getElementById('custom_report_table');
    const toggle = document.getElementById('cr-toggle');
    if (!host || !table || !toggle) return;

    const labels = host.dataset;
    const columns = Array.from(table.tHead.rows[0].cells, (cell, index) => ({
        index, type: cell.dataset.chart, label: cell.dataset.label
    }));
    const axis = columns.find(c => c.type === 'date' || c.type === 'x');
    const dated = axis.type === 'date';
    const palette = ['#245fa7', '#007a61', '#c34b16', '#7549ad', '#0b7d94', '#9d3670', '#836508'];
    const ink = '#20344b', muted = '#50687f';
    // Keep SQL order in the legend. Only plotted columns receive a colour and affect the Y scale.
    const metrics = columns.filter(c => c.type && c !== axis);
    metrics.forEach((s, slot) => {
        s.slot = slot;
        s.displayOnly = s.type === 'value' || s.type === 'percent';
        s.color = ink;
    });
    const series = metrics.filter(s => !s.displayOnly);
    series.forEach((s, i) => {
        s.color = palette[i] || 'hsl(' + (i * 137.508 % 360) + ', 62%, 38%)';
        s.stepped = s.type === 'step' || s.type.startsWith('step_');
        s.dashed = s.type === 'dashed' || s.type === 'step_dashed';
        s.area = s.type === 'area' || s.type === 'step_area';
    });
    const bars = series.filter(s => s.type === 'bar');

    function reading(value) {
        if (!value) return null;
        return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN;
    }
    // Preserve query order for categories, independent of subsequent table sorts.
    const rows = [];
    for (const row of table.tBodies[0].rows) {
        const key = row.cells[axis.index].textContent.trim();
        const pos = dated ? Date.parse(key + 'T00:00:00Z') : rows.length;
        if (!key || !Number.isFinite(pos) || (dated && new Date(pos).toISOString().slice(0, 10) !== key)) return;
        const values = metrics.map(s => reading(row.cells[s.index].textContent.trim()));
        if (values.some(v => v !== null && !Number.isFinite(v))) return;
        rows.push({ row, key, pos, values });
    }
    if (dated) rows.sort((a, b) => a.pos - b.pos);
    if (!rows.length || rows.some((d, i) => i && d.pos === rows[i - 1].pos)) return;
    rows.forEach((d, i) => { d.index = i; });

    const locale = document.documentElement.lang || 'en';
    const number = new Intl.NumberFormat(locale, { maximumSignificantDigits: 10 });
    const format = (v, s) => v === null ? '—' : number.format(v) + (s.type === 'percent' ? '%' : '');
    const dateFormat = year => new Intl.DateTimeFormat(locale, {
        month: 'short', day: 'numeric', timeZone: 'UTC', year
    });
    const fullDate = dateFormat('numeric');
    const keyLabel = d => dated ? fullDate.format(d.pos) : d.key;
    const heading = d => !dated && axis.label !== 'X' ? axis.label + ' · ' + d.key : keyLabel(d);
    const font = '"Open Sans", Arial, sans-serif';
    const measure = document.createElement('canvas').getContext('2d');
    function size(label, px, weight = 400) {
        measure.font = weight + ' ' + px + 'px ' + font;
        return Math.ceil(measure.measureText(label).width);
    }
    function shorten(label, maxWidth, px, weight) {
        if (size(label, px, weight) <= maxWidth) return label;
        let lo = 0, hi = label.length;
        while (hi - lo > 1) {
            const mid = Math.floor((lo + hi) / 2);
            if (size(label.slice(0, mid) + '…', px, weight) <= maxWidth) lo = mid;
            else hi = mid;
        }
        return label.slice(0, lo) + '…';
    }

    function showTable(visible) {
        table.parentElement.hidden = !visible;
        toggle.setAttribute('aria-expanded', String(visible));
        toggle.textContent = visible ? toggle.dataset.hide : toggle.dataset.show;
    }
    toggle.addEventListener('click', () => showTable(table.parentElement.hidden));
    showTable(true);
    let printing = false;
    function draw() {
        const data = rows.filter(d => d.row.style.display !== 'none');
        let min = 0, max = 0, hasValue = false;
        for (const d of data) {
            for (const s of series) {
                const v = d.values[s.slot];
                if (v === null) continue;
                hasValue = true;
                min = Math.min(min, v);
                max = Math.max(max, v);
            }
        }
        host.hidden = !hasValue;
        // A filter with no matches must not strand the user with the table collapsed.
        if (!hasValue) showTable(true);
        toggle.hidden = !hasValue;
        if (host.hidden) {
            host.replaceChildren();
            return;
        }

        const first = data[0], last = data[data.length - 1];
        const width = printing ? 820 : Math.max(300, host.clientWidth);
        const compact = width < 670;
        const margin = compact ? 12 : 26;
        const labelSize = compact ? 11 : 13, valueSize = compact ? 18 : 23;
        const filtered = data.length < rows.length;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        function add(tag, attrs, value, parent = svg) {
            const node = document.createElementNS(svg.namespaceURI, tag);
            for (const key of Object.keys(attrs)) node.setAttribute(key, attrs[key]);
            if (value !== undefined) node.textContent = value;
            parent.appendChild(node);
            return node;
        }
        const text = (x, y, value, px = 13, fill = muted, anchor = 'start', weight = 400) =>
            add('text', { x, y, fill, 'font-size': px, 'font-weight': weight, 'text-anchor': anchor }, value);
        svg.setAttribute('font-family', font);
        svg.setAttribute('role', 'img');
        svg.setAttribute('tabindex', '0');
        svg.setAttribute('aria-labelledby', 'cr-chart-name cr-chart-summary');
        add('title', { id: 'cr-chart-name' }, labels.title);
        const summary = add('desc', { id: 'cr-chart-summary' });
        add('rect', { width: '100%', height: '100%', fill: '#fff' });

        // Wrap the legend according to the actual SQL labels and formatted values.
        const gap = compact ? 10 : 24;
        const space = width - 2 * margin;
        const lengths = metrics.map((s, i) => data.reduce((w, d) =>
            Math.max(w, size(format(d.values[i], s), valueSize, 600)),
            size(s.label, labelSize, 600) + (s.displayOnly ? 0 : 24)));
        const keyWidth = data.reduce((w, d) => Math.max(w, size(heading(d), 14, 600)), 0);
        const together = !compact && lengths.reduce((n, w) => n + w + gap, keyWidth) <= space;
        const available = together ? space - keyWidth - gap : space;
        const perRow = compact && metrics.length > 3 ? 2 : metrics.length;
        const preferred = Math.min(196, (available + gap) / perRow);
        let start = margin, rowY = 0;
        const readouts = metrics.map((s, i) => {
            const length = Math.min(available, Math.max(lengths[i], preferred - gap));
            if (start + length > margin + available + 0.1) {
                rowY += 58;
                start = margin;
            }
            const x = start;
            start += length + gap;
            if (s.type === 'bar') {
                add('rect', { x, y: rowY + 15, width: 15, height: 12, fill: s.color, rx: 1 });
            } else if (!s.displayOnly) {
                add('line', { x1: x, x2: x + 18, y1: rowY + 21, y2: rowY + 21,
                    stroke: s.color, 'stroke-width': 3, 'stroke-dasharray': s.dashed ? '7 3' : 'none' });
            }
            const inset = s.displayOnly ? 0 : 24;
            text(x + inset, rowY + 25, shorten(s.label, length - inset, labelSize, 600),
                labelSize, muted, 'start', 600);
            return text(x, rowY + 53, '', valueSize, s.color, 'start', 600);
        });
        const keyY = together ? 40 : rowY + 78;
        const current = text(width - margin, keyY, '', 14, muted, 'end', 600);
        const top = rowY + (together ? 83 : 102) + (filtered ? 22 : 0);
        if (filtered) text(margin, top - 15, labels.filtered + ' (' + data.length + '/' + rows.length + ')', 12);
        const bottom = top + (printing ? 201 : compact ? 190 : 242);
        const height = bottom + 46;
        svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);

        // Align all series to one numeric scale, including the zero baseline.
        const target = (max - min || 1) / 5;
        const scale = Math.pow(10, Math.floor(Math.log10(target)));
        const step = ([1, 2, 2.5, 5].find(n => n * scale >= target) || 10) * scale;
        const lo = Math.floor(min / step), hi = Math.ceil((min === max ? 1 : max) / step);
        if (!Number.isFinite(hi - lo) || hi === lo) {
            host.hidden = toggle.hidden = true;
            return;
        }
        const y = v => bottom - (bottom - top) * (v / step - lo) / (hi - lo);
        const left = Math.max(compact ? 38 : 62, 16 + Math.max(size(number.format(lo * step), 12),
            size(number.format(hi * step), 12)));
        const right = width - (dated ? (compact ? 35 : 48) : 14);
        const span = last.pos - first.pos;
        const stride = data.slice(1).reduce((s, d, i) => Math.min(s, d.pos - data[i].pos), span || 1);
        const slot = (right - left) / (span / stride + 1);
        const pad = bars.length || !dated ? slot / 2 : 0;
        const x = pos => !span ? (left + right) / 2 :
            left + pad + (pos - first.pos) * (right - left - 2 * pad) / span;
        for (let i = lo; i <= hi; i++) {
            const py = y(i * step);
            add('line', { x1: left, x2: right, y1: py, y2: py, stroke: i ? '#dce5eb' : '#9eb3c5' });
            text(left - 9, py + 4, number.format(i * step), 12, muted, 'end');
        }
        if (dated) {
            const sameYear = new Date(first.pos).getUTCFullYear() === new Date(last.pos).getUTCFullYear();
            const axisDate = dateFormat(sameYear ? undefined : '2-digit');
            const intervals = Math.max(1, Math.min(data.length - 1, 9,
                Math.floor((x(last.pos) - x(first.pos)) / (sameYear ? 90 : 116))));
            for (let i = 0; i <= intervals; i++) {
                const t = first.pos + Math.round(span / 86400000 * i / intervals) * 86400000;
                text(x(t), bottom + 26, axisDate.format(t), 12, muted, 'middle');
                if (!span) break;
            }
        } else {
            const labelWidth = data.reduce((w, d) => Math.max(w, size(d.key, 12) + 10), 0);
            const every = Math.max(1, Math.ceil(Math.min(62, labelWidth) / slot));
            data.forEach((d, i) => {
                if (i % every === 0) text(x(d.pos), bottom + 26, shorten(d.key, slot * every - 6, 12), 12, muted, 'middle');
            });
        }

        // Paint fills first, then bars and strokes so the SQL column order never hides a line.
        const fills = add('g', {}), columnsLayer = add('g', {}), strokes = add('g', {});
        const barWidth = bars.length ? Math.min(64, slot * 0.72 / bars.length) : 0;
        const center = (s, d) => x(d.pos) + (s.type === 'bar' ?
            (bars.indexOf(s) - (bars.length - 1) / 2) * barWidth : 0);
        series.forEach(s => {
            const j = s.slot;
            if (s.type === 'bar') {
                for (const d of data) {
                    if (d.values[j] === null) continue;
                    const py = y(d.values[j]);
                    add('rect', { x: center(s, d) - barWidth * 0.46, y: Math.min(py, y(0)),
                        width: barWidth * 0.92, height: Math.abs(y(0) - py), fill: s.color, rx: 1.5 },
                        undefined, columnsLayer);
                }
                return;
            }

            // Do not interpolate a missing reading or a row excluded by the smart filter.
            let path = '', startX, startY;
            data.forEach((d, i) => {
                if (d.values[j] === null) return;
                const px = x(d.pos), py = y(d.values[j]);
                if (!path) {
                    startX = px;
                    startY = py;
                    path = 'M' + px + ' ' + py;
                } else {
                    path += s.stepped ? 'H' + px + 'V' + py : 'L' + px + ' ' + py;
                }
                const next = data[i + 1];
                if (next && next.index === d.index + 1 && next.values[j] !== null) return;
                if (startX === px) {
                    add('circle', { cx: startX, cy: startY, r: 4, fill: s.color }, undefined, strokes);
                } else {
                    if (s.area) add('path', { d: path + 'V' + y(0) + 'H' + startX + 'Z', fill: s.color,
                        'fill-opacity': 0.12 }, undefined, fills);
                    add('path', { d: path, fill: 'none', stroke: s.color, 'stroke-width': 3,
                        'stroke-linejoin': 'round', 'stroke-dasharray': s.dashed ? '9 5' : 'none' }, undefined, strokes);
                }
                path = '';
            });
        });

        const guide = add('line', { y1: top, y2: bottom, stroke: '#7890a4', 'stroke-dasharray': '3 3' });
        const dots = series.map(s => add('circle', { r: 5.5, fill: s.color, stroke: '#fff', 'stroke-width': 2 }));
        let index = -1, inspecting = false;
        function select(i, active) {
            if (index === i && inspecting === active) return;
            index = i;
            inspecting = active;
            const d = data[i], px = x(d.pos);
            readouts.forEach((node, j) => { node.textContent = format(d.values[j], metrics[j]); });
            current.textContent = shorten(heading(d), together ? keyWidth : space, 14, 600);
            summary.textContent = keyLabel(d) + '. ' +
                metrics.map((s, j) => s.label + ' ' + readouts[j].textContent).join('. ');
            guide.setAttribute('visibility', active ? 'visible' : 'hidden');
            guide.setAttribute('x1', px);
            guide.setAttribute('x2', px);
            dots.forEach((node, j) => {
                const value = d.values[series[j].slot];
                node.setAttribute('visibility', value === null || series[j].type === 'bar' ? 'hidden' : 'visible');
                node.setAttribute('cx', px);
                node.setAttribute('cy', y(value));
            });
        }
        const reset = () => select(data.length - 1, false);
        reset();
        svg.addEventListener('pointermove', event => {
            const bounds = svg.getBoundingClientRect();
            const px = (event.clientX - bounds.left) * width / bounds.width;
            const py = (event.clientY - bounds.top) * height / bounds.height;
            if (py < top || py > bottom) return reset();
            let lo = 0, hi = data.length - 1;
            while (lo < hi) {
                const mid = Math.floor((lo + hi) / 2);
                if (px > (x(data[mid].pos) + x(data[mid + 1].pos)) / 2) lo = mid + 1;
                else hi = mid;
            }
            select(lo, true);
        });
        svg.addEventListener('keydown', event => {
            if (event.key === 'ArrowLeft') select(Math.max(index - 1, 0), true);
            else if (event.key === 'ArrowRight') select(Math.min(index + 1, data.length - 1), true);
            else if (event.key === 'Escape') reset();
            else return;
            event.preventDefault();
        });
        svg.addEventListener('pointerleave', reset);
        svg.addEventListener('blur', reset);
        host.replaceChildren(svg);
    }

    draw();
    // Read the rows after the existing smart filter has toggled their visibility.
    document.getElementById('smart_filter').addEventListener('input', () => requestAnimationFrame(draw));
    if (window.ResizeObserver) {
        let width = host.clientWidth;
        new ResizeObserver(() => {
            if (width !== host.clientWidth) {
                width = host.clientWidth;
                draw();
            }
        }).observe(host);
    }
    window.addEventListener('beforeprint', () => { printing = true; draw(); });
    window.addEventListener('afterprint', () => { printing = false; draw(); });
})();
