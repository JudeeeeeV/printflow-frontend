const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const read = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');

function render() {
  const exports = {};
  const compiled = ts.transpileModule(read('pages/PrivacyPage/PrivacyPage.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const jsx = (type, props) => typeof type === 'function' ? type(props) : { type, props };
  vm.runInNewContext(compiled, { exports, require: name => {
    if (name === 'react') return {};
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === 'react-router-dom') return { Link: 'a' };
    throw new Error(`Unexpected import ${name}`);
  } });
  const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : node == null ? '' : String(node);
  return text(exports.PrivacyPage({})).replace(/\s+/g, ' ');
}

test('the privacy notice states the retention period the API enforces', () => {
  const notice = render();
  assert.match(notice, /Documents and receipts are deleted 30 days after an order closes/);
  assert.match(notice, /completed, cancelled, rejected or expired/);
  assert.match(notice, /Republic Act No\. 10173/);
  assert.match(notice, /National Privacy Commission/);
});

test('the notice opens without signing in and is linked from the sign-in page', () => {
  assert.match(read('App.tsx'), /<Route path="\/privacy" element={<PrivacyPage \/>} \/>/);
  assert.match(read('pages/AuthPage/AuthPage.tsx'), /<Link to="\/privacy"/);
});
