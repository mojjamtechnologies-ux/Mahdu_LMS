# Translation status

Language coverage in this update: English and Arabic (`en` / `ar`).

## Completed in this update
- Completed the Arabic admin locale for all keys currently referenced by the admin pages.
- Added Arabic translations for the website-content, applications, news/events, and facilities/gallery admin screens.
- Added translations for the admin timetable and exam scheduling screen, which previously had no translation hook.
- Added shared namespace fallback so admin screens can reuse existing Arabic translations for common, profile, class, and ID-card UI strings.
- The student, teacher, and parent navigation labels and role labels already use the Arabic navigation/common locale.

## Still required
- The page bodies and form controls inside the student, teacher, and parent portals still contain English literals and need to be converted to translation keys with Arabic values.
- A full dependency-backed TypeScript/Vite build should be run after installing dependencies.

## Update: all portals translated

Every remaining admin page and the whole student, teacher and parent portals (plus the shared components, receipt, set-password, route guards and API error messages) now go through i18next with full Arabic.

- New namespaces: `student`, `teacher`, `parent`, `shared` (registered in `src/i18n/index.ts`). New admin strings are under `admin` → `x`. Keys have the form `ns:x.slug`.
- Plurals use i18next plural suffixes (`_one`, `_other`, plus `_zero`/`_two`/`_few`/`_many` in Arabic).
- `tl(english, ns)` in `src/i18n/index.ts` translates labels that are stored as English text (statuses, day names, relationships). If a value has no translation it shows as-is.
- `dateLocale()` gives Arabic month names with Western digits in Arabic mode. Dates and the `fileSize`, `dueText`, `timeAgo` and `ordinal` helpers in `src/lib/format.ts` follow the language.
- Not translated on purpose: text written by the school or users (names, notes, news), server-side validation messages from the API, and the layout/nav labels, which already use the `nav` namespace.
