# Decisions

| Date       | Decision                                                                                                                | Reason                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 2026-12-03 | Routes live in root `app/`, not `src/app/` (the Expo template's AGENTS.md suggests `src/app/`).                         | CLAUDE.md folder structure specifies root `app/`.                            |
| 2026-12-03 | Added `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `react-native-url-polyfill`.                | Supabase client with persistent auth sessions on React Native.               |
| 2026-12-03 | Added `expo-dev-client`.                                                                                                | Needed for EAS development builds to test notifications (not Expo Go).       |
| 2026-12-03 | Added `expo-notifications`, `expo-linking`, `expo-constants`, `react-native-screens`, `react-native-safe-area-context`. | Stack item / Expo Router peer dependencies.                                  |
| 2026-12-03 | Added `prettier`, `eslint-config-prettier`, `eslint-plugin-prettier`, `react-dom` (pinned to 19.3.0).                   | Formatting; react-dom pinned to match react to resolve an npm peer conflict. |
| 2026-12-03 | npm as package manager; Android package `com.jash.familyledger`.                                                        | Defaults chosen at Phase 0 approval.                                         |
| 2026-12-03 | Store data is private to the store owner by default; a family setting can enable read-only sharing.                     | Jash's answer to the open question.                                          |
| 2026-12-03 | No features beyond Store, Household and Bills until those three succeed.                                                | Jash's scope decision.                                                       |
| 2026-12-03 | All exported code and each module gets JSDoc.                                                                           | Jash's request for easier onboarding and documentation.                      |
