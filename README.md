# PILOT extension files

Static files for extensions that run inside PILOT. One folder per extension.
PILOT loads each extension from its folder address, so everything here is public.
No passwords, keys or private data in this repository.

## Layout

```text
khulu_hello/          hello world test extension
  Module.js           the only file PILOT runs
  style.css           loaded through PILOT as /store/khulu_hello/style.css
  index.html          empty landing page (no scripts)
  doc/index.html      the text shown in PILOT's Extensions window (no scripts)
```

## Rules for every extension

- The folder name is the extension name: lowercase, snake_case, no hyphens.
- `Module.js` defines `Store.<name>.Module`, extending `Ext.Component`, with an `initModule` method.
- The name in the Admin panel must match the folder name exactly.
- Register the folder address (ending in `/`), never the `Module.js` address.
- Files are fetched at run time through PILOT's own address: `/store/<name>/...`.

## Registering khulu_hello (Admin panel, Extensions, Add)

| Field | Value |
|---|---|
| Name | `khulu_hello` |
| Name Pretty | Khulu Test |
| Description | Hello world test. Adds one tab and changes nothing. |
| URL | the published address of the `khulu_hello/` folder, ending in `/` |
| Is Published | off while testing |
| Icon class | leave the default |
| Author | Khulu Digital |

Then the gear icon, Access tab: clear "Available to all accounts", tick only the test account, Save access.
A change can take up to 10 minutes to reach PILOT. Then, in PILOT: top-right menu, Extensions,
tick "Show drafts", switch the extension on, reload.

## Updating an extension

1. Change the files in its folder and raise the version marker in `Module.js`.
2. Publish to the same address.
3. Open the `Module.js` address and check the new version marker is there.
4. Reload PILOT.
