---
"@tanstack-isomorphic-form/core": patch
"@tanstack-isomorphic-form/react": patch
---

Redirect with `303 See Other` by default when a form action returns a redirect. The router default, `307`, made a browser without JavaScript submit the form again to the destination. Following Post/Redirect/GET, the destination is now loaded with a GET and reloading it does not resubmit. An explicit `statusCode` is kept.
