# Validation regression tests

Run the complete test suite with `npm test`. The suite preserves the original 28 baseline tests (with one documented expectation update for TS based on a newly located real CIN example) and appends regression coverage for the previous bugs and the new feedback.

| Input / case | Expected behaviour |
|---|---|
| `LAA-1234` | LLPIN, not CIN |
| `UAB1234` | LLPIN; display hyphen inserted |
| `U45200CT2008PTC020783` | Chhattisgarh decoded from the actual `CT` example |
| `U45200CG2008PTC020783` | Format remains structurally acceptable; state remains unknown |
| `AAA–1234` | Unicode dash normalized to `-` |
| Invisible characters in `AAA-1234` | Removed with a normalization note |
| `HELLO` | Unrecognized identifier, not a CIN length error |
| 20- or 22-character value beginning with `L` or `U` | CIN candidate with an explicit 21-character length error |
| Rajasthan / Madhya Pradesh / Punjab examples | State name decoded from real CIN examples |
| `MN` and `SK` without located examples | State name decoded with a no-example warning |
| `AAA 1234` | LLPIN error instructs user to remove the space |
| CIN containing an internal space | CIN error identifies the space position to remove |
| CIN ending in a comma | CIN error instructs user to remove the trailing comma |
