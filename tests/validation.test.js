import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier, validateBatch, STATES, COMPANY_TYPES } from '../src/lib/validation.js';
import { makeExport, safeCell } from '../src/lib/export.js';

const check = (value) => validateIdentifier(value, 2026);
const cin = 'U62011KA2022PTC123456';

test('decodes a CIN into its six fields', () => {
  const row = check(cin);
  assert.equal(row.valid, true);
  assert.deepEqual([row.kind, row.entity, row.listing, row.state, row.year, row.companyType, row.industry, row.registration],
    ['CIN', 'Company', 'Unlisted', 'Karnataka', '2022', 'Private Limited', '62011', '123456']);
  assert.equal(check('L27100MH2010PLC654321').listing, 'Listed');
});

test('normalizes surrounding whitespace and ASCII case only', () => {
  assert.equal(check('  u62011ka2022ptc123456  ').identifier, cin);
  assert.equal(check('aaa-1234').valid, true);
  assert.equal(check('U62011KＡ2022PTC123456').valid, false);
  assert.equal(check('U62011KA2022PTC１２３４５６').valid, false);
});

test('accepts every supported state and company type', () => {
  for (const state of Object.keys(STATES)) assert.equal(check('U62011' + state + '2022PTC123456').valid, true, state);
  for (const type of Object.keys(COMPANY_TYPES)) assert.equal(check('U62011KA2022' + type + '123456').valid, true, type);
  assert.match(check('U62011OR1999PTC123456').state, /legacy/);
});

test('reports each malformed CIN field', () => {
  const cases = [
    ['X62011KA2022PTC123456', 'Listing prefix'],
    ['U62A11KA2022PTC123456', 'Industry code'],
    ['U62011K12022PTC123456', 'State code must'],
    ['U62011XX2022PTC123456', 'Unrecognized state'],
    ['U62011KAX022PTC123456', 'Incorporation year must contain'],
    ['U62011KA0000PTC123456', 'between 1850'],
    ['U62011KA1849PTC123456', 'between 1850'],
    ['U62011KA2027PTC123456', 'between 1850'],
    ['U62011KA2022P1C123456', 'Company type must'],
    ['U62011KA2022XYZ123456', 'Unrecognized company type'],
    ['U62011KA2022PTC12345X', 'Registration number must'],
    ['U62011KA2022PTC000000', 'all zeroes'],
    ['U62011KA2022PTC12345', '21 characters'],
    ['U62011KA2022PTC1234567', '21 characters'],
  ];
  for (const [input, expected] of cases) {
    const row = check(input);
    assert.equal(row.valid, false, input);
    assert.ok(row.errors.some((error) => error.includes(expected)), input + ': ' + row.errors.join(', '));
    assert.equal(row.state, null);
  }
  assert.equal(check('U62011KA1850PTC000001').valid, true);
  assert.equal(check('U62011KA2026PTC000001').valid, true);
});

test('LLPIN has no encoded company fields', () => {
  const row = check('AAZ-0245');
  assert.equal(row.valid, true);
  assert.equal(row.entity, 'LLP');
  assert.deepEqual([row.listing, row.state, row.year, row.companyType], [null, null, null, null]);
  for (const input of ['AA-1234', 'AAA1234', 'AAA–1234', 'AAA-12X4', 'AAA-12345', 'AAA-0000', 'A1A-1234']) {
    assert.equal(check(input).valid, false, input);
  }
  for (const input of ['', '   ', '123', '???']) assert.equal(check(input).valid, false);
});

test('batch ignores blanks and groups case-insensitive duplicates with line references', () => {
  const batch = validateBatch('\r\n ' + cin + '\r\naaa-1234\nAAA-1234\n\nwrong\n', 2026);
  assert.deepEqual(batch.summary, { entries: 4, total: 3, valid: 2, invalid: 1, duplicates: 1 });
  assert.deepEqual(batch.rows[1].lines, [3, 4]);
  assert.equal(batch.rows[1].count, 2);
  assert.equal(validateBatch(' \n\r\n').summary.total, 0);
});

test('handles a large batch without losing records', () => {
  const batch = validateBatch(Array.from({ length: 50000 }, (_, i) => 'U62011KA2022PTC' + String(i + 1).padStart(6, '0')).join('\n'), 2026);
  assert.equal(batch.summary.total, 50000);
  assert.equal(batch.summary.valid, 50000);
});

test('CSV escapes quotes and neutralizes spreadsheet formulas', () => {
  assert.equal(safeCell(' =1+1'), "' =1+1");
  assert.equal(safeCell('@SUM(A1)'), "'@SUM(A1)");
  const csv = makeExport(validateBatch('=1+1\nAAA-1234\n"bad"', 2026).rows);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('"""BAD"""'));
  assert.ok(csv.includes('"Valid format"'));
  assert.ok(makeExport([check(cin)], '\t').includes('\t'));
});
