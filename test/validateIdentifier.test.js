import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier } from '../src/validateIdentifier.js';

const CURRENT_YEAR = 2026;
const validate = (input) => validateIdentifier(input, { currentYear: CURRENT_YEAR });

test('decodes a structurally valid CIN and keeps registry status separate', () => {
  const result = validate('L17110MH1973PLC019786');
  assert.equal(result.formatValid, true);
  assert.equal(result.status, 'format-valid');
  assert.equal(result.resultLabel, 'Format valid — MCA registration not checked');
  assert.equal(result.registrationChecked, false);
  assert.equal(result.decoded.entityType, 'Company');
  assert.equal(result.decoded.listingStatus, 'Listed (as encoded in CIN)');
  assert.equal(result.decoded.industryCode, '17110');
  assert.equal(result.decoded.state, 'Maharashtra');
  assert.equal(result.decoded.incorporationYear, 1973);
  assert.equal(result.decoded.companyType, 'Public limited Indian non-government company');
  assert.equal(result.decoded.registrationNumber, '019786');
});

test('accepts lowercase CIN and reports uppercase normalization', () => {
  const result = validate('l17110mh1973plc019786');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'L17110MH1973PLC019786');
  assert.ok(result.normalizationNotes.some((note) => note.includes('uppercase')));
});

test('recognizes OPC from government-supported CIN evidence', () => {
  const result = validate('U74140DL2015OPC284935');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.companyTypeCode, 'OPC');
  assert.equal(result.decoded.companyType, 'One Person Company');
});

test('accepts a structurally correct CIN with an unknown state code but warns', () => {
  const result = validate('U12345XX2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.status, 'format-valid-with-warnings');
  assert.equal(result.decoded.state, null);
  assert.ok(result.warnings.some((warning) => warning.code === 'CIN_UNKNOWN_STATE_CODE'));
  assert.match(result.resultLabel, /Format valid/);
});

test('recognizes TS as a Telangana CIN code backed by a real CIN example', () => {
  const result = validate('U12345TS2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.state, 'Telangana');
  assert.equal(result.decoded.stateCodeStatus, 'recognized-reference-code');
  assert.equal(result.decoded.stateCodeEvidence, 'real-cin-example-found');
  assert.equal(result.decoded.stateCodeExample, 'U29100TS2026PLC213610');
});

test('accepts an older incorporation year instead of assuming companies began after 2000', () => {
  const result = validate('U12345MH1857PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.incorporationYear, 1857);
});

test('rejects a CIN with year 0000', () => {
  const result = validate('U12345MH0000PTC123456');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_YEAR_ZERO'));
});

test('rejects a future incorporation year', () => {
  const result = validate('U12345MH2027PTC123456');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_FUTURE_YEAR'));
});

test('rejects a CIN with the wrong length', () => {
  const result = validate('U12345MH2020PTC12345');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_LENGTH'));
});

test('reports the exact position when O is typed instead of zero', () => {
  const result = validate('L17O10MH1973PLC019786');
  assert.equal(result.formatValid, false);
  const error = result.errors.find((item) => item.position === 4);
  assert.equal(error.code, 'CIN_EXPECTED_DIGIT');
  assert.match(error.message, /received O/);
});

test('rejects an invalid listing-status character', () => {
  const result = validate('X17110MH1973PLC019786');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_LISTING_CODE'));
});

test('rejects a letter in the industry-code segment', () => {
  const result = validate('L17A10MH1973PLC019786');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_EXPECTED_DIGIT' && error.position === 4));
});

test('warns, rather than failing, for an unrecognized three-letter company type', () => {
  const result = validate('U12345MH2020ZZZ123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.companyType, null);
  assert.ok(result.warnings.some((warning) => warning.code === 'CIN_UNKNOWN_COMPANY_TYPE'));
});

test('accepts the assignment LLPIN format AAA-1234', () => {
  const result = validate('AAA-1234');
  assert.equal(result.formatValid, true);
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.normalized, 'AAA-1234');
  assert.equal(result.decoded.entityType, 'Limited Liability Partnership');
  assert.equal(result.registrationChecked, false);
});

test('accepts a hyphenless LLPIN and adds the hyphen for display', () => {
  const result = validate('AAA1234');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'AAA-1234');
  assert.ok(result.normalizationNotes.some((note) => note.includes('Hyphen added')));
});

test('accepts lowercase LLPIN and normalizes to uppercase', () => {
  const result = validate('aaa-1234');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'AAA-1234');
  assert.ok(result.normalizationNotes.some((note) => note.includes('uppercase')));
});

test('trims leading and trailing whitespace', () => {
  const result = validate('  AAA1234  ');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'AAA-1234');
});

