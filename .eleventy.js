// .eleventy.js
const fs = require("fs");
const path = require("path");

const loadCorpora = require("./input/_data/corpora.js");
const loadMetadataSchema = require("./input/_data/metadataSchema.js");

module.exports = function (eleventyConfig) {
  [
    "input/css",
    "input/js",
    "input/publications",
    "input/notebooks",
    // input/data is NOT copied as a whole: only the files listed here are public.
    "input/data/corpora.json",
    "input/data/Dakoda_Metadata_Schema_v1.1.csv",
    "input/data/Dakoda_Metadata_Schema_v1.1.xlsx"
    // Corpus files (input/data/repo) are only linked, see input/data/downloads.json.
    // They are copied to the server separately.
  ].forEach(entry => eleventyConfig.addPassthroughCopy(entry));
  eleventyConfig.addPassthroughCopy({ "input/static/_redirects": "_redirects" });

  eleventyConfig.addFilter("slugifyCorpus", function (value) {
    return value
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");
  });

  eleventyConfig.addFilter("truncateTitle", function (str, maxLength = 35) {
    if (!str || str.length <= maxLength) return str;
    const trimmed = str.slice(0, maxLength);
    const clean = trimmed.replace(/\s+\S*$/, "");
    return clean + "...";
  });

  // Field list on the metadata pages, generated from the schema CSV
  eleventyConfig.addGlobalData("metadataSchema", loadMetadataSchema);

  eleventyConfig.addLayoutAlias("base", "layouts/base.njk");

  const corpora = loadCorpora();

  eleventyConfig.addCollection("corporaPages", function () {
    const seen = new Set();

    return corpora
      .map(corpus => {
        const lang = corpus.data.language;
        const fileSlug = corpus.fileSlug;
        const key = `${fileSlug}--${lang}`;

        if (seen.has(key)) return null;
        seen.add(key);

        return {
          title: corpus.title,
          fileSlug,
          data: corpus.data
        };
      })
      .filter(Boolean);
  });

  return {
    dir: {
      input: "input",
      includes: "../_includes",
      layouts: "../_includes/layouts",
      data: "data",
      output: "_site"
    },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};
