import {
  companyTypeCodes,
  companyTypeNotes,
  stateCodeExamples,
  stateCodes
} from './referenceData.js';

const CIN_LENGTH = 21;
const LLPIN_CANONICAL_PATTERN = /^[A-Z]{3}-[0-9]{4}$/;
const LLPIN_COMPACT_PATTERN = /^[A-Z]{3}[0-9]{4}$/;
const UNICODE_DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const INVISIBLE_CHARACTERS = /[\p{Cf}\u00AD\u034F]/gu;

function normalizeForValidation(input) {
  let normalized = input;
  const notes = [];

  const withoutInvisible = normalized.replace(INVISIBLE_CHARACTERS, '');
  if (withoutInvisible !== normalized) {
    notes.push('Removed invisible copy/paste characters.');
    normalized = withoutInvisible;
  }

  const withAsciiDash = normalized.replace(UNICODE_DASHES, '-');
  if (withAsciiDash !== normalized) {
    notes.push('Normalized a long dash to a hyphen.');
    normalized = withAsciiDash;
  }

  const trimmed = normalized.trim();
  if (trimmed !== normalized) {
    notes.push('Removed surrounding whitespace.');
    normalized = trimmed;
  }

  const upper = normalized.toUpperCase();
  if (upper !== normalized) {
    notes.push('Converted lowercase letters to uppercase.');
    normalized = upper;
  }

  return { normalized, notes };
}

function makeResult({
  input,
  normalized,
  identifierType,
  errors = [],
  warnings = [],
  normalizationNotes = [],
  decoded = null
}) {
  const formatValid = errors.length === 0;
  const status = !formatValid
    ? 'invalid-format'
    : warnings.length > 0
      ? 'format-valid-with-warnings'
      : 'format-valid';

  return {
    input,
    normalized,
    identifierType,
    formatValid,
    registrationChecked: false,
    registrationStatus: 'not-checked',
    status,
    resultLabel: formatValid
      ? 'Format valid — MCA registration not checked'
      : 'Invalid format',
    errors,
    warnings,
    normalizationNotes,
    decoded
  };
}

function invalidResult(input, normalized, identifierType, errors, normalizationNotes = []) {
  return makeResult({
    input,
    normalized,
    identifierType,
    errors,
    normalizationNotes
  });
}

function validateLlpIn(input, normalizedInput, normalizationNotes) {
  let normalized = normalizedInput;
  const errors = [];

  if (LLPIN_COMPACT_PATTERN.test(normalized)) {
    normalized = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
    normalizationNotes.push('Hyphen added for display.');
  }

  if (!LLPIN_CANONICAL_PATTERN.test(normalized)) {
    const compact = normalized.replace('-', '');

    if (compact.length !== 7) {
      errors.push({
        code: 'LLPIN_INVALID_LENGTH',
        message: `LLPIN needs 3 letters and 4 digits; received ${compact.length} characters.`
      });
    } else {
      const firstThree = compact.slice(0, 3);
      const lastFour = compact.slice(3);

      for (let index = 0; index < 3; index += 1) {
        if (!/[A-Z]/.test(firstThree[index])) {
          errors.push({
            code: 'LLPIN_EXPECTED_LETTER',
            position: index + 1,
            message: `Position ${index + 1}: expected a letter (A–Z), received ${firstThree[index]}.`
          });
        }
      }

      for (let index = 0; index < 4; index += 1) {
        if (!/[0-9]/.test(lastFour[index])) {
          errors.push({
            code: 'LLPIN_EXPECTED_DIGIT',
            position: index + 4,
            message: `Position ${index + 4}: expected a digit (0–9), received ${lastFour[index]}.`
          });
        }
      }

      if (errors.length === 0) {
        errors.push({
          code: 'LLPIN_INVALID_SEPARATOR',
          message: 'Use AAA-1234 or AAA1234; do not put a space between the letters and digits.'
        });
      }
    }
  }

  return makeResult({
    input,
    normalized,
    identifierType: 'LLPIN',
    errors,
    normalizationNotes,
    decoded: errors.length === 0
      ? { entityType: 'Limited Liability Partnership' }
      : null
  });
}

