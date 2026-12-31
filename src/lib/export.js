const columns = [
  ['Identifier', 'identifier'], ['Format status', 'status'], ['Entity', 'entity'],
  ['Identifier kind', 'kind'], ['Listing', 'listing'], ['State', 'state'],
  ['Year', 'year'], ['Company type', 'companyType'], ['Errors', 'errorText'],
  ['Occurrences', 'count'],
];

export function exportCells(row) {
  const values = { ...row, status: row.valid ? 'Valid format' : 'Invalid format', errorText: row.errors.join(' | ') };
  return columns.map(([, key]) => String(values[key] ?? ''));
}

// Spreadsheet programs may interpret user input as a formula.
export function safeCell(value) {
  const text = String(value);
  return /^[\s\u0000-\u001f]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
}

export function makeExport(rows, delimiter = ',') {
  const escape = (value) => {
    const text = safeCell(value);
    return delimiter === ',' ? '"' + text.replaceAll('"', '""') + '"' : text.replace(/[\t\r\n]/g, ' ');
  };
  return [
    columns.map(([label]) => escape(label)).join(delimiter),
    ...rows.map((row) => exportCells(row).map(escape).join(delimiter)),
  ].join('\r\n');
}
