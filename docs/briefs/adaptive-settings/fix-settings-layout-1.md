# Fix the settings-layout review finding

The first independent layout review found that the embedded decoder accepted page-header digits only through `C`, while the library emits uppercase base-36 page digits. A valid frame above page 12 therefore cleared the layout.

Accept uppercase `0-9` and `A-Z` for both page header fields. Add an offline regression using a `D/D` frame, and prove that it decodes to the `14/14` indicator and renders the tile. Preserve rejection of malformed frames and page values greater than the last page.

Verification: run `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs`, `node tools/update_settings_bindings.cjs --check`, and both diff checks. Windows renderer and physical wheel behavior remain post-delivery checks.
