import { isBuiltin } from 'node:module';
import { posix } from 'node:path';

// Work from source text only. Keep string literals intact so comments, examples
// and type-only imports cannot be mistaken for executable package references.
const token =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|[\w$]+|[^\s]/g;
function imports(script) {
  const tokens = (script.match(token) ?? []).filter(
    (part) => !part.startsWith('//') && !part.startsWith('/*'),
  );
  const found = new Set();
  for (let i = 0; i < tokens.length; i++) {
    if (!['import', 'export', 'require'].includes(tokens[i]) || tokens[i - 1] === '.') continue;
    let k = i + 1;
    if (tokens[k] === '(') {
      k++;
      if (![')', ','].includes(tokens[k + 1])) continue;
    } else if (tokens[i] === 'require' || tokens[k] === '.' || tokens[k] === 'type') continue;
    else if (!/^['"]/.test(tokens[k])) {
      if (tokens[i] === 'export' && !['{', '*'].includes(tokens[k])) continue;
      let runtime = tokens[k] !== '{';
      if (tokens[k] === '{') {
        for (k++; k < tokens.length && tokens[k] !== '}'; k++) {
          if (['{', ','].includes(tokens[k - 1]) && !['type', '}'].includes(tokens[k]))
            runtime = true;
        }
      }
      while (k < tokens.length && !['from', ';', 'import', 'export'].includes(tokens[k])) k++;
      if (!runtime || tokens[k++] !== 'from') continue;
    }
    const specifier = tokens[k]?.match(/^['"]([^'"]+)['"]$/)?.[1];
    if (!specifier || isBuiltin(specifier)) continue;
    const name = specifier.match(/^((?:@[\w.-]+\/)?[\w-][\w.-]*)(?:\/|$)/)?.[1];
    if (name) found.add(name);
  }
  return found;
}

export function applicationDependencies(manifests, sources, read) {
  const byPackage = new Map();
  for (const path of sources) {
    if (
      !/(^|\/)src\//.test(path) ||
      /(?:^|\/)(?:__tests__|__mocks__|tests?|e2e|fixtures|stories)\//.test(path) ||
      /\.(?:spec|test|stories|d)\.[cm]?[jt]sx?$/.test(path)
    )
      continue;
    let dir = posix.dirname(path);
    while (dir !== '.' && !manifests.has(dir)) dir = posix.dirname(dir);
    const pkg = manifests.get(dir);
    if (!pkg || pkg.kind === 'other' || !posix.relative(dir, path).startsWith('src/')) continue;
    const entries = byPackage.get(dir) ?? new Map();
    byPackage.set(dir, entries);
    const content = read(path);
    const scripts = path.endsWith('.vue')
      ? [...content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1])
      : [content];
    for (const script of scripts) {
      for (const name of imports(script)) {
        if (name === pkg.data.name) continue;
        if (!entries.has(name)) entries.set(name, new Set());
        entries.get(name).add(path);
      }
    }
  }
  const result = [];
  const root = manifests.get('.')?.data;
  for (const [path, { kind, data }] of manifests) {
    if (kind === 'other') continue;
    const refs = byPackage.get(path) ?? new Map();
    const declaredVue =
      data.dependencies?.vue ?? data.devDependencies?.vue ?? data.peerDependencies?.vue;
    if (!refs.has('vue') && !(declaredVue && (byPackage.has(path) || manifests.size === 1)))
      continue;
    const imports = [...refs]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, paths]) => ({
        name,
        files: [...paths],
        declared: typeof data.dependencies?.[name] === 'string' && !!data.dependencies[name].trim(),
        devVersion: data.devDependencies?.[name],
        rootVersion: path === '.' ? undefined : root?.dependencies?.[name],
      }));
    result.push({
      path,
      imports,
      missing: imports.filter((item) => !item.declared).map((item) => item.name),
    });
  }
  return result;
}
