# Split Tab

[Split Tab on CoolCode](https://coolcode.ca/splittab/) · [Worked examples](https://coolcode.ca/splittab/examples/)

Enter who paid for shared expenses and who took part. See each person’s share and the transfers that settle the bill.

<!-- coolcode:guide -->
Add the people sharing costs, then record each expense, its payer and the people sharing it. Shares use whole cents. Leftover cents go to participants in group order. The settlement combines balances across all expenses.
<!-- /coolcode:guide -->

## Privacy and storage

Personal entries are processed in memory. “Save on this device” explicitly stores a copy in this browser. New edits need to be saved again. “Delete saved copy” removes that copy. The current tab remains editable until you close or reload it. Names, bills and balances never appear in share links or network requests. The optional example link identifies only a published, fictional example. The shared CoolCode counter receives a tool visit.

## Expand or customize

Add any number of entries through the form. For a public worked example, add a record to `web/examples.json` with a unique slug, title, description, explanation, example rows and editable state following the existing examples. Only publish fictional examples there. The build creates crawlable pages and a scoped sitemap from that file. Form arithmetic is in `web/model.mjs`; verify changes with the tests below. No external data feed or scheduled refresh is used.

## Develop and publish

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v` and `python3 scripts/build.py`. Serve `dist/` with `python3 -m http.server --directory dist`. For browser tests install `tests/browser-requirements.txt` and Playwright Chromium, then run `python3 tests/browser_smoke.py`. Push to main to run the checks and deploy with the Pages workflow.
