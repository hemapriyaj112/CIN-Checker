# Test cases and expected behaviour

Run the complete suite with:

```bash
npm test
```

The current suite contains **63 automated tests** across identifier validation, result handling, GitHub Pages paths and mobile CSS rules. The latest captured output is in `test-output.txt`.

## CIN and LLPIN validation

| Input / case | Expected behaviour |
|---|---|
| `L17110MH1973PLC019786` | CIN format accepted; supported fields decoded; result says **“Format valid — MCA registration not checked”**. |
| Lowercase CIN | Uppercased with a normalization note. |
| `U74140DL2015OPC284935` | `OPC` decoded as One Person Company. |
| CIN with unknown state code such as `XX` | CIN remains structurally format-valid and receives an unknown-state warning. |
| `U12345TG2020PTC123456` | `TG` decoded as Telangana. |
| `U12345TS2020PTC123456` | `TS` decoded as Telangana; the reference data records `U29100TS2026PLC213610` as a public CIN example. |
| `U12345OR2020PTC123456` | `OR` decoded as Odisha (formerly Orissa). |
| `U12345UR2020PTC123456` | `UR` decoded as Uttarakhand. |
| `U45200CT2008PTC020783` | `CT` decoded as Chhattisgarh. |
| `U45200CG2008PTC020783` | Structurally accepted, but `CG` remains an unknown state code. |
| `U24229RJ2011PTC035033` | Rajasthan decoded from a public CIN example. |
| `U40100MP2010PLC023131` | Madhya Pradesh decoded from a public CIN example. |
| `U21000PB2010PTC033587` | Punjab decoded from a public CIN example. |
| `MN` or `SK` in the state segment | State name is decoded from reference material, but a warning says no CIN example was located in this research pass. |
| `UA` in the state segment | Not decoded; unknown-state warning. |
| Unknown three-letter company type | CIN remains format-valid and receives a company-type warning. |
| `FLC` company type | Recognized, with a warning that reference descriptions conflict. |
| 20- or 22-character value beginning with `L` or `U` | Classified as a CIN candidate and reports a 21-character length error. |
| 21-character CIN with an invalid character | CIN position-specific character error. |
| CIN with year `0000` | Invalid incorporation year. |
| CIN with a future year | Invalid future incorporation year. |
| Older incorporation year such as `1857` | Does not fail solely because it is before 2000. |
| `AAA-1234` | LLPIN accepted in the assignment's hyphenated format. |
| `AAA1234` | LLPIN accepted; display value normalized to `AAA-1234`. |
| `LAA-1234` | Classified as LLPIN, not CIN. |
| `UAB1234` | Classified as LLPIN; display hyphen inserted. |
| `AAA–1234` | Unicode dash normalized to a standard hyphen. |
| LLPIN with invisible copy/paste characters | Invisible format characters removed with a normalization note. |
| `AAA 1234` | LLPIN invalid; message identifies the space to remove and gives accepted forms. |
| CIN with an internal space | CIN candidate invalid; message identifies the space position to remove. |
| CIN with a trailing comma | CIN candidate invalid; message says to remove the trailing comma. |
| `HELLO` | Reported as neither CIN nor LLPIN, not as a CIN length error. |
| Blank input | Empty-input error. |
| Non-string input to the validator | Safe input-type error. |

## Duplicate handling

| Input lines | Expected behaviour |
|---|---|
| Line 2: `aaa1234`; line 5: `AAA-1234` | Line 5 is marked as a duplicate of line 2. |
| Line 2: `aaa1234`; line 5: `AAA-1234`; line 8: `AAA–1234` | Both later lines point to the first occurrence, line 2. |
| Different normalized identifiers | No duplicate marker. |
| Duplicate results exported as CSV | CSV has a **Duplicate of line** column; the first occurrence is blank and later matches contain the first line number. |

Duplicate comparison uses the validator's normalized value, so case, compact LLPIN formatting and supported Unicode dash cleanup are taken into account. The original input line numbers are retained even when blank lines are skipped.

## Filters, batches and CSV

| Feature / case | Expected behaviour |
|---|---|
| **All** filter | Includes every checked result. |
| **Invalid** filter | Includes only results where `formatValid` is false. |
| **Warnings** filter | Includes every result with at least one warning, including results that are also format-invalid. |
| Initial results display | Shows up to 25 matching results. |
| **Show next 25** | Reveals the next batch; later matching results remain available. |
| Filter changed after checking | Display resets to the first 25 results for that filter. |
| CSV with a selected filter | Exports all results matching that filter, not only the currently visible batch. |
| CSV content | Includes original and normalized identifiers, duplicate line, validation status, errors, warnings, normalization notes, decoded CIN fields, and the registration-check status. |
| CSV values containing commas, quotes or line breaks | Values are escaped for CSV output. |
| CSV input beginning with spreadsheet formula characters | Formula-leading user text is prefixed to reduce spreadsheet formula-injection risk. |

## GitHub Pages paths and mobile layout

| Area | Expected behaviour |
|---|---|
| Page assets | `index.html` uses relative `./styles.css` and `./ui.js` paths. |
| FileSure logo link | Uses the relative `./` project-root link. |
| Mobile breakpoint | Phone-specific CSS is scoped to `max-width: 600px`. |
| Mobile intro | The longer `.intro-copy` paragraph is hidden at the phone breakpoint. |
| Mobile input | The textarea is compacted while the input panel and primary Check button remain visible in the layout. |
| Mobile notice | Explanatory notice text is condensed, while **“Format valid — MCA registration not checked”** remains displayed. |
| Laptop / desktop | Base layout declarations are checked separately and are not replaced by phone-only rules. |

The mobile tests inspect the committed HTML and CSS declarations. They do **not** launch a real browser, capture a 375px screenshot, or measure the rendered position of the input and button in device pixels.
