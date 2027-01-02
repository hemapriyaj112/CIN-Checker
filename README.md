# FileSure CIN / LLPIN Format Checker

**Live website:** [https://hemapriyaj112.github.io/CIN-Checker/](https://hemapriyaj112.github.io/CIN-Checker/)

FileSure checks the **format** of Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It can decode selected CIN fields from the reference data in this project. It does not connect to the Ministry of Corporate Affairs (MCA).

## Features

- Enter multiple CINs and LLPINs, one per line. Each non-empty line receives its own result.
- See format errors, warnings, normalization notes and decoded CIN fields. LLPIN results explain that an LLPIN does not encode a state, incorporation year or listing status.
- Use the **All**, **Invalid** and **Warnings** filters. The Warnings filter includes any result with at least one warning, whether or not its format is valid.
- Results are initially displayed in batches of **25**. Select **Show next 25** to reveal more results.
- Download a CSV for the selected filter. The download includes every matching result in that filter, not only the rows currently shown in the 25-row batch. The CSV includes the original and normalized values, validation messages, decoded fields, and a **Duplicate of line** column.
- Duplicate lines are identified after validator cleanup. For example, `aaa1234`, `AAA-1234` and `AAA–1234` normalize to the same LLPIN; later occurrences point to the first input line.
- Lowercase letters are uppercased, supported long dash characters are changed to a regular hyphen, and invisible copy/paste formatting characters are removed with a note. Leading and trailing whitespace is trimmed.
- Internal spaces and stray commas in CINs are not silently discarded. The checker tells the user what to remove.

A successful result is labelled **“Format valid — MCA registration not checked”**. This label is intentional: a format match is not proof that MCA issued the identifier, that the entity exists, or that a registration is active.

## Run locally

Requires **Node.js 20 or later**. The project has no third-party runtime dependencies, so a separate dependency-install step is not required.

```bash
npm test
npm start
```

After `npm start`, open [http://127.0.0.1:4173](http://127.0.0.1:4173) in your browser. The local server uses Node.js built-in modules. It serves the project on `127.0.0.1` and uses port `4173` by default; `PORT` and `HOST` can be overridden through environment variables.

To run only one test file, use for example:

```bash
node --test test/validateIdentifier.test.js
```

## How the files connect

The browser flow is:

`index.html` (page and input) → `ui.js` (reads input and handles actions) → `src/validateIdentifier.js` (normalizes and validates each identifier) → `src/results.js` (marks duplicates, filters and batches results, builds CSV) → results displayed or downloaded.

The main files have these roles:

| File | Responsibility |
|---|---|
| `index.html` | Page structure, multiline input, Check and Clear buttons, filter controls, CSV button, results area and the MCA disclaimer. It loads the relative `./styles.css` and `./ui.js` assets, which also works from the GitHub Pages project path. |
| `styles.css` | Desktop and mobile presentation, including the phone layout rules at the 600px breakpoint. |
| `ui.js` | Reads non-empty input lines, keeps their original line numbers, calls the validator, renders result cards, and connects the filter, Show next 25, Clear and CSV actions. |
| `src/validateIdentifier.js` | Normalizes and checks one CIN or LLPIN, returns errors and warnings, and decodes supported CIN segments. It does not perform a registry lookup. |
| `src/referenceData.js` | Supplies the state-code names, state-code CIN examples and company-type descriptions used by the validator. |
| `src/results.js` | Marks duplicate normalized identifiers, applies the All / Invalid / Warnings filters, returns visible batches, and creates the CSV contents. |
| `server.js` | Starts the small local Node.js static-file server used by `npm start`. |
| `test/` | Automated tests for identifier validation, result helpers, GitHub Pages relative paths and mobile CSS rules. |
| `TEST-CASES.md` | Human-readable summary of important expected behaviours covered by the automated suite. |
| `test-output.txt` | Captured output from the latest `npm test` run included with this project snapshot. |

`src/validateIdentifier.js` imports `src/referenceData.js`. The page script (`ui.js`) imports both the validator and the result helpers. `index.html` does not embed validation logic; it provides the input and page elements that `ui.js` uses.

## Identifier handling

- A 21-character value is treated as a CIN candidate, even if its first character is wrong. A 20- or 22-character value beginning with `L` or `U` is also treated as a CIN candidate and receives a specific length error.
- LLPIN shape is checked before the CIN `L` / `U` prefix, so `LAA-1234` and `UAB1234` are treated as LLPINs.
- The project brief's LLPIN format is `AAA-1234`; the compact `AAA1234` form is also accepted and displayed with a hyphen.
- Long Unicode dashes are normalized to `-`. Invisible copy/paste format characters are removed with a note. Lowercase letters are uppercased.
- Internal spaces are not silently stripped. For example, `AAA 1234` and a CIN containing an internal space produce an instruction to remove the space.
- A trailing comma on a CIN produces an instruction to remove the comma.
- Unrecognized text such as `HELLO` is reported as neither CIN nor LLPIN, not as a malformed CIN.

## Limitations and evidence quality

- **No MCA lookup:** the tool checks text structure and decodes supported segments only. It does not confirm registration, legal existence, active status, or current company/LLP records.
- **Reference lists may be incomplete:** the state-code list and company-type list are not presented as exhaustive official specifications. Unknown state and company-type codes generate warnings rather than being guessed.
- **MN and SK have no located CIN example:** Manipur (`MN`) and Sikkim (`SK`) are recognized from state-abbreviation reference material, but this research pass did not locate a public CIN example for either. They are decoded with an explicit warning.
- **State-code evidence is mixed:** some examples are from government, regulator, tribunal or company-issued documents, but many are from third-party company-data websites. The examples show that a code appears in a publicly visible CIN; they are not an authoritative list and do not verify MCA registration.
- **Company-type meanings are not exhaustive or always settled:** only the codes in `src/referenceData.js` are decoded. Unknown types receive a warning. `FLC` is recognized but carries a warning because government reference documents give competing descriptions.
- **LLPIN format scope:** the exact `AAA-1234` split follows the take-home brief. Compact `AAA1234` is also accepted. This should not be treated as proof that every historical LLPIN used that exact split.

## State-code evidence

CIN state-code references are imperfect: MCA's published state-abbreviation table is useful evidence for common abbreviations, but it is not a complete CIN-specific code specification. This implementation separates **recognition** from **example evidence**:

- Where a real public CIN example was found, the code is decoded with `stateCodeEvidence: real-cin-example-found`.
- Where a common state code is listed in reference material but no real CIN example was found in this research pass, the state name is decoded with a warning and `stateCodeEvidence: no-example-found`.
- Codes outside this reference set remain unknown-state warnings; they do not invalidate the CIN's character structure.

The examples below establish that a code occurs in a publicly visible CIN. They are not MCA registration checks. Sources are mixed: government, regulator, tribunal, company-issued documents and public company-data records; many rows use third-party company-data sites.

| Code | State / Union Territory | Public CIN example found? | Example / evidence |
|---|---|---:|---|
| AN | Andaman and Nicobar Islands | Yes | `U45400AN2013PTC000201` — [company record](https://www.companyseekers.com/company/msm-techno-projects-private-limited/U45400AN2013PTC000201) |
| AP | Andhra Pradesh | Yes | `U15112AP2005PTC047759` — [company certificate hosted by Government Degree College](https://gdcseethanagaram.ac.in/userfiles/Adobe%20Scan%2026-Apr-2023%20%282%29.pdf) |
| AR | Arunachal Pradesh | Yes | `U45400AR2022PTC013716` — [company record](https://www.companyseekers.com/company/buting-abu-infrastructure-development-private-limited/U45400AR2022PTC013716) |
| AS | Assam | Yes | `U40101AS2003SGC007238` — [company listing](https://www.zaubacorp.com/companies-ASS-3) |
| BR | Bihar | Yes | `U45200BR2010PTC016215` — [Bihar RERA filing](https://rera.bihar.gov.in/Progress_Doc/RERAP01072019151719-110152146102024.pdf) |
| CH | Chandigarh | Yes | `U45201CH1994PTC015275` — [company record](https://www.viewaddress.com/company/2800041) |
| CT | Chhattisgarh | Yes | `U45200CT2008PTC020783` — [company record](https://www.zaubacorp.com/CHHATTISGARH-BUILDCON-PRIVATE-LIMITED-U45200CT2008PTC020783) |
| DD | Daman and Diu (historical territory) | Yes | `U85491DD2023PTC010025` — [company record](https://www.companyseekers.com/company/hello-exam-academy-private-limited/U85491DD2023PTC010025) |
| DN | Dadra and Nagar Haveli (historical territory code) | Yes | `U45200DN2013PTC000445` — [company record](https://www.companyseekers.com/company/tanvi-infravision-private-limited/U45200DN2013PTC000445) |
| DL | Delhi | Yes | `L40105DL1999PLC099328` — [NSE-hosted annual report](https://nsearchives.nseindia.com/annual_reports/AR_26920_PTC_2024_2025_A_14072025200308.pdf) |
| GA | Goa | Yes | `U55101GA2005PTC004101` — [published legal notice](https://epaper.navhindtimes.in/PageImages/PDF/2024/03/21/2103024-md-ga-11.pdf) |
| GJ | Gujarat | Yes | `U94990GJ2023NPL146489` — [NCLT order](https://efiling.nclt.gov.in/nclt/public/order_view.php?path=L0VmaWxlX0RvY3VtZW50L25jbHRkb2MvY2FzZWRvYy8yNDAxMTA1MDA4NzYyMDI0LzA0L09yZGVyLUNoYWxsYW5nZS8wNF9vcmRlci1DaGFsbGFuZ2VfMDA0XzE3MTA5MzcxNDQ1NjI1Mzg4NDg2NWZhZDQzODgwYmQ0LnBkZg%3D%3D) |
| HP | Himachal Pradesh | Yes | `U22190HP2015PTC001066` — [company listing](https://www.zaubacorp.com/companies-list/pincode-175001/companytype-PTC/status-Active/balancesheetdate-2023-03-31/roc-ROC%20Himachal%20Pradesh-company.html) |
| HR | Haryana | Yes | `U45201HR2003PLC082732` — [company-issued creditor notice](https://www.bptp.com/common/images/soa/n/Volume-I_BPTP%20Limited_Notice%20ofSecured%20Creditors.pdf) |
| JH | Jharkhand | Yes | `U01611JH2023PTC020411` — [company record](https://olaw.in/company-incorporation/lah-aajiwika-kamdara-producer-company-limited-u01611jh2023ptc020411) |
| JK | Jammu and Kashmir | Yes | `U40105JK2011PTC003321` — [company annual report](https://www.cvppindia.com/admin_panel/Files/920216012684.pdf) |
| KA | Karnataka | Yes | `L45201KA1995PLC018475` — [Haryana RERA filing](https://haryanarera.gov.in/view_project/project_preview_open/365) |
| KL | Kerala | Yes | `U45200KL2011PTC028812` — [IBBI liquidation notice](https://ibbi.gov.in/uploads/auction_notice_liquidation/digital_pdf/LiqAN1751368023_8321.pdf) |
| LD | Lakshadweep | Yes | `U51900LD2015PTC019311` — [company record](https://www.zaubacorp.com/HAVENS-MARKETING-PRIVATE-LIMITED-U51900LD2015PTC019311) |
| MH | Maharashtra | Yes | `L30007MH2004PLC148165` — [company annual report](https://www.syrmasgs.com/investor-relations/wp-content/uploads/2023/08/Intimation-of-19th-AGM_Syrma-SGS-AR_Signed.pdf) |
| ML | Meghalaya | Yes | `U74109ML2023PTC014004` — [company record](https://www.zaubacorp.com/ALOGA-PROJECTS-ML-PRIVATE-LIMITED-U74109ML2023PTC014004) |
| MN | Manipur | **No** | Code is included from state-abbreviation reference material; no CIN example was located in this research pass. |
| MP | Madhya Pradesh | Yes | `U40100MP2010PLC023131` — [IndiaFilings company record](https://www.indiafilings.com/search/dada-dhuniwale-khandwa-power-limited-cin-U40100MP2010PLC023131) |
| MZ | Mizoram | Yes | `U40101MZ2011PLC008269` — [company listing](https://www.zaubacorp.com/companies-list/state-MIZORAM/companytype-PLC/listed-Unlisted/roc-ROC%20Guwahati-company.html) |
| NL | Nagaland | Yes | `U01100NL2021PTC013563` — [company listing](https://www.zaubacorp.com/companies-list/nic-listed-/state-NAGALAND/listed-Unlisted/status-Active/paidupcapital-C-company.html) |
| OD | Odisha | Yes | `U20119OD2025PLC050165` — [company record](https://www.thecompanycheck.com/company/od-syngas-chemicals-limited/U20119OD2025PLC050165) |
| OR | Odisha (formerly Orissa) | Yes | `U85300OR2019NPL031659` — [public company listing](https://www.zaubacorp.com/companies-OR-1) |
| PB | Punjab | Yes | `U21000PB2010PTC033587` — [company listing](https://www.zaubacorp.com/companies-PUNJAB-4) |
| PY | Puducherry | Yes | `U24240PY2015PTC003028` — [company listing](https://www.zaubacorp.com/companies-list/state-PONDICHERRY/pincode-607402/age-E-company.html) |
| RJ | Rajasthan | Yes | `U24229RJ2011PTC035033` — [company record](https://www.zaubacorp.com/RAJPUTANA-COATINGS-PRIVATE-LIMITED-U24229RJ2011PTC035033) |
| SK | Sikkim | **No** | Code is included from state-abbreviation reference material; no CIN example was located in this research pass. |
| TG | Telangana | Yes | `L24110TG1991PLC012471` — [SEBI-hosted company document](https://www.sebi.gov.in/web/?file=%2Fsebi_data%2Fattachdocs%2Fmar-2020%2F1584349002928.pdf); MCA also recorded the AP-to-TG transition in its [June 2014 newsletter](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf) |
| TS | Telangana | Yes | `U29100TS2026PLC213610` — [company listing](https://www.zaubacorp.com/companies-list/state-TELANGANA/companytype-PLC/status-Active/age-A-company.html) |
| TN | Tamil Nadu | Yes | `U45200TN2008PTC067383` — [company record](https://www.companyseekers.com/company/mh-smartcity-promoters-private-limited/U45200TN2008PTC067383) |
| TR | Tripura | Yes | `U01100TR2020PTC013853` — [company listing](https://www.zaubacorp.com/companies-TR-271) |
| UP | Uttar Pradesh | Yes | `U45000UP2008PTC034693` — [NCLT order](https://efiling.nclt.gov.in/nclt/public/order_view.php?path=L0VmaWxlX0RvY3VtZW50L25jbHRkb2MvY2FzZWRvYy8wOTAyMTA5MDA1MjEyMDI0LzA0L09yZGVyLUNoYWxsYW5nZV8wMDRfMTcyMDAwODEwNzE5ODYzMTkzNjc2Njg1M2RhYjNkOWIyLnBkZg%3D%3D) |
| UR | Uttarakhand | Yes | `U40101UR2004GOI028675` — [Power Transmission Corporation of Uttarakhand notice](https://ptcul.org/images/news/1364075_advt-542021.pdf) |
| WB | West Bengal | Yes | `U45208WB2008PTC130740` — [NCLT order](https://efiling.nclt.gov.in/nclt/public/order_view.php?path=L0VmaWxlX0RvY3VtZW50L25jbHRkb2MvY2FzZWRvYy8xOTA4MTM0MDQwMjkyMDIxLzA0L09yZGVyLUNoYWxsYW5nZV8wNF8xNzA5MjA2ODY5MTQ2MDE2ODA5NjY1ZTA2ZDU1NTNlMWIucGRm) |

### Codes not decoded as CIN state segments

The MCA's broader state-abbreviation table includes `CG`, `DH` and `UK`, but that table is not a CIN-specific code specification. In the examples located here:

- Chhattisgarh appears as `CT` (`U45200CT2008PTC020783`), not `CG`.
- Dadra and Nagar Haveli appears as `DN`; Daman and Diu appears as `DD`. `DH` was not found in an actual CIN.
- Uttarakhand appears as `UR` in a government-issued CIN. `UK` and the older-looking `UA` were not found in an actual CIN.
- `UT` and `LA` were not verified as CIN segment codes in this research pass.

These remain unknown-state warnings rather than silently guessed state names. The MCA's [state-abbreviation table](https://www.mca.gov.in/bin/dms/getdocument?mds=ufb472J7Xw4%2BNuStNOdCTQ%3D%3D&type=open) is retained as a secondary reference, not treated as the definitive CIN segment specification.

## Company-type codes

The validator currently recognizes the company-type codes present in `src/referenceData.js`: `FLC`, `FTC`, `GAP`, `GAT`, `GOI`, `NPL`, `OPC`, `PLC`, `PTC`, `SGC`, `ULL` and `ULT`. This set may be incomplete. `FLC` carries a warning because government references give competing descriptions. Unknown three-letter type codes remain warnings and do not invalidate the CIN's character structure.

## Reference material

- [MoSPI ASI Manual 2023–24](https://www.mospi.gov.in/sites/default/files/publication_reports/ASI/Instruction-Manual-2023-24.pdf): CIN segment layout.
- [MCA state-abbreviation table](https://www.mca.gov.in/bin/dms/getdocument?mds=ufb472J7Xw4%2BNuStNOdCTQ%3D%3D&type=open): broader state abbreviations; not treated as a complete CIN code list.
- [MCA June 2014 Newsletter](https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf): Telangana CIN code history.
- [FIU-IND FINGate Manual](https://fiuindia.gov.in/pdfs/quicklinks/User_Manual_Reports_FINGate_Portal.pdf): CIN and LLPIN field format.
- [MCA Corporate Data Management metadata](https://www.mcacdm.nic.in/docs/metadata.pdf): corporate master-data fields.
