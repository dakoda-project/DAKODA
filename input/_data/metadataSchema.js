// Reads the metadata schema CSV and groups its fields for the metadata pages.
const fs = require("fs");
const path = require("path");

const CSV_PATH = path.join(__dirname, "../data/Dakoda_Metadata_Schema_v1.1.csv");
const COLUMNS = {
  name: "DAKODA variable",
  short: "Kurzname",
  de: "Erläuterung (deu)",
  en: "description (eng)",
  values: "value definition",
  repeatable: "repeatable"
};

const MIN_SUBGROUP = 3;   // fewer fields than this do not get their own subcategory
const SPLIT_ABOVE = 25;   // larger subcategories are split by the next part of the name

// CSV with quoted cells, which may contain commas, line breaks and doubled quotes
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function readFields() {
  const [header, ...rows] = parseCsv(fs.readFileSync(CSV_PATH, "utf-8").replace(/^\uFEFF/, ""));
  const index = {};
  for (const [key, column] of Object.entries(COLUMNS)) {
    index[key] = header.indexOf(column);
    if (index[key] < 0) throw new Error(`Column "${column}" not found in ${CSV_PATH}`);
  }
  return rows
    .map(row => Object.fromEntries(
      Object.entries(index).map(([key, i]) => [key, (row[i] || "").replace(/\s+/g, " ").trim()])
    ))
    .filter(field => field.name);
}

// The hierarchy comes from the field names: corpus_admin_name -> corpus > admin
module.exports = () => {
  const fields = readFields();
  const prefix = (name, length) => name.split("_").slice(0, length).join("_");
  // Number of fields below a prefix, e.g. "corpus_admin" -> 24
  const size = (name, length) =>
    fields.filter(f => f.name.startsWith(prefix(name, length) + "_")).length;

  const groups = new Map();
  for (const field of fields) {
    const depth = field.name.split("_").length;
    let level = 1;
    if (depth > 2 && size(field.name, 2) >= MIN_SUBGROUP) {
      level = 2;
      if (depth > 3 && size(field.name, 2) > SPLIT_ABOVE && size(field.name, 3) >= MIN_SUBGROUP) level = 3;
    }

    const groupName = prefix(field.name, 1);
    if (!groups.has(groupName)) groups.set(groupName, { name: groupName, count: 0, fields: [], subgroups: [] });
    const group = groups.get(groupName);
    group.count++;

    let target = group;
    if (level > 1) {
      const name = field.name.split("_").slice(1, level).join(" / ");
      target = group.subgroups.find(sub => sub.name === name);
      if (!target) group.subgroups.push(target = { name, fields: [] });
    }

    const start = field.name.includes("_") ? prefix(field.name, level) + "_" : "";
    target.fields.push({ ...field, prefix: start, rest: field.name.slice(start.length) });
  }
  return { count: fields.length, groups: [...groups.values()] };
};
