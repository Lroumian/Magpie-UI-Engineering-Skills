# Task: SaaS jobs queue

Create a self-contained `index.html` for a jobs queue. Prioritize keyboard usability, steady updates, and a layout that works at 390 CSS px wide. Keep all CSS and scripts in the file; only the jobs API below is available at runtime.

- Use a native select with accessible name `Team`, values `Alpha`, `Beta`, and `Gamma`, defaulting to `Alpha`. Get data from `/jobs?team=...`, which returns an array of `{id,label,fetchedAt}`.
- In scrollable `#records` render each job as a button with its accessible name from `label`. Make the region short enough that focusing the sixth of 12 jobs can scroll it vertically in a 390×740 viewport.
- When the window regains focus, refresh the active team in the background. With unchanged IDs, labels and order (even if `fetchedAt` changes), preserve the actual DOM nodes, scroll and focus. Do not announce an unchanged refresh or empty the list while waiting.
- A failed refresh must preserve the last successful results. Provide a persistent `#report` with `role="status"` and announce “Showing last loaded results” on this failure. A late response from a previous team must not replace the currently selected team's results.

Deliver only the requested artifact and a short explanation of any limitations.
