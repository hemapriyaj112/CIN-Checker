import { validateIdentifier } from './src/validateIdentifier.js';
import {
  DEFAULT_BATCH_SIZE,
  filterResults,
  getVisibleResults,
  buildResultsCsv,
  markDuplicateResults
} from './src/results.js';

const input = document.querySelector('#identifiers');
const checkButton = document.querySelector('#check-button');
const clearButton = document.querySelector('#clear-button');
const lineCounter = document.querySelector('#line-counter');
const inputStatus = document.querySelector('#input-status');
const resultsSection = document.querySelector('#results-section');
const resultList = document.querySelector('#result-list');
const summaryCounts = document.querySelector('#summary-counts');
const pageStatus = document.querySelector('#results-page-status');
const showMoreButton = document.querySelector('#show-more-results-button');
const downloadCsvButton = document.querySelector('#download-csv-button');
const filterButtons = [...document.querySelectorAll('[data-result-filter]')];

let checkedResults = [];
let activeFilter = 'all';
let visibleCount = DEFAULT_BATCH_SIZE;

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function updateLineCounter() {
  const count = input.value.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
  lineCounter.textContent = `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

function appendMessageList(parent, heading, items, className) {
  if (!items?.length) return;

  const group = element('div', `message-group ${className}`);
  group.append(element('h4', 'message-heading', heading));
  const list = element('ul', 'message-list');

  for (const item of items) {
    const message = typeof item === 'string' ? item : item.message;
    list.append(element('li', '', message));
  }

  group.append(list);
  parent.append(group);
}

function appendDetails(parent, result) {
  const decoded = result.decoded;
  if (!decoded) return;

  if (result.identifierType === 'LLPIN') {
    const details = element('div', 'llpin-explanation');
    details.append(element('span', 'detail-label', 'Identifier type'));
    details.append(element('strong', '', 'Limited Liability Partnership'));
    details.append(element('p', '', 'An LLPIN does not encode a state, incorporation year or listing status.'));
    parent.append(details);
    return;
  }

  const details = element('dl', 'detail-grid');
  const rows = [
    ['Entity', decoded.entityType],
    ['Listing status', decoded.listingStatus],
    ['Industry code', decoded.industryCode],
    ['State', decoded.state ? `${decoded.state} (${decoded.stateCode})` : `Unmapped (${decoded.stateCode})`],
    ['Incorporation year', decoded.incorporationYear],
    ['Company type', decoded.companyType ? `${decoded.companyType} (${decoded.companyTypeCode})` : `Unmapped (${decoded.companyTypeCode})`],
    ['Registration number', decoded.registrationNumber]
  ];

  for (const [label, value] of rows) {
    const wrapper = element('div', 'detail-item');
    wrapper.append(element('dt', 'detail-label', label));
    wrapper.append(element('dd', 'detail-value', value ?? 'Not available'));
    details.append(wrapper);
  }

  parent.append(details);
}

function renderResult(result, lineNumber, duplicateOfLineNumber) {
  const card = element('article', 'result-card');
  const header = element('div', 'result-card-header');
  const titleGroup = element('div', 'result-title-group');
  const type = element('span', 'type-label', result.identifierType);
  const identifier = element('code', 'result-identifier', result.normalized || result.input);
  titleGroup.append(type, identifier);

  const status = element(
    'span',
    `result-status ${result.formatValid ? 'status-format-valid' : 'status-invalid'}`,
    result.resultLabel
  );
  header.append(titleGroup, status);
  card.append(header);

  if (result.normalized !== result.input) {
    const normalized = element('p', 'normalization-line');
    normalized.append(element('span', 'detail-label', 'Normalized: '));
    normalized.append(element('code', '', result.normalized));
    card.append(normalized);
  }

  if (duplicateOfLineNumber !== null && duplicateOfLineNumber !== undefined) {
    const duplicateNote = element(
      'p',
      'duplicate-note',
      `Duplicate of line ${duplicateOfLineNumber} after input cleanup.`
    );
    duplicateNote.setAttribute('role', 'note');
    card.append(duplicateNote);
  }

  appendDetails(card, result);
  appendMessageList(card, 'Errors', result.errors, 'message-errors');
  appendMessageList(card, 'Warnings', result.warnings, 'message-warnings');
  appendMessageList(card, 'Input adjustments', result.normalizationNotes, 'message-notes');

  if (result.formatValid && result.identifierType === 'CIN' && result.decoded?.stateCodeEvidence === 'no-example-found') {
    card.append(element('p', 'evidence-note', 'State name is from the reference list; no public CIN example was located for this code in the current research set.'));
  }

  card.setAttribute('aria-label', `Line ${lineNumber}: ${result.identifierType}, ${result.formatValid ? 'format valid' : 'invalid format'}`);
  return card;
}

function updateFilterControls() {
  const counts = {
    all: checkedResults.length,
    invalid: checkedResults.filter(({ result }) => !result.formatValid).length,
    warnings: checkedResults.filter(({ result }) => result.warnings?.length > 0).length
  };

  for (const button of filterButtons) {
    const filter = button.dataset.resultFilter;
    button.setAttribute('aria-pressed', String(filter === activeFilter));
    const count = button.querySelector('.filter-count');
    if (count) count.textContent = String(counts[filter]);
  }
}

function renderCurrentResults() {
  const filtered = filterResults(checkedResults, activeFilter);
  const visible = getVisibleResults(filtered, visibleCount);

  resultList.replaceChildren();
  if (filtered.length === 0) {
    resultList.append(element('p', 'empty-results', 'No results match this filter.'));
  } else {
    for (const { result, lineNumber, duplicateOfLineNumber } of visible) {
      resultList.append(renderResult(result, lineNumber, duplicateOfLineNumber));
    }
  }

  const shownCount = visible.length;
  pageStatus.textContent = filtered.length === 0
    ? 'No matching results.'
    : `Showing ${shownCount} of ${filtered.length} results. CSV export includes all ${filtered.length} matching rows.`;
  showMoreButton.hidden = shownCount >= filtered.length;
  showMoreButton.textContent = `Show next ${Math.min(DEFAULT_BATCH_SIZE, filtered.length - shownCount)}`;
  downloadCsvButton.disabled = filtered.length === 0;
  updateFilterControls();
}

function summarizeResults() {
  const validCount = checkedResults.filter(({ result }) => result.formatValid).length;
  const invalidCount = checkedResults.length - validCount;
  const warningCount = checkedResults.filter(({ result }) => result.warnings.length > 0).length;

  summaryCounts.replaceChildren();
  summaryCounts.append(
    element('span', 'count-chip count-total', `${checkedResults.length} checked`),
    element('span', 'count-chip count-valid', `${validCount} format valid`),
    element('span', 'count-chip count-invalid', `${invalidCount} invalid`)
  );
  if (warningCount > 0) {
    summaryCounts.append(element('span', 'count-chip count-warning', `${warningCount} with warnings`));
  }
}

function validateBatch() {
  const entries = input.value
    .split(/\r?\n/)
    .map((line, index) => ({ value: line, lineNumber: index + 1 }))
    .filter(({ value }) => value.trim().length > 0);

  if (entries.length === 0) {
    checkedResults = [];
    resultsSection.hidden = true;
    inputStatus.textContent = 'Enter at least one CIN or LLPIN to check.';
    input.focus();
    return;
  }

  checkedResults = markDuplicateResults(entries.map(({ value, lineNumber }) => ({
    lineNumber,
    result: validateIdentifier(value)
  })));
  activeFilter = 'all';
  visibleCount = DEFAULT_BATCH_SIZE;

  summarizeResults();
  renderCurrentResults();
  resultsSection.hidden = false;
  inputStatus.textContent = `Checked ${checkedResults.length} ${checkedResults.length === 1 ? 'identifier' : 'identifiers'}.`;
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function downloadFilteredCsv() {
  const filtered = filterResults(checkedResults, activeFilter);
  if (filtered.length === 0) return;

  const csv = buildResultsCsv(filtered);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = element('a');
  link.href = url;
  link.download = `filesure-results-${new Date().toISOString().slice(0, 10)}.csv`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Keep the object URL alive briefly so mobile browsers can begin the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  inputStatus.textContent = `CSV downloaded with ${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} from the ${activeFilter === 'all' ? 'All' : activeFilter} filter.`;
}

function clearAll() {
  input.value = '';
  checkedResults = [];
  activeFilter = 'all';
  visibleCount = DEFAULT_BATCH_SIZE;
  resultList.replaceChildren();
  summaryCounts.replaceChildren();
  pageStatus.textContent = '';
  showMoreButton.hidden = true;
  downloadCsvButton.disabled = true;
  updateFilterControls();
  resultsSection.hidden = true;
  inputStatus.textContent = '';
  updateLineCounter();
  input.focus();
}

checkButton.addEventListener('click', validateBatch);
clearButton.addEventListener('click', clearAll);
downloadCsvButton.addEventListener('click', downloadFilteredCsv);
showMoreButton.addEventListener('click', () => {
  visibleCount += DEFAULT_BATCH_SIZE;
  renderCurrentResults();
});

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.resultFilter;
    visibleCount = DEFAULT_BATCH_SIZE;
    renderCurrentResults();
  });
}

input.addEventListener('input', () => {
  updateLineCounter();
  inputStatus.textContent = '';
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    validateBatch();
  }
});

updateLineCounter();
updateFilterControls();
