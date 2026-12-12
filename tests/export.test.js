// Builds the executive workbook in Node. Needs xlsx-js-style: npm i xlsx-js-style (or set NODE_PATH).
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const D = require('../js/data.js');
const M = require('../js/model.js');
const X = require('../js/export.js');
let XLSX;
try { XLSX = require('xlsx-js-style'); } catch (e) { XLSX = null; }

const state = { intake: { ...D.intake }, profile: { ...D.modelProfile }, econ: { discount: 1, churn: 1, cac: 1, aiCost: 1 } };

test('workbook has every sheet for a model change', { skip: !XLSX && 'xlsx-js-style not installed' }, () => {
  const m = M.compute(state, E, D);
  const wb = X.build(m, { XLSX, DemoData: D, Engine: E });
  assert.deepEqual(wb.SheetNames, X.sheetList(m).map((s) => s.name));
  assert.ok(wb.SheetNames.includes('Customer impact'));
  const out = process.env.XLSX_OUT;
  if (out) XLSX.writeFile(wb, out);
});

test('customer impact sheet is dropped for first pricing', { skip: !XLSX && 'xlsx-js-style not installed' }, () => {
  const m = M.compute({ ...state, intake: { ...state.intake, hasPayingCustomers: false } }, E, D);
  const wb = X.build(m, { XLSX, DemoData: D, Engine: E });
  assert.ok(!wb.SheetNames.includes('Customer impact'));
});