test('rejects a letter where an LLPIN digit is required', () => {
  const result = validate('AAA-12O4');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'LLPIN_EXPECTED_DIGIT' && error.position === 6));
});

test('rejects a digit where an LLPIN letter is required', () => {
  const result = validate('A1A-1234');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'LLPIN_EXPECTED_LETTER' && error.position === 2));
});

test('rejects an LLPIN with the wrong length', () => {
  const result = validate('AAA-123');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'LLPIN_INVALID_LENGTH'));
});

test('rejects an empty identifier', () => {
  const result = validate('   ');
  assert.equal(result.formatValid, false);
  assert.equal(result.identifierType, 'unknown');
  assert.ok(result.errors.some((error) => error.code === 'EMPTY_INPUT'));
});

test('rejects a non-string input safely', () => {
  const result = validate(null);
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'INPUT_NOT_STRING'));
});

test('keeps a malformed long CIN classified as CIN even if a hyphen was inserted', () => {
  const result = validate('L17110-MH1973PLC019786');
  assert.equal(result.identifierType, 'CIN');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_LENGTH'));
});

test('recognizes an FLC code but warns that the description has competing definitions', () => {
  const result = validate('U12345MH2020FLC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.companyTypeCode, 'FLC');
  assert.ok(result.warnings.some((warning) => warning.code === 'CIN_COMPANY_TYPE_DESCRIPTION_NOTE'));
});

test('keeps OR as a recognized Odisha CIN code', () => {
  const result = validate('U12345OR2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.state, 'Odisha (formerly Orissa)');
  assert.equal(result.decoded.stateCodeStatus, 'recognized-reference-code');
});

test('recognizes the MCA-documented TG code for Telangana', () => {
  const result = validate('U12345TG2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.state, 'Telangana');
  assert.equal(result.decoded.stateCodeStatus, 'recognized-reference-code');
});

test('recognizes UR from a government-issued Uttarakhand CIN example', () => {
  const result = validate('U12345UR2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.state, 'Uttarakhand');
});

test('keeps UA as an unmapped code until CIN-specific evidence is found', () => {
  const result = validate('U12345UA2020PTC123456');
  assert.equal(result.formatValid, true);
  assert.equal(result.decoded.state, null);
  assert.ok(result.warnings.some((warning) => warning.code === 'CIN_UNKNOWN_STATE_CODE'));
});


test('LAA-1234 is classified as LLPIN, not CIN', () => {
  const result = validate('LAA-1234');
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'LAA-1234');
});

test('UAB1234 is classified as LLPIN and receives a display hyphen', () => {
  const result = validate('UAB1234');
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'UAB-1234');
});

test('CT is decoded as Chhattisgarh while CG stays unverified as a CIN segment', () => {
  const ct = validate('U45200CT2008PTC020783');
  assert.equal(ct.formatValid, true);
  assert.equal(ct.decoded.state, 'Chhattisgarh');

  const cg = validate('U45200CG2008PTC020783');
  assert.equal(cg.formatValid, true);
  assert.equal(cg.decoded.state, null);
  assert.ok(cg.warnings.some((warning) => warning.code === 'CIN_UNKNOWN_STATE_CODE'));
});

test('normalizes Unicode dash punctuation in LLPIN', () => {
  const result = validate('AAA–1234');
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'AAA-1234');
  assert.ok(result.normalizationNotes.some((note) => /dash/i.test(note)));
});

test('removes invisible copy/paste characters with a note', () => {
  const result = validate('\uFEFFAAA-12\u200B34\u2060');
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.formatValid, true);
  assert.equal(result.normalized, 'AAA-1234');
  assert.ok(result.normalizationNotes.some((note) => /invisible/i.test(note)));
});

