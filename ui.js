import { validateIdentifier } from './src/validateIdentifier.js';

const input = document.querySelector('#identifiers');
const checkButton = document.querySelector('#check-button');
const clearButton = document.querySelector('#clear-button');
const lineCounter = document.querySelector('#line-counter');
const inputStatus = document.querySelector('#input-status');
const resultsSection = document.querySelector('#results-section');
const resultList = document.querySelector('#result-list');
const summaryCounts = document.querySelector('#summary-counts');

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

function renderResult(result, lineNumber) {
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

  appendDetails(card, result);
  appendMessageList(card, 'Errors', result.errors, 'message-errors');
  appendMessageList(card, 'Warnings', result.warnings, 'message-warnings');
  appendMessageList(card, 'Input adjustments', result.normalizationNotes, 'message-notes');

  if (result.formatValid && result.identifierType === 'CIN' && result.decoded?.stateCodeEvidence === 'no-example-found') {
    // The warning is already shown above; the evidence marker is intentionally not hidden in the UI.
    card.append(element('p', 'evidence-note', 'State name is from the reference list; no public CIN example was located for this code in the current research set.'));
  }

  card.setAttribute('aria-label', `Line ${lineNumber}: ${result.identifierType}, ${result.formatValid ? 'format valid' : 'invalid format'}`);
  return card;
}

function validateBatch() {
  const entries = input.value
    .split(/\r?\n/)
    .map((line, index) => ({ value: line, lineNumber: index + 1 }))
    .filter(({ value }) => value.trim().length > 0);

  if (entries.length === 0) {
    resultsSection.hidden = true;
    inputStatus.textContent = 'Enter at least one CIN or LLPIN to check.';
    input.focus();
    return;
  }

  const results = entries.map(({ value, lineNumber }) => ({
    lineNumber,
    result: validateIdentifier(value)
  }));

  const validCount = results.filter(({ result }) => result.formatValid).length;
  const invalidCount = results.length - validCount;
  const warningCount = results.filter(({ result }) => result.warnings.length > 0).length;

  resultList.replaceChildren();
  for (const { result, lineNumber } of results) {
    resultList.append(renderResult(result, lineNumber));
  }

  summaryCounts.replaceChildren();
  summaryCounts.append(
    element('span', 'count-chip count-total', `${results.length} checked`),
    element('span', 'count-chip count-valid', `${validCount} format valid`),
    element('span', 'count-chip count-invalid', `${invalidCount} invalid`)
  );
  if (warningCount > 0) {
    summaryCounts.append(element('span', 'count-chip count-warning', `${warningCount} with warnings`));
  }

  resultsSection.hidden = false;
  inputStatus.textContent = `Checked ${results.length} ${results.length === 1 ? 'identifier' : 'identifiers'}.`;
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function clearAll() {
  input.value = '';
  resultList.replaceChildren();
  summaryCounts.replaceChildren();
  resultsSection.hidden = true;
  inputStatus.textContent = '';
  updateLineCounter();
  input.focus();
}

checkButton.addEventListener('click', validateBatch);
clearButton.addEventListener('click', clearAll);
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
