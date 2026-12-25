// Refreshes input/data/downloads.json, the list of corpus files available on the server.
// The build creates the download links from this list, so it does not need the files.
//
// Usage: npm run update-downloads -- [corpus folder]     (default: input/data/repo)
// The corpus folder must contain "open" and "restricted", with one folder per corpus.
const fs = require("fs");
const path = require("path");
const { downloadFormats } = require("../input/_data/corpora.js");

const LISTED_DIRS = ["open", "restricted"]; // "special_restrictions" is deliberately left out
const dataDir = path.join(__dirname, "../input/data");
const repoDir = path.resolve(process.argv[2] || path.join(dataDir, "repo"));
const listPath = path.join(dataDir, "downloads.json");

function subfolders(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

const warnings = [];
const list = {};

for (const access of LISTED_DIRS) {
  const accessDir = path.join(repoDir, access);
  // Stop instead of silently dropping all links of this access level
  if (!fs.existsSync(accessDir)) {
    console.error(`Folder not found: ${accessDir}\nThe list was not changed.`);
    process.exit(1);
  }
  list[access] = {};
  for (const folder of subfolders(accessDir)) {
    const id = folder.normalize("NFC");
    const known = downloadFormats(id).map(format => format.fileName);
    const present = fs.readdirSync(path.join(accessDir, folder))
      .filter(name => !name.startsWith("."))
      .map(name => name.normalize("NFC"));

    present.filter(name => !known.includes(name))
      .forEach(name => warnings.push(`${access}/${id}/${name}: unexpected file name, not listed`));
    const files = known.filter(name => present.includes(name));
    if (files.length) list[access][id] = files;
  }
}

// Compare with the metadata: a wrong ID or folder name means a missing link on the site
const corpora = JSON.parse(fs.readFileSync(path.join(dataDir, "corpora.json"), "utf-8"));
const expected = new Set();
for (const corpus of corpora) {
  const id = String(corpus.corpus_subcorpus_signet || "").trim().normalize("NFC");
  const access = String(corpus.corpus_admin_availability || "").trim().toLowerCase();
  if (!LISTED_DIRS.includes(access)) continue;
  expected.add(`${access}/${id}`);
  if (!list[access][id]) warnings.push(`${access}/${id}: in corpora.json, but no files found`);
}
for (const access of LISTED_DIRS) {
  for (const id of Object.keys(list[access])) {
    if (!expected.has(`${access}/${id}`)) {
      warnings.push(`${access}/${id}: files found, but no matching corpus in corpora.json`);
    }
  }
}

fs.writeFileSync(listPath, JSON.stringify(list, null, 2) + "\n");

for (const access of LISTED_DIRS) {
  const files = Object.values(list[access]);
  console.log(`${access}: ${files.length} corpora, ${files.flat().length} files`);
}
if (warnings.length) console.warn(`\nPlease check:\n- ${warnings.join("\n- ")}`);
