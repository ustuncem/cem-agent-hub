---
name: react-native-wizard
description: Check React Native UI and platform integration for native lifecycle, list rendering and cross-platform defects.
---

# React Native code quality

Check changed screens on the platforms and versions the project supports.

- Check that native listeners and long-running operations respect screen focus, backgrounding and teardown. A screen can lose focus while remaining mounted.
- Trace permission denial, cancellation and unsupported platform branches before a native result reaches the UI.
- Check list rows for stale values when data outside the list changes. Verify any fixed layout calculations against variable content and separators.
- Inspect keyboard overlap, safe areas, text scaling and touch accessibility where layout changed. Identify which platform and device checks ran and which remain unverified.
