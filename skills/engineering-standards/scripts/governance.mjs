import { posix } from 'node:path';

const entry = /^(?:README|CONTRIBUTING|AGENTS)\.md$/i;
const policy =
  /^(?:docs\/(?:[^/]+\/)*)?(?:(?:engineering[-_. ])?(?:governance|baseline|maintenance|standards|adoption)|(?:全栈)?工程(?:规范|治理|维护|基线)(?:接入|记录|说明)*|仓库治理|CONTRIBUTING)\.md$/i;
const excluded =
  /(?:^|\/)(?:knowledge|archives?|history|examples?|node_modules|\.agents|\.codex|归档|历史)(?:\/|$)/i;

function linked(body) {
  const paths = [];
  for (const [, href] of body.matchAll(/\]\(\s*<?([^)\s?#>]+\.md)(?=[#?>\s)])/gi)) {
    // Only use paths that were actually visited by the safe repository walk.
    try {
      paths.push(posix.normalize(decodeURIComponent(href)));
    } catch {
      // Malformed links are not file paths.
    }
  }
  return paths;
}

function recordsIn(path, body) {
  const found = new Map();
  let historical = 0,
    fence = '',
    skillVersion,
    previous = '';
  const lines = body
    .replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ''))
    .split(/\r?\n/);
  for (const [i, line] of lines.entries()) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (marker && (!fence || marker.startsWith(fence))) {
      fence = fence ? '' : marker;
      continue;
    }
    if (fence || /^\s*>/.test(line) || !line.trim()) continue;
    const level = line.match(/^(#{1,6})\s/)?.[1].length;
    if (level && (!historical || level <= historical))
      historical = /历史|旧版|归档|迁移前|history|archived/i.test(line) ? level : 0;
    if (historical || /^\s*(?:历史(?:版本|记录)|旧版|此前|原先|曾经|原采用|原依据)/.test(line))
      continue;
    skillVersion ??= line.match(/\bengineering-standards[`\s@]+v?(\d+\.\d+\.\d+)\b/i)?.[1];
    const text = line.replace(/[*_`]/g, '');
    const version =
      (/(?:工程规范|工程治理|engineering-standards)/i.test(text) &&
        text.match(/(?:复核至|升级至|升级到|按规范|迁移至)\s*(v\d+\.\d+(?:\.\d+)?)\b/)?.[1]) ||
      text.match(
        /(?:工程规范|工程治理|engineering standards|规范版本)\s*(?:(?:接入|采用|执行|验收|维护|版本|记录|基线|复核|规范|决定|说明|[》:：|-])\s*){0,6}(v\d+\.\d+(?:\.\d+)?)\b/i,
      )?.[1] ||
      (level &&
        text.match(/^#+\s*(v\d+\.\d+(?:\.\d+)?)\s*(?:采用决定|验收记录|接入记录|执行记录)/)?.[1]) ||
      (/工程规范/.test(previous) && text.match(/^\s*依据\s*(v\d+\.\d+)\b/)?.[1]);
    previous = text;
    if (version && !found.has(version)) found.set(version, i + 1);
  }
  return [...found].map(([version, line]) => ({ path, line, version, skillVersion }));
}

export function governance(markdown, read, hints) {
  const entries = markdown.filter((p) => entry.test(p));
  const links = new Set(entries.flatMap((p) => linked(read(p))));
  const candidates = markdown
    .filter((p) => !excluded.test(p) && (entry.test(p) || policy.test(p) || links.has(p)))
    .sort();
  const records = candidates.flatMap((p) => recordsIn(p, read(p)));
  const governanceDocs = candidates.filter(
    (p) => policy.test(p) || records.some((r) => r.path === p),
  );
  const versions = new Set(records.map((r) => r.version));
  if (versions.size > 1)
    hints.push('工程规范版本冲突，核对现行记录与历史依据：' + [...versions].join('、'));
  return {
    governanceDocs,
    records,
    recordConflict: versions.size > 1,
    record: versions.size === 1 ? records[0].version : undefined,
  };
}

export function knowledgeBinding(current, committed) {
  const path = '.codex/basic-memory.json';
  function identity(body) {
    try {
      const { primaryProject, repository } = JSON.parse(body).basicMemory;
      if ([primaryProject, repository].every((v) => typeof v === 'string' && v.trim()))
        return { primaryProject, repository };
    } catch {
      // Missing, partial or unreadable bindings must never select a default identity.
    }
    return null;
  }
  if (current === null && committed === null) return { path, status: 'absent' };
  const binding = identity(current);
  const previous = identity(committed);
  if (!binding || (committed !== null && !previous)) return { path, status: 'review' };
  if (
    previous &&
    (previous.primaryProject !== binding.primaryProject ||
      previous.repository !== binding.repository)
  )
    return { path, status: 'conflict', ...binding, previous };
  return { path, status: 'preserve', ...binding };
}

// Record explicit settings only. No claims about package manager defaults or remote CI results.
export function installEvidence(yaml, workflows, read) {
  const engine = yaml.match(/^engineStrict:\s*(true|false)\s*(?:#.*)?$/m);
  const installs = [];
  for (const path of workflows) {
    for (const [index, line] of read(path).split(/\r?\n/).entries()) {
      const args = line.match(/^\s*(?:-\s*)?(?:run:\s*)?pnpm\s+(?:i|install)\b([^#;&|]*)/)?.[1];
      if (args === undefined) continue;
      const frozen = /(?:^|\s)--(?:no-frozen-lockfile|frozen-lockfile=false)(?:\s|$)/.test(args)
        ? false
        : /(?:^|\s)--frozen-lockfile(?:=true)?(?:\s|$)/.test(args)
          ? true
          : null;
      installs.push({ path, line: index + 1, frozen });
    }
  }
  return { engineStrict: engine ? engine[1] === 'true' : null, installs };
}
