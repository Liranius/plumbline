// Only propose dependency versions that already exist locally. The caller decides
// which of these candidates to adopt and owns lockfile and behavioral checks.
export function dependencyChanges(report) {
  const { evidence, problems, runtimeDependencies } = report;
  if (problems.length) throw Error('Incomplete inspection: ' + problems.join(', '));
  if (evidence.recordConflict || (evidence.record && evidence.record !== report.revision))
    throw Error('Review current governance records before adoption');
  if (['conflict', 'review'].includes(evidence.knowledge.status))
    throw Error('Review the existing knowledge binding before adoption');
  const changes = [];
  for (const { path, imports } of runtimeDependencies) {
    for (const item of imports) {
      if (item.declared) continue;
      const version = item.devVersion ?? item.rootVersion;
      if (
        typeof version !== 'string' ||
        !version.trim() ||
        (item.devVersion && item.rootVersion && item.devVersion !== item.rootVersion)
      )
        throw Error('Review dependency version: ' + path + ' / ' + item.name);
      changes.push({ path, name: item.name, version });
    }
  }
  return changes;
}
