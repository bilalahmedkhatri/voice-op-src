// Optional live regression check: read-only transactions, no stored fixtures.
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
require('dotenv').config({path: '.env.local', quiet: true});
const resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function(request, ...args) {
  return resolve.call(this, request.startsWith('@/') ? path.resolve(request.slice(2)) : request, ...args);
};
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true}, fileName: filename,
}).outputText, filename);
Module._load = function(request, parent, isMain) {
  if (request === 'server-only') return {};
  // Outside an HTTP request there is no Next request context to opt into.
  if (request === 'next/server') return {connection: async () => {}};
  return load.call(this, request, parent, isMain);
};
const {database} = require('../app/lib/blog/database.ts');
const {listBlogPage, getPost, publishedIndex} = require('../app/lib/blog/queries.ts');
(async () => {
  try {
    // This seed only exists in a query parameter; nothing is inserted into DB.
    const seed = {slug: 'reader-parameter-regression-probe', publishDate: '9999-01-01T00:00:00Z'};
    const result = await listBlogPage('en', 1, [seed]);
    assert.ok(result.references.some(reference => reference.source === 'static' && reference.key === seed.slug));
    assert.ok(result.references.length <= 12);
    assert.equal(await getPost('en', 'reader-check-missing-post-01a17aad'), null);
    const index = await publishedIndex();
    console.log(JSON.stringify({readOnlyReader: 'passed', jsonParameter: 'passed', publishedRecords: index.length}));
  } catch (error) {
    console.error('Blog reader verification failed:', error.code || error.name);
    process.exitCode = 1;
  } finally {
    if (process.env.BLOG_DATABASE_URL) await database().end({timeout: 1});
  }
})();