test('HELLO is reported as neither CIN nor LLPIN', () => {
  const result = validate('HELLO');
  assert.equal(result.identifierType, 'unknown');
  assert.equal(result.formatValid, false);
  assert.equal(result.errors[0].code, 'UNRECOGNIZED_IDENTIFIER');
  assert.match(result.errors[0].message, /not a CIN or LLPIN/i);
});

test('20-character CIN candidate reports a CIN length error', () => {
  const result = validate('U12345MH2020PTC12345');
  assert.equal(result.identifierType, 'CIN');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_LENGTH'));
  assert.match(result.errors[0].message, /21 characters; received 20/);
});

test('22-character CIN candidate reports a CIN length error', () => {
  const result = validate('U12345MH2020PTC1234567');
  assert.equal(result.identifierType, 'CIN');
  assert.equal(result.formatValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CIN_INVALID_LENGTH'));
  assert.match(result.errors[0].message, /21 characters; received 22/);
});

test('restored common state codes decode Rajasthan, Madhya Pradesh and Punjab', () => {
  const examples = [
    ['U24229RJ2011PTC035033', 'Rajasthan'],
    ['U40100MP2010PLC023131', 'Madhya Pradesh'],
    ['U21000PB2010PTC033587', 'Punjab']
  ];

  for (const [cin, state] of examples) {
    const result = validate(cin);
    assert.equal(result.formatValid, true, `${cin} should remain structurally valid`);
    assert.equal(result.decoded.state, state);
    assert.equal(result.decoded.stateCodeEvidence, 'real-cin-example-found');
  }
});

test('recognized standard state codes without a located CIN example are decoded with a warning', () => {
  for (const [code, state] of [['MN', 'Manipur'], ['SK', 'Sikkim']]) {
    const result = validate(`U12345${code}2020PTC123456`);
    assert.equal(result.formatValid, true);
    assert.equal(result.decoded.state, state);
    assert.equal(result.decoded.stateCodeEvidence, 'no-example-found');
    assert.ok(result.warnings.some((warning) => warning.code === 'CIN_STATE_CODE_NO_EXAMPLE'));
  }
});

test('AAA 1234 tells the user to remove the space', () => {
  const result = validate('AAA 1234');
  assert.equal(result.identifierType, 'LLPIN');
  assert.equal(result.formatValid, false);
  assert.equal(result.errors[0].code, 'LLPIN_UNEXPECTED_WHITESPACE');
  assert.match(result.errors[0].message, /Remove the space/);
  assert.match(result.errors[0].message, /AAA-1234 or AAA1234/);
});

test('a CIN with an internal space tells the user exactly what to remove', () => {
  const result = validate('U45200 CT2008PTC020783');
  assert.equal(result.identifierType, 'CIN');
  assert.equal(result.formatValid, false);
  assert.equal(result.errors[0].code, 'CIN_UNEXPECTED_WHITESPACE');
  assert.match(result.errors[0].message, /Remove the space at position 7/);
});

test('a CIN with a trailing comma tells the user to remove it', () => {
  const result = validate('U45200CT2008PTC020783,');
  assert.equal(result.identifierType, 'CIN');
  assert.equal(result.formatValid, false);
  assert.equal(result.errors[0].code, 'CIN_UNEXPECTED_COMMA');
  assert.match(result.errors[0].message, /Remove the trailing comma/);
});


test('every state-code example in the reference data decodes to its expected state', async () => {
  const { stateCodeExamples, stateCodes } = await import('../src/referenceData.js');

  for (const [code, example] of Object.entries(stateCodeExamples)) {
    const result = validate(example);
    assert.equal(result.formatValid, true, `${example} for ${code} should be structurally valid`);
    assert.equal(result.decoded.stateCode, code);
    assert.equal(result.decoded.state, stateCodes[code]);
    assert.equal(result.decoded.stateCodeExample, example);
  }
});
