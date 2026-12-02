# Self-service prototype

A clickable proof of concept for "self-service" catalog management inside the
NCCF STAC Browser: a data manager maintains lists of providers, platforms and
instruments, and creates products (STAC Collections) by choosing from those lists.

**Everything is mocked.** Nothing is sent to a STAC API. Data is kept in the
browser's localStorage and can be restored with "Reset demo data".

## Run it

```bash
npm install
SB_CONFIG=nccf.config.js npm start
```

On Windows, put `SB_CONFIG=nccf.config.js` in a `.env` file in the repository
root instead of setting it on the command line, then run `npm start`.

Open the address Vite prints and add `self-service`, for example
`http://localhost:8080/stac/browser/self-service`, or use the "Self-Service"
button in the NOAA masthead. No catalog URL is needed for these pages.

## What is in it

- **Products**: list, create, edit, delete. The form writes the STAC Collection
  and shows it live; "Publish" checks the required fields first.
- **Providers**: name, description, website, point of contact, email, usual roles.
- **Platforms and instruments**: added from a bundled snapshot of the NASA GCMD
  keyword lists, or as custom entries. Instruments can be linked to platforms so
  the product form suggests the right ones.
- An entry that is used by a product cannot be removed.

## Files

| File | Purpose |
| --- | --- |
| `routes.js` | The `/self-service/...` routes |
| `store.js` | Mock data store, seed data, and the product-to-STAC mapping |
| `SelfService.vue` | Page shell and tabs |
| `Products.vue`, `ProductEdit.vue` | Product list and form |
| `Registry.vue`, `EntryModal.vue`, `GcmdModal.vue` | Managed lists |
| `data/gcmd-*.json` | GCMD platforms and instruments, keyword version 25.3 |

## Upstream touch points

This is a prototype and is not meant to be merged into `nccf-stac-browser` as is.
Beyond this folder it changes:

- `src/router/index.js`: registers the routes and reserves the `self-service`
  path segment (upstream has no hook for extra pages).
- `nccf/components/NoaaMasthead.vue`: the "Self-Service" button.

## Not done

- Saving to the STAC API (the Transaction extension) and login.
- A shared store for the managed lists; today each browser has its own copy.
- Updating published products when a provider, platform or instrument is renamed.
  Products keep the list ids in `nccf:registry` to make that possible later.
