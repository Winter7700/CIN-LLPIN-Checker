// CIN positions follow the MCA corporate data dictionary. These tables describe
// the identifier, not a live registry record. Historical codes remain accepted.
export const STATES = Object.freeze({
  AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CG: 'Chhattisgarh', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana',
  HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir', JH: 'Jharkhand',
  KA: 'Karnataka', KL: 'Kerala', MP: 'Madhya Pradesh', MH: 'Maharashtra',
  MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland',
  OD: 'Odisha', PB: 'Punjab', RJ: 'Rajasthan', SK: 'Sikkim',
  TN: 'Tamil Nadu', TR: 'Tripura', UK: 'Uttarakhand', UP: 'Uttar Pradesh',
  WB: 'West Bengal', AN: 'Andaman and Nicobar Islands', CH: 'Chandigarh',
  DH: 'Dadra and Nagar Haveli', DD: 'Daman and Diu', DL: 'Delhi',
  LD: 'Lakshadweep', PY: 'Puducherry', LA: 'Ladakh', TS: 'Telangana',
  OR: 'Odisha (legacy code)', UT: 'Uttarakhand (legacy code)',
  UA: 'Uttarakhand (legacy code)', DN: 'Dadra and Nagar Haveli (legacy code)',
  TG: 'Telangana (legacy code)', CT: 'Chhattisgarh (legacy code)',
});

export const COMPANY_TYPES = Object.freeze({
  PTC: 'Private Limited', PLC: 'Public Limited', OPC: 'One Person Company',
  GOI: 'Central Government Company', SGC: 'State Government Company',
  NPL: 'Not-for-Profit Company', FLC: 'Foreign Public Company (India)',
  FTC: 'Foreign Private Company (India)', ULL: 'Unlimited Public Company',
  ULT: 'Unlimited Private Company', GAP: 'Public Guarantee Company',
  GAT: 'Private Guarantee Company',
});

const emptyDetails = () => ({
  entity: null, listing: null, state: null, year: null, companyType: null,
  industry: null, registration: null,
});

export function normalizeIdentifier(value) {
  const trimmed = value.trim();
  // Avoid Unicode case folding turning non-ASCII lookalikes into valid codes.
  return /^[\x00-\x7F]*$/.test(trimmed) ? trimmed.toUpperCase() : trimmed;
}

export function validateIdentifier(value, currentYear = new Date().getFullYear()) {
  const identifier = normalizeIdentifier(value);
  const errors = [];
  const details = emptyDetails();
  const result = (kind) => ({
    identifier, kind, valid: errors.length === 0, errors,
    ...(errors.length ? { ...emptyDetails(), entity: kind === 'CIN' ? 'Company' : kind === 'LLPIN' ? 'LLP' : null } : details),
  });
  if (!identifier) {
    errors.push('An identifier is required.');
    return result('Unknown');
  }

  // Recognize the likely family even when a field is malformed.
  const hasLlpPrefix = /^[A-Z]{2,4}[-–—]/.test(identifier);
  const cinLike = !hasLlpPrefix && (identifier.length >= 15 || /^[LU][0-9]/.test(identifier));
  const llpLike = !cinLike && (identifier.includes('-') || /^[A-Z]{2,}/.test(identifier));
  if (cinLike) {
    if (identifier.length !== 21) {
      errors.push(`CIN must be 21 characters; received ${identifier.length}.`);
      return result('CIN');
    }
    if (!/^[LU]$/.test(identifier[0])) errors.push('Listing prefix must be L or U.');
    if (!/^\d{5}$/.test(identifier.slice(1, 6))) errors.push('Industry code must contain 5 digits.');
    const state = identifier.slice(6, 8);
    if (!/^[A-Z]{2}$/.test(state)) errors.push('State code must contain 2 letters.');
    else if (!Object.hasOwn(STATES, state)) errors.push(`Unrecognized state code: ${state}.`);
    const yearText = identifier.slice(8, 12);
    const year = Number(yearText);
    if (!/^\d{4}$/.test(yearText)) errors.push('Incorporation year must contain 4 digits.');
    else if (year < 1850 || year > currentYear) errors.push(`Incorporation year must be between 1850 and ${currentYear}.`);
    const type = identifier.slice(12, 15);
    if (!/^[A-Z]{3}$/.test(type)) errors.push('Company type must contain 3 letters.');
    else if (!Object.hasOwn(COMPANY_TYPES, type)) errors.push(`Unrecognized company type code: ${type}.`);
    const registration = identifier.slice(15);
    if (!/^\d{6}$/.test(registration)) errors.push('Registration number must contain 6 digits.');
    else if (registration === '000000') errors.push('Registration number cannot be all zeroes.');
    Object.assign(details, {
      entity: 'Company', listing: identifier[0] === 'L' ? 'Listed' : 'Unlisted',
      state: STATES[state], year: yearText, companyType: COMPANY_TYPES[type],
      industry: identifier.slice(1, 6), registration,
    });
    return result('CIN');
  }
  if (llpLike) {
    if (identifier.length !== 8) errors.push(`LLPIN must be 8 characters including the hyphen; received ${identifier.length}.`);
    if (!/^[A-Z]{3}/.test(identifier)) errors.push('LLPIN prefix must contain 3 letters.');
    if (identifier[3] !== '-') errors.push('LLPIN must have a hyphen after the 3-letter prefix.');
    if (!/^\d{4}$/.test(identifier.slice(4))) errors.push('LLPIN sequence must contain exactly 4 digits.');
    if (identifier.slice(4) === '0000') errors.push('LLPIN sequence cannot be all zeroes.');
    details.entity = 'LLP';
    return result('LLPIN');
  }
  errors.push('Unrecognized format. Use a 21-character CIN or an LLPIN like AAA-1234.');
  return result('Unknown');
}

// Blank lines are ignored. Duplicates share a row and retain their line numbers.
export function validateBatch(text, currentYear = new Date().getFullYear()) {
  const rows = [];
  const seen = new Map();
  const lines = text.split(/\r\n|\n|\r/);
  let entries = 0;
  for (let index = 0; index < lines.length; index++) {
    const value = lines[index].trim();
    if (!value) continue;
    entries++;
    const key = normalizeIdentifier(value);
    const existing = seen.get(key);
    if (existing) {
      existing.count++;
      if (existing.lines.length < 10) existing.lines.push(index + 1);
      continue;
    }
    const row = { ...validateIdentifier(value, currentYear), count: 1, lines: [index + 1] };
    seen.set(key, row);
    rows.push(row);
  }
  const valid = rows.reduce((sum, row) => sum + Number(row.valid), 0);
  return { rows, summary: { entries, total: rows.length, valid, invalid: rows.length - valid, duplicates: entries - rows.length } };
}
