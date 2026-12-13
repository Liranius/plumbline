# Material sources

The Plumbline scripts, original example code and guides are supplied under the [MIT license](LICENSE). Copies of the notice travel with the [example](examples/dual-suite/LICENSE) and [inspection scripts](skills/engineering-standards/LICENSE).

| Path | Origin and changes |
| --- | --- |
| `skills/engineering-standards/scripts/` | Liranius, MIT. Static inspection for the v1.18 engineering baseline. On 2026-12-13 the entry point gained an explicit directory boundary and English and Chinese suite summaries. |
| `examples/dual-suite/` | Liranius, MIT. Adapted from the [Vue reference baseline](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) and the author's workspace templates. On 2026-12-13 the sample was reduced to a counter, two browser suites and a documentation example with separate check scopes. |
| `examples/existing-single/`, `examples/existing-nx/` | Liranius, MIT. Synthetic reading list samples built on 2026-12-13 using the counter setup and the boundaries of the [single package](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) and [Nx workspace](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf). Each includes the MIT license and its own dependency lockfile. |
| `verification/` | Liranius, MIT. Local reproduction, repair, repeat adoption and recovery checks for the bundled examples. |

The [lockfile](examples/dual-suite/pnpm-lock.yaml) identifies packages installed separately by pnpm. Playwright obtains Chromium separately. These dependencies and the actions referenced by the sample workflow retain their upstream terms. No dependency installations, browser binaries, third-party Skills or knowledge schemas are bundled.
