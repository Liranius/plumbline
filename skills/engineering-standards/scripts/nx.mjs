import { posix } from 'node:path';

// Resolve only literal invocations. Project definitions and pnpm membership are independent.
const run =
  /^(?:(?:pnpm(?: exec)?|npx|yarn|bunx)\s+)?nx\s+run\s+["']?([@\w./-]+):([\w.-]+)(?::([\w.-]+))?["']?(?:\s|$)/;
const playwright = /^(?:(?:pnpm(?: exec)?|npx|yarn|bunx)\s+)?playwright\s+test\b/;

export function nxCommands(commands, definitions, plugins, configs) {
  const projects = new Map();
  const review = [];
  const resolved = [];
  for (const project of definitions) {
    if (!project.name) continue;
    const known = projects.get(project.name);
    if (known && known.dir !== project.dir) {
      review.push({ project: project.name, reason: 'ambiguous-project' });
      projects.set(project.name, { ambiguous: true });
    } else {
      const targets = known?.targets ?? new Map();
      for (const [name, task] of Object.entries(project.targets)) {
        // A target split across multiple files needs Nx's merge semantics.
        targets.set(
          name,
          targets.has(name) ? { ambiguous: true } : { task, source: project.source },
        );
      }
      projects.set(project.name, { ...project, targets });
    }
  }
  const invocations = [];
  for (const entry of commands) {
    const call = entry.cmd.match(run);
    if (call) invocations.push({ name: call[1], target: call[2], configuration: call[3], entry });
    else if (/\bnx\s+run\s+/.test(entry.cmd))
      review.push({ reason: 'dynamic-target', ci: entry.ci });
  }
  // Targets with no callers still supply an entry point, but cannot supply CI evidence.
  for (const [name, project] of projects) {
    for (const target of project.targets?.keys() ?? []) {
      if (!invocations.some((x) => x.name === name && x.target === target))
        invocations.push({ name, target, entry: {} });
    }
  }

  for (const { name, target, configuration, entry } of invocations) {
    const project = projects.get(name);
    if (!project || project.ambiguous) {
      if (!project) review.push({ project: name, target, reason: 'unknown-project', ci: entry.ci });
      continue;
    }
    const { dir, targets } = project;
    const definition = targets.get(target);
    const task = definition?.task;
    const ref = {
      project: name,
      target,
      source: definition?.source ?? project.source,
      ci: entry.ci,
    };
    if (definition?.ambiguous) {
      review.push({ ...ref, reason: 'ambiguous-target' });
      continue;
    }
    const plugin =
      configs.some((p) => posix.dirname(p) === dir) &&
      plugins.some(
        (p) =>
          (p?.plugin ?? p) === '@nx/playwright/plugin' &&
          (p?.options?.targetName ?? 'e2e') === target,
      );
    if (!task || (configuration && !task.configurations?.[configuration])) {
      review.push({ ...ref, reason: plugin ? 'inferred-target' : 'unknown-target' });
      continue;
    }
    const options = { ...task.options, ...task.configurations?.[configuration] };
    const body = options.command ?? task.command ?? (typeof task === 'string' ? task : undefined);
    const lines = Array.isArray(options.commands) ? [...options.commands] : [body];
    if (task.executor === '@nx/playwright:playwright' && typeof options.config === 'string')
      lines.push('playwright test --config "' + options.config + '"');
    let matched = false;
    for (const line of lines) {
      const cmd = typeof line === 'string' ? line : line?.command;
      if (typeof cmd !== 'string' || !playwright.test(cmd.trim())) continue;
      matched = true;
      // The Playwright plugin supplies a project-local working directory. Confirm it
      // against the effective graph before relying on it for execution.
      const inferred = plugin && !options.cwd && !task.executor;
      const cwd = options.cwd ?? (inferred ? dir : '.');
      if (typeof cwd !== 'string') {
        review.push({ ...ref, reason: 'dynamic-cwd' });
        continue;
      }
      const expand = (text) =>
        text.replaceAll('{projectRoot}', dir).replaceAll('{workspaceRoot}', '.');
      const path = posix.normalize(expand(cwd));
      if (/[$%{}]|^\/|^\.\.(\/|$)|^[A-Za-z]:/.test(path) || /[$%{}]/.test(expand(cmd))) {
        review.push({ ...ref, reason: 'dynamic-command' });
        continue;
      }
      if (inferred) review.push({ ...ref, reason: 'inferred-cwd' });
      resolved.push({
        cmd: expand(cmd.trim()),
        dir: path,
        ci: entry.ci,
        line: entry.line,
        script: entry.script ?? 'nx run ' + name + ':' + target,
        nx: { ...ref, cwd: path, inferred },
      });
    }
    if (!matched && (plugin || task.executor === '@nx/playwright:playwright'))
      review.push({ ...ref, reason: 'inferred-target' });
  }
  return { resolved, review };
}
