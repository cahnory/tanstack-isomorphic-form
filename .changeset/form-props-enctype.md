---
"@tanstack-isomorphic-form/react": patch
---

Name the encoding type `encType` in `formProps`, the name React expects for the `<form>` attribute. Spreading `formProps` no longer triggers React's invalid DOM property warning for `enctype`.
