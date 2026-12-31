"use strict";

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection from user-entered text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function csvRow(values) {
  return values.map(csvCell).join(",");
}

module.exports = { csvCell, csvRow };