function validateCin(input, normalized, normalizationNotes, currentYear) {
  const errors = [];
  const warnings = [];

  if (normalized.length !== CIN_LENGTH) {
    return invalidResult(input, normalized, 'CIN', [{
      code: 'CIN_INVALID_LENGTH',
      message: `A CIN must contain 21 characters; received ${normalized.length}.`
    }], normalizationNotes);
  }

  const chars = [...normalized];
  const expect = (position, regex, expected, code) => {
    const value = chars[position - 1];
    if (!regex.test(value)) {
      errors.push({
        code,
        position,
        message: `Position ${position}: expected ${expected}, received ${value}.`
      });
    }
  };

  expect(1, /^[LU]$/, 'L or U', 'CIN_INVALID_LISTING_CODE');
  for (let position = 2; position <= 6; position += 1) {
    expect(position, /^[0-9]$/, 'a digit (0–9)', 'CIN_EXPECTED_DIGIT');
  }
  for (let position = 7; position <= 8; position += 1) {
    expect(position, /^[A-Z]$/, 'a letter (A–Z)', 'CIN_EXPECTED_LETTER');
  }
  for (let position = 9; position <= 12; position += 1) {
    expect(position, /^[0-9]$/, 'a digit (0–9)', 'CIN_EXPECTED_DIGIT');
  }
  for (let position = 13; position <= 15; position += 1) {
    expect(position, /^[A-Z]$/, 'a letter (A–Z)', 'CIN_EXPECTED_LETTER');
  }
  for (let position = 16; position <= 21; position += 1) {
    expect(position, /^[0-9]$/, 'a digit (0–9)', 'CIN_EXPECTED_DIGIT');
  }

  if (errors.length > 0) {
    return invalidResult(input, normalized, 'CIN', errors, normalizationNotes);
  }

  const listingCode = chars[0];
  const industryCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const incorporationYear = Number(normalized.slice(8, 12));
  const companyTypeCode = normalized.slice(12, 15);
  const registrationNumber = normalized.slice(15, 21);

  if (incorporationYear === 0) {
    errors.push({
      code: 'CIN_INVALID_YEAR_ZERO',
      message: 'The incorporation year cannot be 0000.'
    });
  } else if (incorporationYear > currentYear) {
    errors.push({
      code: 'CIN_FUTURE_YEAR',
      message: `The incorporation year cannot be in the future (${currentYear}).`
    });
  }

  const stateName = stateCodes[stateCode] ?? null;
  const hasStateExample = Object.hasOwn(stateCodeExamples, stateCode);
  let stateCodeStatus = 'unknown';

  if (!stateName) {
    warnings.push({
      code: 'CIN_UNKNOWN_STATE_CODE',
      message: `State code ${stateCode} is not in our verified CIN examples.`
    });
  } else if (hasStateExample) {
    stateCodeStatus = 'recognized-reference-code';
  } else {
    stateCodeStatus = 'standard-code-no-cin-example';
    warnings.push({
      code: 'CIN_STATE_CODE_NO_EXAMPLE',
      message: `State code ${stateCode} is recognized, but no CIN example was found in this research.`
    });
  }

  const companyType = companyTypeCodes[companyTypeCode] ?? null;
  if (!companyType) {
    warnings.push({
      code: 'CIN_UNKNOWN_COMPANY_TYPE',
      message: `Company type ${companyTypeCode} is not in our reference list.`
    });
  } else if (companyTypeNotes[companyTypeCode]) {
    warnings.push({
      code: 'CIN_COMPANY_TYPE_DESCRIPTION_NOTE',
      message: companyTypeNotes[companyTypeCode]
    });
  }

  const decoded = {
    entityType: 'Company',
    listingCode,
    listingStatus: listingCode === 'L' ? 'Listed (as encoded in CIN)' : 'Unlisted (as encoded in CIN)',
    industryCode,
    stateCode,
    state: stateName,
    stateCodeStatus,
    stateCodeEvidence: hasStateExample ? 'real-cin-example-found' : stateName ? 'no-example-found' : 'unknown',
    stateCodeExample: stateCodeExamples[stateCode] ?? null,
    incorporationYear,
    companyTypeCode,
    companyType,
    registrationNumber
  };

  return makeResult({
    input,
    normalized,
    identifierType: 'CIN',
    errors,
    warnings,
    normalizationNotes,
    decoded: errors.length === 0 ? decoded : null
  });
}

