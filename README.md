# Split Tab

[Split Tab on CoolCode](https://coolcode.ca/splittab/) · [Worked examples](https://coolcode.ca/splittab/examples/)

Enter who paid for shared expenses and who took part. See each person’s share and the transfers that settle the bill.

<!-- coolcode:guide -->
Add the people sharing costs, then record each expense, its payer and the people sharing it. Shares use whole cents. Leftover cents go to participants in group order. The settlement combines balances across all expenses. Need tax first? Open the Canadian Sales Tax Calculator beside your tab and copy the total into **Total paid**. You can also start in the calculator and bring over just the after-tax amount.
<!-- /coolcode:guide -->

## Split a bill

Choose **Add several** to enter names in one go, separated by commas or line breaks. Use **One at a time** for a name that includes a comma. The group stays unchanged if a name is too long or appears twice. The order matters when the final cent cannot be divided evenly.

For example, enter Alex, Bea and Cam. Enter $50 for a pizza order with all three sharing. The preview shows $16.67, $16.67 and $16.66 in that order. Untick Alex if Alex paid only for the other two people. Their shares change to $25 each.

Choose **Add expense** to record the bill, then **See tab** to jump to the combined settlement. The preview is for one expense. Editing it changes the settlement only when you choose **Update expense**.

[Try splitting a $112 BC total](https://coolcode.ca/splittab/#bc-example) from [a $100 taxable purchase](https://coolcode.ca/salestax/bc-gst-pst/). Enter three names and you’ll see $37.34, $37.33 and $37.33 before adding the expense.

## Privacy and storage

When you choose to split a total in the calculator, Split Tab reads it once from this tab’s session storage and removes it. The transfer expires in one minute. It fills an editable amount and leaves recorded expenses untouched. Starting from Split Tab opens the calculator separately to keep your unsaved group intact.

Personal entries are processed in memory. “Save on this device” explicitly stores a copy in this browser. New edits need to be saved again. “Delete saved copy” removes that copy. The current tab remains editable until you close or reload it. Names, bills and balances never appear in share links or network requests. The optional example link identifies only a published, fictional example. The shared CoolCode counter receives a tool visit.

## Expand or customize

Add any number of entries through the form. For a public worked example, add a record to `web/examples.json` with a unique slug, title, description, explanation, example rows and editable state following the existing examples. Only publish fictional examples there. The build creates crawlable pages and a scoped sitemap from that file. Form arithmetic is in `web/model.mjs`; verify changes with the tests below. No external data feed or scheduled refresh is used.

## Develop and publish

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v` and `python3 scripts/build.py`. Serve `dist/` with `python3 -m http.server --directory dist`. For browser tests install `tests/browser-requirements.txt` and Playwright Chromium, then run `python3 tests/browser_smoke.py`. Push to main to run the checks and deploy with the Pages workflow.
