# DAKODA Infrastructure Website

Source of the DAKODA infrastructure website, <https://dakoda.org>. It is a static, bilingual (German/English) site built with [Eleventy](https://www.11ty.dev/). It provides the corpus repository, the metadata schema, example notebooks and links to the [DAKODA dashboard](https://dakoda-dashboard.cats.fernuni-hagen.de).

## Getting started

You need **Node.js 22 or later**. If you use [nvm](https://github.com/nvm-sh/nvm), `nvm install` in the project folder picks the right version from `.nvmrc`.

```sh
git clone https://github.com/dakoda-project/DAKODA.git
cd DAKODA
npm ci
npm start
```

The site is then available at <http://localhost:8080> and reloads when you change a file.

| Command | What it does |
|---|---|
| `npm start` | Development server with live reload |
| `npm run build` | Deletes `_site/` and builds the site from scratch |
| `npm run preview` | Serves the finished build from `_site/` |

Use `npm ci` for a normal install: it installs exactly the versions in `package-lock.json`. Use `npm install` only to add or update packages, and commit the changed `package-lock.json`.

## Project structure

```
.eleventy.js              Eleventy configuration, including which files are published
_includes/layouts/        Page layout (header, navigation, footer)
input/                    Pages: *.de.njk (German) and *.en.njk (English)
input/repository/         Template for the corpus detail pages
input/_data/corpora.js    Turns corpora.json into corpus pages and download links
input/data/               Corpus metadata, metadata schema, display names
input/data/navigation.json  Navigation menu, German and English
input/data/statistics.json  Key figures on the landing page, German and English
input/data/downloads.json  List of the corpus files on the server
input/data/repo/          Optional local copy of the corpus files (not in Git)
input/notebooks/          Notebooks exported as HTML
input/publications/       BibTeX files for the landing page
input/css/, input/js/     Styles, images and scripts
scripts/                  Helper script that updates downloads.json
_site/                    Generated site (not in Git, do not edit)
```

## Editing pages

Most pages exist in two versions, for example `input/docs.de.njk` and `input/docs.en.njk`. The German version is the master: change it first, then update the English one to the same structure. The output path is set by `permalink` at the top of each file and must end in `.de.html` or `.en.html`; the language switch and the page language depend on it.

New pages also need an entry in the navigation menu, for both languages, in `input/data/navigation.json`.

### Layout and styles

All styles are in `input/css/styles.css`. To keep the pages consistent:

- Start each page with one `<h1>`, and use `<h2>` for sections. Spacing between headings, paragraphs and lists is automatic.
- Use the existing components: `.cards` with `.card` for groups of links, `.notice` for an important message and `.button` for the main action of a page.
- Avoid inline styles and new box styles. If you do need new CSS, use the variables at the top of the file for spacing, text sizes and colours.

## Adding a corpus

### 1. Add the metadata

Add an entry to `input/data/corpora.json`. The easiest way is to copy an existing entry and adapt it. These fields matter most for the site:

```json
{
  "corpus_name": "ABCD-L2",
  "corpus_subcorpus_signet": "ABCD-L2",
  "corpus_admin_name": "Full name of the corpus",
  "corpus_admin_acronym": "ABCD",
  "corpus_admin_availability": "open",
  "corpus_admin_URLdownload": "https://example.org/original-corpus",
  "corpus_design_l1Type": "multi",
  "corpus_proficiency_levelMin": "A2",
  "corpus_proficiency_levelMax": "C1",
  "corpus_subcorpus_sizeLearners": 100,
  "corpus_subcorpus_sizeTexts": 250,
  "task_interaction_mode": "written"
}
```

- `corpus_name` is required and determines the page address, here `/repository/abcd-l2/`. **Entries without it are skipped without an error.**
- `corpus_admin_availability` is `open`, `restricted`, `special restrictions` or `closed`.
- Learner and text counts in `input/data/speaker_text_counts_repo.json` take precedence over the values in `corpora.json`.

The repository table and both detail pages are generated from this entry.

### 2. Add the downloads

The corpus files are not in Git and not part of the build. They are stored on the server under `data/repo/`. The build creates the download links from a list of these files, `input/data/downloads.json`.

1. Name the files after `corpus_subcorpus_signet`. Every format is optional:

   ```
   open/ABCD-L2/
   ├── ABCD-L2_xmi.zip
   ├── ABCD-L2_txt.zip
   ├── ABCD-L2_meta.zip
   ├── metadata_overview_ABCD-L2_corpus.xlsx
   ├── ABCD-L2_tei.zip
   └── ABCD-L2_exb.zip
   ```

2. Copy the folder to `data/repo/open/` or `data/repo/restricted/` on the server, depending on `corpus_admin_availability`.
3. Update the list from a **complete** local copy of `data/repo/`, because corpora missing there are removed from the list:

   ```sh
   npm run update-downloads -- /path/to/repo
   ```

   Without a path, the script uses `input/data/repo/`, which Git ignores. It warns about unexpected file names and about corpora that don't match `corpora.json`.
4. Check the changes with `git diff input/data/downloads.json` and commit the file.

In a local preview, corpus links lead to a "not found" page because the files are only on the server.

### Restricted corpora

On the server, `/data/repo/restricted/` must only be accessible after a Shibboleth login. The links to these files are currently hidden. To show them once the login works, set `SHOW_RESTRICTED_DOWNLOADS` to `true` in `input/_data/corpora.js` and remove the notice about corpus access from the home and repository pages (`input/index.*.njk`, `input/repository.*.njk`).

Corpora with the availability `special restrictions` are currently not downloadable. Their files are kept in `data/repo/special_restrictions/` and are neither listed nor linked.

## Key figures on the landing page

The numbers are entered by hand in `input/data/statistics.json`, separately for German and English. They are only displayed if `show` is `true`.

## Updating the metadata schema

The field list on the metadata pages is generated from `input/data/Dakoda_Metadata_Schema_v1.1.csv` by `input/_data/metadataSchema.js`. Categories come from the field names: `corpus_admin_name` appears under `corpus` and `admin`.

To change the schema, update the `.xlsx` and `.csv` files together. For a new version with a new file name, also change the name in `.eleventy.js`, `input/_data/metadataSchema.js` and `_includes/metadata-schema.njk`.

## Publishing other files

Files in `input/data/` are **not** published automatically. To make one available for download, add its path to the list in `.eleventy.js`. It is then available under `/data/<filename>`.

To add a notebook, export it as HTML (`jupyter nbconvert --to html notebook.ipynb`), put it into `input/notebooks/` and link or embed it in `input/notebooks.de.njk` and `input/notebooks.en.njk`. Everything in that folder is published.

## Updating dependencies

Run `npm audit` and `npm outdated` from time to time, then `npm audit fix` and `npm run build`, and check the site.

Avoid `npm audit fix --force`: it can install incompatible versions.

## Deployment

The site is hosted on a university web server. Run `npm run build` and publish the contents of `_site/`. Always use `npm run build` rather than calling Eleventy directly, because only this removes outdated files from `_site/` first.

Corpus files are not part of `_site/`; copy them to the server separately (see [Add the downloads](#2-add-the-downloads)). Upload new files before you publish pages that link to them.

If you deploy with a tool that deletes extra files on the server (such as `rsync --delete`), protect `data/repo/` and `data/papers/` from deletion (for `rsync`: `--filter='P data/repo/' --filter='P data/papers/'`). Both contain files that exist only on the server and would otherwise be removed.

## Contributing

1. Create a branch: `git checkout -b feature/your-feature-name`
2. Make your changes and check them with `npm run build` and `npm run preview`.
3. Push the branch and open a pull request against `main`.