function positionList(positions) {
  if (positions.length === 1) return `position ${positions[0]}`;
  return `positions ${positions.join(', ')}`;
}

/**
 * Validate one CIN or LLPIN. This performs format checks only, never an MCA lookup.
 */
export function validateIdentifier(input, { currentYear = new Date().getFullYear() } = {}) {
  if (typeof input !== 'string') {
    return invalidResult(input, '', 'unknown', [{
      code: 'INPUT_NOT_STRING',
      message: 'Expected a text identifier.'
    }]);
  }

  const { normalized, notes } = normalizeForValidation(input);

  if (normalized.length === 0) {
    return invalidResult(input, '', 'unknown', [{
      code: 'EMPTY_INPUT',
      message: 'Enter a CIN or LLPIN.'
    }], notes);
  }

  // A 21-character value is a CIN candidate even when its first character is
  // wrong; validateCin then reports the exact invalid position.
  if (normalized.length === CIN_LENGTH) {
    return validateCin(input, normalized, notes, currentYear);
  }

  // Recognize a normal or malformed LLPIN before checking an L/U prefix.
  // This prevents LAA-1234 and UAB1234 from being mistaken for CINs.
  const compactWithoutSpaces = normalized.replace(/\s/g, '');
  const compactLlpCandidate = /^[A-Z0-9]{3}[A-Z0-9]{3,5}$/;
  const dashedLlpCandidate = /^[A-Z0-9]{3}-[A-Z0-9]{3,5}$/;

  if (/^[A-Z]{3}\s+[0-9]{4}$/.test(normalized)) {
    const positions = [...normalized.matchAll(/\s/g)].map(match => match.index + 1);
    return invalidResult(input, normalized, 'LLPIN', [{
      code: 'LLPIN_UNEXPECTED_WHITESPACE',
      message: `Remove the space at ${positionList(positions)}; use AAA-1234 or AAA1234.`
    }], notes);
  }

  if (compactLlpCandidate.test(compactWithoutSpaces) && /\s/.test(normalized)) {
    const positions = [...normalized.matchAll(/\s/g)].map(match => match.index + 1);
    return invalidResult(input, normalized, 'LLPIN', [{
      code: 'LLPIN_UNEXPECTED_WHITESPACE',
      message: `Remove the space at ${positionList(positions)}; use AAA-1234 or AAA1234.`
    }], notes);
  }

  if (compactLlpCandidate.test(normalized) || dashedLlpCandidate.test(normalized)) {
    return validateLlpIn(input, normalized, notes);
  }

  // Point out removable characters before reporting a generic length problem.
  const spacesRemoved = normalized.replace(/\s/g, '');
  if (spacesRemoved.length === CIN_LENGTH && /^[LU]/.test(spacesRemoved) && spacesRemoved !== normalized) {
    const positions = [...normalized.matchAll(/\s/g)].map(match => match.index + 1);
    return invalidResult(input, normalized, 'CIN', [{
      code: 'CIN_UNEXPECTED_WHITESPACE',
      message: `Remove the space at ${positionList(positions)}; a CIN cannot contain internal spaces.`
    }], notes);
  }

  const commasRemoved = normalized.replace(/,/g, '');
  if (commasRemoved.length === CIN_LENGTH && /^[LU]/.test(commasRemoved) && commasRemoved !== normalized) {
    const commaPositions = [...normalized.matchAll(/,/g)].map(match => match.index + 1);
    const trailingOnly = normalized.endsWith(',') && commaPositions.length === 1;
    return invalidResult(input, normalized, 'CIN', [{
      code: 'CIN_UNEXPECTED_COMMA',
      message: trailingOnly
        ? 'Remove the trailing comma after the CIN.'
        : `Remove the comma at ${positionList(commaPositions)}; a CIN contains letters and digits only.`
    }], notes);
  }

  // A non-LLPIN beginning with L/U is a CIN candidate, including 20/22-char
  // values, so the user receives the specific CIN length error.
  if (/^[LU]/.test(normalized)) {
    return validateCin(input, normalized, notes, currentYear);
  }

  return invalidResult(input, normalized, 'unknown', [{
    code: 'UNRECOGNIZED_IDENTIFIER',
    message: 'This is not a CIN or LLPIN format.'
  }], notes);
}
