# ClaimCheck

[Try the interactive demo](https://mannp233.github.io/claimcheck/) · English policy checker · No API, telemetry or dependencies

A support agent promises a refund will **arrive** within five days. The policy says it will be **processed** within five days. The number matches, but the promise is new. Try **Subtle change** in the demo.

## Run locally

From the repository root with Node.js 20 or later, run `npm start` for six original examples. No install step.

```sh
node cli.js "The return window is 14 days." "The return window is 45 days."
npm test
```

The CLI prints JSON for custom inputs. Import `checkAnswer(reference, answer)` from `checker.js` for the same result in Node or a browser. Each claim includes a verdict, reason and original passage text with a one-based passage number. Empty input raises an error.

## How a verdict is made

1. Split plain text at sentence boundaries and line breaks. Split some coordinated answer clauses with explicit subjects. Use one complete statement per line for best results.
2. Normalize casing, contractions and a small list of equivalent phrases. Preserve word order, numbers and qualifiers.
3. Compare each claim with every passage. **Supported** requires equality after normalization. **Contradicted** requires a direct polarity reversal or a changed value in a recognized fixed field. If both rules fire across passages, show both and abstain.
4. Otherwise return **unsupported**, meaning the checker could not establish the claim. Rank related passages by Jaccard similarity (shared distinct terms divided by all distinct terms). The closest passage helps a reviewer inspect the decision and cannot trigger approval.

The CLI and demo share one pure function. Exhaustive comparison is practical for short policies and avoids missing a conflict outside the top search result.

## What to inspect

The examples in `examples.js` include expected verdicts. Tests also probe changed units, missing conditions, fees attached to different subjects, decimal amounts, conflicting evidence and empty inputs. These are regression checks, not a measurement of real-world accuracy.

## Limits and next experiment

This is a conservative baseline for short, self-contained English statements. “Postage is free” may go unverified against “Shipping costs nothing”. A heading like “Premium members” can scope the next sentence without the checker noticing, causing a false approval. A changed deadline outside the recognized patterns may be marked unsupported. The checker cannot combine evidence across sentences or decide which facts are mandatory.

I would label a held-out set of policy/claim pairs with minimal edits to scope, timing and negation. Compare this baseline against a local entailment model on the same pairs. Track false approvals and supported-claim recall together so that rejecting everything cannot look like progress. For call review, I would separately check an explicit list of required disclosures against the transcript.
