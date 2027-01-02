import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier } from '../src/validateIdentifier.js';
import {
  DEFAULT_BATCH_SIZE,
  filterResults,
  getVisibleResults,
  buildResultsCsv,
  markDuplicateResults
} from '../src/results.js';

function row(lineNumber, overrides = {}) {
  return {
    lineNumber,
    result: {
      input: `INPUT-${lineNumber}`,
      normalized: `INPUT-${lineNumber}`,
      identifierType: 'CIN',
      formatValid: true,
      resultLabel: 'Format valid — MCA registration not checked',
      errors: [],
      warnings: [],
      normalizationNotes: [],
      registrationChecked: false,
      registrationStatus: 'not-checked',
      decoded: {},
      ...overrides
    }
  };
}

test('All filter returns every result without mutating the input array', () => {
  const rows = [row(1), row(2), row(3)];
  const filtered = filterResults(rows, 'all');

  assert.deepEqual(filtered, rows);
  assert.notEqual(filtered, rows);
  assert.equal(rows.length, 3);
});

test('Invalid filter includes only format-invalid results', () => {
  const rows = [row(1), row(2, { formatValid: false }), row(3)];

  assert.deepEqual(filterResults(rows, 'invalid').map((item) => item.lineNumber), [2]);
});

test('Warnings filter includes valid and invalid results that have warnings', () => {
  const rows = [
    row(1),
    row(2, { warnings: [{ message: 'Unknown state code.' }] }),
    row(3, { formatValid: false, warnings: [{ message: 'Unknown company code.' }] })
  ];

  assert.deepEqual(filterResults(rows, 'warnings').map((item) => item.lineNumber), [2, 3]);
});

test('unsupported filter names are rejected instead of silently returning the wrong rows', () => {
  assert.throws(() => filterResults([], 'valid'), /Unsupported results filter/);
});

test('results are returned in 25-row batches by default', () => {
  const rows = Array.from({ length: 60 }, (_, index) => row(index + 1));

  assert.equal(DEFAULT_BATCH_SIZE, 25);
  assert.equal(getVisibleResults(rows).length, 25);
  assert.equal(getVisibleResults(rows, 50).length, 50);
  assert.deepEqual(getVisibleResults(rows, 50).map((item) => item.lineNumber).slice(-1), [50]);
});

test('batch size must be a non-negative integer', () => {
  assert.throws(() => getVisibleResults([row(1)], -1), /non-negative integer/);
  assert.throws(() => getVisibleResults([row(1)], 1.5), /non-negative integer/);
});

test('CSV contains identifier, validation, decoded data and registration disclaimer fields', () => {
  const csv = buildResultsCsv([row(7, {
    input: 'U45200CT2008PTC020783',
    normalized: 'U45200CT2008PTC020783',
    decoded: {
      entityType: 'Company',
      listingStatus: 'Unlisted',
      industryCode: '45200',
      state: 'Chhattisgarh',
      stateCode: 'CT',
      incorporationYear: 2008,
      companyType: 'Private Limited Company',
      companyTypeCode: 'PTC',
      registrationNumber: '020783'
    }
  })]);

  assert.match(csv, /^\uFEFF"Line","Input","Normalized"/);
  assert.match(csv, /"7","U45200CT2008PTC020783"/);
  assert.match(csv, /"Chhattisgarh","CT","2008"/);
  assert.match(csv, /"Registration checked","Registration status"/);
  assert.match(csv, /"No","not-checked"/);
  assert.match(csv, /\r\n$/);
});

test('CSV escapes quotes and line breaks and joins validation messages', () => {
  const csv = buildResultsCsv([row(1, {
    input: '"quoted"\nvalue',
    errors: [{ message: 'First error' }, { message: 'Second error' }],
    warnings: ['A warning']
  })]);

  assert.match(csv, /"""quoted""\nvalue"/);
  assert.match(csv, /"First error \| Second error"/);
  assert.match(csv, /"A warning"/);
});

test('CSV neutralizes spreadsheet formula-leading user input', () => {
  const csv = buildResultsCsv([
    row(1, { input: '=HYPERLINK("https:\/\/example.com","open")' }),
    row(2, { input: '+SUM(1,2)' }),
    row(3, { input: '@SUM(1,2)' })
  ]);

  assert.match(csv, /"'=HYPERLINK/);
  assert.match(csv, /"'\+SUM/);
  assert.match(csv, /"'@SUM/);
});

test('CSV neutralizes formula input preceded by whitespace', () => {
  const csv = buildResultsCsv([row(1, { input: '  =1+1' })]);
  assert.match(csv, /"'  =1\+1"/);
});

test('filtered results can be paged without losing later matching rows', () => {
  const rows = Array.from({ length: 60 }, (_, index) => row(index + 1, {
    warnings: index % 2 === 0 ? ['Review state evidence.'] : []
  }));
  const warnings = filterResults(rows, 'warnings');
  assert.equal(warnings.length, 30);
  assert.equal(getVisibleResults(warnings, 25).length, 25);
  assert.equal(getVisibleResults(warnings, 50).length, 30);
});

test('marks compact and canonical LLPINs as duplicates after real validator cleanup', () => {
  const rows = [
    { lineNumber: 2, result: validateIdentifier('aaa1234') },
    { lineNumber: 5, result: validateIdentifier('AAA-1234') },
    { lineNumber: 8, result: validateIdentifier('AAA–1234') }
  ];

  assert.deepEqual(rows.map(({ result }) => result.normalized), ['AAA-1234', 'AAA-1234', 'AAA-1234']);
  const marked = markDuplicateResults(rows);

  assert.equal(marked[0].duplicateOfLineNumber, null);
  assert.equal(marked[1].duplicateOfLineNumber, 2);
  assert.equal(marked[2].duplicateOfLineNumber, 2);
  assert.equal(rows[1].duplicateOfLineNumber, undefined, 'input rows are not mutated');
});

test('does not mark unique cleaned identifiers as duplicates', () => {
  const rows = [
    row(1, { normalized: 'AAA-1234' }),
    row(2, { normalized: 'BBB-1234' }),
    row(3, { normalized: 'U45200CT2008PTC020783' })
  ];

  const marked = markDuplicateResults(rows);
  assert.deepEqual(marked.map((item) => item.duplicateOfLineNumber), [null, null, null]);
});

test('every repeated result points to the first occurrence, not the previous duplicate', () => {
  const rows = [row(1, { normalized: 'AAA-1234' }), row(3, { normalized: 'AAA-1234' }), row(7, { normalized: 'AAA-1234' })];
  const marked = markDuplicateResults(rows);

  assert.deepEqual(marked.map((item) => item.duplicateOfLineNumber), [null, 1, 1]);
});

test('CSV includes the line number of the first matching cleaned identifier', () => {
  const rows = markDuplicateResults([
    row(2, { input: 'aaa1234', normalized: 'AAA-1234', identifierType: 'LLPIN' }),
    row(6, { input: 'AAA-1234', normalized: 'AAA-1234', identifierType: 'LLPIN' })
  ]);

  const csv = buildResultsCsv(rows);
  assert.match(csv, /"Normalized","Duplicate of line","Identifier type"/);
  assert.match(csv, /"2","aaa1234","AAA-1234","","LLPIN"/);
  assert.match(csv, /"6","AAA-1234","AAA-1234","2","LLPIN"/);
});

