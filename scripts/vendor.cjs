const { createHash } = require('node:crypto');
const { lstatSync, readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');

const vendor = path.resolve(__dirname, '../vendor');
const backend = 'ustuncem/cem-dotnet-backend';

// Only this reviewed first-party template ships buildable sources.
function backendFile(name) {
  return ['.gitattributes', '.github/workflows/verify.yml', '.template.config/template.json',
    'template-ignore.txt', 'CemBackend.slnx', 'Directory.Build.props', 'LICENSE', 'README.md'].includes(name) ||
    /^(src|tests)\/(?:[\w-][\w.-]*\/)+[\w-][\w.-]*\.(cs|csproj)$/.test(name);
}

function sources(directory) {
  if (!lstatSync(directory).isDirectory()) throw new Error('Expected a directory at ' + directory);
  const entries = JSON.parse(readFileSync(path.join(directory, 'versions.json'), 'utf8'));
  if (!Array.isArray(entries) || !entries.length) throw new Error('Missing vendor sources');
  const owners = new Set();
  for (const { repo, commit, root, include, license } of entries) {
    const owner = repo.split('/')[0].toLowerCase();
    const prefix = repo === backend ? [] : [root];
    if (!/^[\w-]+\/[\w.-]+$/.test(repo) || owners.has(owner) ||
        !/^[0-9a-f]{40}$/.test(commit) || !Array.isArray(include) || !include.length ||
        (repo === backend && root !== '.') ||
        [...prefix, ...include, license].some(file =>
          !file.split('/').every(part => /^(?!\.{1,2}$)[\w.-]+$/.test(part)))) {
      throw new Error('Invalid or duplicate vendor source: ' + repo);
    }
    owners.add(owner);
  }
  return entries;
}

// Hash the portable names as well as the exact upstream bytes. Never follow links.
function snapshot(directory) {
  const hash = createHash('sha256');
  const files = [];
  function visit(relative) {
    const file = path.join(directory, relative);
    const stat = lstatSync(file);
    if (stat.isDirectory()) {
      for (const name of readdirSync(file).sort()) visit(path.posix.join(relative, name));
    } else if (stat.isFile()) {
      files.push(relative);
      hash.update(JSON.stringify([relative, stat.size])).update(readFileSync(file));
    } else {
      throw new Error('Expected a regular vendor file at ' + file);
    }
  }
  visit('');
  return { files, sha256: hash.digest('hex') };
}

function verifiedFiles(directory, source) {
  const { files, sha256 } = snapshot(directory);
  if (sha256 !== source.sha256) throw new Error('Vendor files differ from the manifest: ' + directory);
  return files;
}

module.exports = { vendor, sources, snapshot, verifiedFiles, backend, backendFile };
