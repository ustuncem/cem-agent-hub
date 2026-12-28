---
name: go-wizard
description: Check Go code and tests for common errors in context handling, goroutine lifetime, resource ownership and error propagation.
---

# Go code quality

Check the changed package against its module's Go version and build constraints.

- Trace each goroutine to an exit path. Check blocked sends, early returns, cancellation and who owns closing each channel. Look for shared state accessed without synchronization.
- Follow request contexts through calls. Check that derived contexts are cancelled when owned by the caller and that earlier deadlines survive.
- Check resource cleanup after successful acquisition, including error paths and loops where deferred cleanup could retain resources too long.
- Inspect dropped errors, typed nils returned as errors and wrapping that breaks caller checks. Where relevant, check affected packages with the project's vet and race checks and record any excluded targets.
