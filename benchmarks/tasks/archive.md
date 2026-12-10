# Work inbox: safe archive and focus recovery

Build a standalone, dependency-free `index.html` for an operations team. The same brief applies to both trial groups. Do not fetch application libraries, images, or fonts. There are two fixed work items: **Review access requests** (ID `access`) and **Verify monthly export** (ID `export`), in that order.

- Each item has a visible, keyboard-accessible button named `Archive Review access requests` or `Archive Verify monthly export`. Opening it shows a modal named `Archive <item>?` that names the item and explains that it will leave the work inbox. The modal has buttons named `Cancel` and `Archive item`; initially focus Cancel. Before a request, Escape and Cancel both close the modal, restore focus to the triggering row button, and make no write.
- Confirm calls `POST /archive` exactly once with JSON `{"id":"access"}` (or `export`). The testing server supplies the response. While the write is pending, leave the row visible, show `Archiving…`, and prevent double submission and dismissal; never claim completion early.
- On unsuccessful HTTP or network completion, keep the row and modal, show a message containing `Could not archive` inside the modal, and allow keyboard retry from the focused confirmation button.
- On success only, remove the item from the work inbox and close the modal. Move focus to the next remaining archive button. If there is no remaining item, show and move focus to a heading named `All caught up`. Announce the successful operation in a persistent status region.
- Test using keyboard alone at 320 and 960 CSS px. Neither the page nor the modal may require horizontal scrolling. Focus must remain visible. Keep the UI readable and make the archive action distinguishable from cancel.
- Keep the persistent status region `#report`. Use `#dialog-report` for status inside the modal while it is open. Other implementation choices are free. No screenshots can substitute for the interaction.
