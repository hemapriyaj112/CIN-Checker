export const DEFAULT_BATCH_SIZE = 25;

const SUPPORTED_FILTERS = new Set(['all', 'invalid', 'warnings']);

/**
 * Mark repeated cleaned identifiers without changing their validation result.
 * `validateIdentifier` supplies `normalized`, including case, whitespace,
 * invisible-character, Unicode-dash and compact-LLPIN cleanup. The first input
 * line is retained for every later occurrence.
 */
export function markDuplicateResults(rows) {
  const firstSeenLineByIdentifier = new Map();

  return rows.map((row) => {
    const normalized = row.result?.normalized;
    const key = typeof normalized === 'string'
      ? normalized.trim().toUpperCase()
      : '';

    if (!key) {
      return { ...row, duplicateOfLineNumber: null };
    }

    if (!firstSeenLineByIdentifier.has(key)) {
      firstSeenLineByIdentifier.set(key, row.lineNumber);
      return { ...row, duplicateOfLineNumber: null };
    }

    return {
      ...row,
      duplicateOfLineNumber: firstSeenLineByIdentifier.get(key)
    };
  });
}

/**
 * Filter result rows. A warning result may still be format-valid; the Warnings
 * filter intentionally includes any result with at least one warning.
 */
export function filterResults(results, filter = 'all') {
  if (!SUPPORTED_FILTERS.has(filter)) {
    throw new RangeError(`Unsupported results filter: ${filter}`);
  }

  if (filter === 'invalid') {
    return results.filter(({ result }) => !result.formatValid);
  }

  if (filter === 'warnings') {
    return results.filter(({ result }) => result.warnings?.length > 0);
  }

  return [...results];
}

/** Return the first `visibleCount` entries for incremental batch rendering. */
export function getVisibleResults(results, visibleCount = DEFAULT_BATCH_SIZE) {
  if (!Number.isInteger(visibleCount) || visibleCount < 0) {
    throw new RangeError('visibleCount must be a non-negative integer.');
  }

  return results.slice(0, visibleCount);
}

function messageText(item) {
  if (typeof item === 'string') return item;
  return item?.message ?? '';
}

function csvValue(value) {
  let text = value == null ? '' : String(value);

  // Prefix spreadsheet formula-leading values to prevent formula injection.
  if (/^[\s\u0000-\u001F]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

/** Build an RFC-4180-style CSV containing every supplied result row. */
export function buildResultsCsv(rows) {
  const headers = [
    'Line',
    'Input',
    'Normalized',
    'Duplicate of line',
    'Identifier type',
    'Format valid',
    'Result',
    'Errors',
    'Warnings',
    'Normalization notes',
    'Entity type',
    'Listing status',
    'Industry code',
    'State',
    'State code',
    'Incorporation year',
    'Company type',
    'Company type code',
    'Registration number',
    'Registration checked',
    'Registration status'
  ];

  const lines = [headers.map(csvValue).join(',')];

  for (const row of rows) {
    const result = row.result ?? {};
    const decoded = result.decoded ?? {};
    const values = [
      row.lineNumber,
      result.input,
      result.normalized,
      row.duplicateOfLineNumber,
      result.identifierType,
      result.formatValid ? 'Yes' : 'No',
      result.resultLabel,
      (result.errors ?? []).map(messageText).filter(Boolean).join(' | '),
      (result.warnings ?? []).map(messageText).filter(Boolean).join(' | '),
      (result.normalizationNotes ?? []).join(' | '),
      decoded.entityType,
      decoded.listingStatus,
      decoded.industryCode,
      decoded.state,
      decoded.stateCode,
      decoded.incorporationYear,
      decoded.companyType,
      decoded.companyTypeCode,
      decoded.registrationNumber,
      result.registrationChecked ? 'Yes' : 'No',
      result.registrationStatus
    ];

    lines.push(values.map(csvValue).join(','));
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
