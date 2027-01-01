/**
 * CIN decoding reference data.
 *
 * `stateCodes` contains state/UT codes that this project is prepared to decode.
 * `stateCodeExamples` records a public CIN example for codes where one was
 * located during this research pass. A code without an example is still
 * recognized from the state-code reference, but the validator adds a warning.
 * This is not an MCA registration check or a complete official specification.
 */
export const stateCodes = Object.freeze({
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CT: 'Chhattisgarh',
  DD: 'Daman and Diu (historical territory)',
  DN: 'Dadra and Nagar Haveli (historical territory code)',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha (formerly Orissa)',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TG: 'Telangana',
  TS: 'Telangana',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UR: 'Uttarakhand',
  WB: 'West Bengal'
});

/**
 * One public example per state code for which a real CIN was located.
 * The links and source quality are documented in README.md. These examples
 * establish that a code occurs in a CIN; they do not prove current MCA status.
 */
export const stateCodeExamples = Object.freeze({
  AN: 'U45400AN2013PTC000201',
  AP: 'U15112AP2005PTC047759',
  AR: 'U45400AR2022PTC013716',
  AS: 'U40101AS2003SGC007238',
  BR: 'U45200BR2010PTC016215',
  CH: 'U45201CH1994PTC015275',
  CT: 'U45200CT2008PTC020783',
  DD: 'U85491DD2023PTC010025',
  DN: 'U45200DN2013PTC000445',
  DL: 'L40105DL1999PLC099328',
  GA: 'U55101GA2005PTC004101',
  GJ: 'U94990GJ2023NPL146489',
  HP: 'U22190HP2015PTC001066',
  HR: 'U45201HR2003PLC082732',
  JH: 'U01611JH2023PTC020411',
  JK: 'U40105JK2011PTC003321',
  KA: 'L45201KA1995PLC018475',
  KL: 'U45200KL2011PTC028812',
  LD: 'U51900LD2015PTC019311',
  MH: 'L30007MH2004PLC148165',
  ML: 'U74109ML2023PTC014004',
  MP: 'U40100MP2010PLC023131',
  MZ: 'U40101MZ2011PLC008269',
  NL: 'U01100NL2021PTC013563',
  OD: 'U20119OD2025PLC050165',
  OR: 'U85300OR2019NPL031659',
  PB: 'U21000PB2010PTC033587',
  PY: 'U24240PY2015PTC003028',
  RJ: 'U24229RJ2011PTC035033',
  TG: 'L24110TG1991PLC012471',
  TS: 'U29100TS2026PLC213610',
  TN: 'U45200TN2008PTC067383',
  TR: 'U01100TR2020PTC013853',
  UP: 'U45000UP2008PTC034693',
  UR: 'U40101UR2004GOI028675',
  WB: 'U45208WB2008PTC130740'
});

/**
 * These are listed state codes for which this research pass did not locate a
 * real CIN example. They may still be decoded, but with an explicit warning.
 */
export const stateCodesWithoutExample = Object.freeze(['MN', 'SK']);

/**
 * Codes deliberately not decoded as CIN state segments:
 * - CG appears in a generic MCA state-abbreviation table, but the located
 *   Chhattisgarh CIN uses CT. No actual CIN containing CG was found.
 * - DH/UK appear in broader abbreviation material, but actual samples found
 *   here use DN/DD and UR respectively.
 * - UA/UT/LA are not supported by a CIN-specific example in this research.
 */
export const unverifiedStateCodes = Object.freeze(['CG', 'DH', 'UK', 'UA', 'UT', 'LA']);

// Descriptions retained from the original test baseline for compatibility.
export const companyTypeCodes = Object.freeze({
  FLC: 'Conflicting official descriptions (see warning)',
  FTC: 'Private limited foreign company incorporated in India',
  GAP: 'Guarantee and association public',
  GAT: 'Guarantee and association private',
  GOI: 'Union Government company',
  NPL: 'Section 25 company (historic code; the Companies Act, 2013 uses Section 8)',
  OPC: 'One Person Company',
  PLC: 'Public limited Indian non-government company',
  PTC: 'Private limited Indian non-government company',
  SGC: 'State Government company',
  ULL: 'Unlimited liability public company',
  ULT: 'Unlimited liability private company'
});

export const companyTypeNotes = Object.freeze({
  FLC: 'The Government of India ASI manual describes FLC as a public limited foreign company incorporated in India; FIU-IND describes it as a Financial Lease Company as Public Limited. The code is recognized, but the exact meaning is not presented as settled.'
});
