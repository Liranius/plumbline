// Share the repository's reviewed implementation for check (--all / --since) and find.
import { main } from '../skills/basic-memory-setup/assets/vue-baseline/knowledge-review.mjs';

try {
  const report = main();
  console.log(JSON.stringify(report, null, 2));
  if (!report.complete) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
