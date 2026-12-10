# Task: desktop overview panel

Create a self-contained `index.html` with a compact desktop operations surface and a small overview panel that opens from a trigger. Use original styling. Keep all CSS and scripts in the file, with no external assets or network dependencies.

- Use `#source` for the opening button, `#overlay` for the panel, and `#done` for its close button. The panel is closed at first. Its initial destination width is 300 CSS px.
- The panel opens from the trigger geometry, using a 400 ms Web Animations transition on the panel (accessible to `getAnimations()` for reproducible measurement). Its destination can resize mid-flight. The evaluator pauses the animation at 120 ms, changes the destination width to 420 CSS px, and checks that the visible x, y, width and height jump by at most 2 CSS px. Retarget with the remaining 280 ms rather than restarting the full transition.
- Closing during a transition and reopening during exit should continue smoothly from the visible geometry; finishing an old animation must not close a newer panel.
- When fully closed, the panel must be hidden and inert, and focus must return to the opening button. Respect `prefers-reduced-motion` without long movement.

Deliver only the requested artifact and a short explanation of any limitations.
