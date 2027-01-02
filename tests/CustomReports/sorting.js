'use strict';
// No browser, jQuery installation or npm packages required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = { document: {}, jQuery: () => ({ ready() {} }) };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../plugins/CustomReports/files/custom_reports.js'), 'utf8'), context);
const compare = context.customReportsCompareValues;
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'sort-cases.json'), 'utf8'));

for (const test of cases) {
    const ranks = [];
    test.groups.forEach((group, rank) => group.forEach(index => { ranks[index] = rank; }));
    assert.equal(ranks.length, test.values.length, test.name);
    // Every pair checks ties, antisymmetry and the total order, not just one sort result.
    test.values.forEach((a, i) => test.values.forEach((b, j) => {
        assert.equal(Math.sign(compare(a, b)) || 0, Math.sign(ranks[i] - ranks[j]) || 0,
            `${test.name}: compare ${JSON.stringify(a)} with ${JSON.stringify(b)}`);
    }));
    for (const direction of [1, -1]) {
        const rows = test.values.map((value, index) => ({ value, index }));
        // Simulate a previous sort: ties must return to SQL order.
        rows.reverse();
        rows.sort((a, b) => compare(a.value, b.value) * direction || a.index - b.index);
        const groups = direction === 1 ? test.groups : [...test.groups].reverse();
        assert.deepEqual(rows.map(row => row.index), groups.flat(), test.name);
    }
}
console.log(`CustomReports JavaScript sorting checks passed (${cases.length} cases).`);
