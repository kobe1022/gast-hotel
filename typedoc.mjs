// https://typedoc.org/documents/Options.html
/* global module */
/** @type {import('typedoc').TypeDocOptions} */
const config = {
  out: 'extras/doc/api',
  entryPoints: ['src'],
  entryPointStrategy: 'expand',
  exclude: ['src/**/*.test.mts'],
  excludePrivate: true,
  validation: {
    invalidLink: true,
  },
  // https://shiki.matsu.io/languages
};

// oxlint-disable-next-line import/no-default-export
export default config;
