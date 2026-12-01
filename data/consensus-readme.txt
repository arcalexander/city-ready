This is the README of the Consensus Kit's data folder (consensus/data/README.md), copied by scripts/import-consensus.mjs. One row, about a file that is not part of this site, is left out.

# The Consensus Kit: data files

What official household emergency-preparedness guides recommend, one row per recommendation, with
enough structure to compare guides. Everything traces back to a guide, a PDF page and a short quote
in the guide's own wording. This folder is the product: any page or analysis can be built from it alone.

All files are UTF-8. CSVs have a header row and standard quoting. Empty cell = not stated.

## The files

| File | What it is |
|---|---|
| `guides.csv` | One row per guide read (and per guide skipped, with the reason). |
| `items.csv` | One row per recommendation: one thing, in one guide, at one place in it. |
| `taxonomy.csv` | The synonym map: every distinct wording, and the canonical item it was merged into. |
| `consensus.json` | Agreement scores and quantity statistics per canonical item, in three views. |
| `contradictions.json` | Topics where guides disagree outright, each side quoted. |
| `changes.json` | What changed between editions, for issuers with more than one. |
| `NEW_GUIDES.md` | National guides downloaded in this run (in `build/raw/guides/`), to be filed into sources. |

## Key ideas

- **Guide**: one publication (a PDF, or a saved official web page).
- **Voice**: one issuer. Agreement is counted in voices, not guides, so an issuer that publishes two
  general guides (FEMA, Tokyo) still has one vote. A voice's position is the union of its current
  general-kit guides. `voice_id` links them.
- **Counted**: only current-edition, general-kit guides are scored (`guides.csv: counted = yes`).
  Topical guides (`guides.csv` topic values: toilets, water treatment, communication plan, severe
  weather, winter, apartments, pandemic, heat, neighbourhood, food and water, financial) and older editions are fully extracted, appear in `items.csv`, and feed
  quantity statistics (topical, current ones only), but do not count towards agreement scores.
- **Canonical item**: the comparable thing (e.g. `flashlight`), inside a **category** (e.g. `light`).
  Supplies have `kind = supply`; preparedness actions (make a plan, meeting place, shut off
  utilities...) have `kind = action` and ids starting `act_`.
- **Stance**: `recommend` (have it / do it), `optional` ("consider", "useful extras"), `conditional`
  (only for some households: infants, pets, medical needs, winter...), `advise_against` (the guide warns
  against keeping or using it), `safety` (a warning about how to use it safely, such as "generators and
  camp stoves outdoors only" or "no open flame if gas may be leaking": neither for nor against keeping it).
  Agreement counts recommend + optional + conditional; `n_strict` counts recommend only; `n_against`
  counts advise_against; `safety` rows count for nothing and appear only on item pages. One issuer can
  be counted both for and against the same item when its guides say both.
- **Page**: the PDF page index (1-based), as a PDF viewer's "go to page" uses it, not the printed
  page number. A saved web page is page 1; a web guide saved as several pages (Austria) numbers them
  1..n in the order of `guides.csv: page_files`.
- **Quote**: under 20 words, copied from the page's text layer. Checked by script against the page
  (whitespace, case, quote marks, dashes and line-break hyphens normalised). `visual = yes` rows were
  read from the page image and could not be checked that way. For translated guides `quote_original`
  holds the exact original wording and `quote` an English translation.

## guides.csv

| Column | Meaning |
|---|---|
| `guide_id` | Stable id, in the `HV_Agency_Year_Title` naming scheme. |
| `title`, `issuer`, `issuer_short` | As printed; short tag for tables. |
| `issuer_level` | `national`, `state` (state, province, prefecture; Tokyo Metropolitan Government counts here), `city` (city, county, regional or municipal), `non_government` (Red Cross, IFRC, AAP, NFPA, nonprofits). `issuer_level_label` is the readable form. |
| `country`, `region` | Country; state/province/city if not national. |
| `scope`, `topic` | `general` or `topical`; the topic if topical. |
| `year`, `edition_note` | Publication year; edition details. |
| `language`, `translated` | Language of the guide; `yes` if quotes were translated. |
| `planning_duration_text`, `planning_days` | What the guide says to plan for, in its words, and as days. |
| `status` | `current`, `older_edition` (kept for "what changed"), or `skipped`. |
| `counted` | `yes` if scored in the consensus. |
| `voice_id` | The issuer this guide votes as. |
| `superseded_by` | For older editions: the guide_id of the newer edition. |
| `status_reason` | Why it is not scored or was skipped. |
| `origin` | `sources` (already in the user's folder) or `new_download` (this run). |
| `filename`, `local_path`, `pages` | The file read and how many pages it has. |
| `page_files` | Only for a web guide saved as several pages: the saved files, `|`-separated, file k = page k. Empty otherwise. |
| `source_url` | The issuer's web address for the guide: the one printed in it, or its landing page. Where the guide prints none, the address it was downloaded from. The exact download URLs of this run's new guides are in `NEW_GUIDES.md`. |
| `recommendations` | Number of rows in items.csv. |
| `notes` | Anything a reader should know about the guide. |

## items.csv

| Column | Meaning |
|---|---|
| `rec_id` | `<guide_id>#NNN`, unique and stable for this build. |
| `guide_id`, `voice_id`, `issuer_level`, `guide_status`, `counted` | Copied from the guide, for filtering without a join. |
| `canonical_id`, `canonical_label`, `category`, `kind` | The canonical item it maps to. |
| `item_as_written` | The item in the guide's own words (lightly trimmed). |
| `stance` | See above. |
| `quantity`, `quantity_max`, `unit`, `per`, `per_time` | As written: e.g. `1`, ``, `gallons`, `person`, `day`. `per` is person, adult, child, household or pet, or `gallon` for a treatment dose per gallon of water; `per_time` is `day` (a rate), `duration` (a total for the period) or `total` (a total with no period, e.g. a car kit). Nothing is converted here. |
| `headline` | `yes` on the guide's main water (and food) figure. |
| `duration_text`, `duration_days` | The period this item is planned for, if stated. |
| `kit` | `home`, `go_bag`, `car`, `work`, `winter`, `pandemic`, `baby`, `pet`, `first_aid`, `other`. |
| `conditions` | Who or when it applies to (infants, pets, apartments, winter...). |
| `page`, `quote`, `quote_original`, `quote_lang`, `visual` | The evidence. |
| `norm_value`, `norm_unit`, `norm_note` | The normalised figure. `norm_unit` is one of: `L/person/day` (water; US gallon 3.78541 L, quart 0.946 L; a period total is divided by its stated days, or for a home-kit row with no stated days by the guide's `planning_days`), `L/pet/day` (pet water), `kcal/person/day` and `use/person/day` (other per-person rates), `days of supply` (a supply given as a period: hours ÷ 24, weeks × 7, months × 30). `norm_note` shows the arithmetic or why it could not be normalised (e.g. given per household). |
| `note` | Extractor's note. |
| `proposed_as` | If the extractor proposed a new canonical id that was later merged, the id it proposed. |

## taxonomy.csv

One row per (canonical item, distinct wording). Columns: `canonical_id`, `canonical_label`,
`category`, `category_label`, `kind`, `wording` (`item_as_written` lower-cased, whitespace collapsed, then
leading and trailing spaces and the characters `. ; : , - • *` stripped; join items.csv to it the same way),
`guides_using_wording` (`|`-separated guide_ids), `n_guides`. Canonical items no guide uses appear once
with an empty wording, so the file is also the full vocabulary.

## consensus.json

```
{
  "generated": "build date",
  "method": { "views": { "national": {label, levels, voices}, "government": ..., "all": ... },
              "default_view": "national", "unit_of_agreement", "positive_stances", "quantity_rule" },
  "categories": [ {id, label} ],
  "voices": [ {voice_id, label, issuer_level, country, guides: [guide_id]} ],   // counted voices only
  "voice_labels": { "<voice_id>": "readable name" },                          // every voice, counted or not
  "planning_days": { "<view>": {values, n, median_days, min, max} },          // per voice, its longest
  "items": [                                                                   // sorted by national share
    { "id", "label", "category", "category_label", "kind",
      "scope",                                       // the canonical item's definition (not guides.csv scope)
      "scores": { "<view>": { "n", "of", "share", "n_strict", "n_against", "voices": [voice_id], "against_voices": [...] } },
      "rows_total", "guides_total",                                            // every row, scored or not
      "quantities": { "<view>": { "<norm_unit>": { "n", "median", "min", "max", "q1", "q3",
                        "figures": [ {voice_id, value, unit, rec_id} ] } } } }
  ]
}
```

Views: `national` = national governments only (the default); `government` = national + state + city;
`all` = every issuer. `share = n / of`. Quantities take one figure per voice per `norm_unit`: of that
voice's rows for the item in current guides (topical ones included) with that unit, the `headline` row
if one is marked, else the first in items.csv order. `n`, `median`, `min`, `max` are over those figures;
`q1`/`q3` are quartiles (Python `statistics.quantiles`, n=4), given only when n ≥ 4. `rec_id` points to
the row in items.csv so every figure can be checked against its quote.

## contradictions.json

```
{ "contradictions": [ { "id", "title", "summary", "canonical_ids": [...],
    "sides": [ { "position": "what this side says", "rec_ids": [rec_id, ...] } ], "note",
    "verifier": "the independent check's reasoning" } ] }
```

Every quote in a side is a row in items.csv (look it up by rec_id for the page and quote).

## changes.json

```
{ "changes": [ { "issuer", "older_guide", "older_title", "older_year", "newer_guide", "newer_guides": [guide_id],
    "newer_title", "newer_year", "summary",
    "added": [ {id, label, quote, page, guide_id} ], "dropped": [ {id, label, quote, page, guide_id} ],
    "amounts": [ {label, older, newer} ] } ] }
```

## How the data was made

Text layers were extracted page by page (PyMuPDF). One reader per guide recorded every recommended
supply and action against the canonical list, then a second, independent reader re-read the guide,
added what was missed and fixed errors. A script checked every quote against its cited page.
Assembly (`build/assemble.py`) merges proposals for new canonical items, builds the voices, and
computes scores and quantity statistics. Verification is in `VERIFY.md` at the project root.

## Building your own view

- Ranked kit: `consensus.json` items, sort by `scores.national.share`.
- An item page: filter `items.csv` by `canonical_id`; group by `guide_id`; join `guides.csv`.
- A calculator: take `quantities.<view>["L/person/day"].median` × people × days; per-person rates
  work the same way; `days of supply` items compare against the chosen duration.
- Link to evidence: for a PDF, `local_path` + `#page=` + `page` opens it at the page; for a web guide,
  open `local_path`, or file number `page` of `page_files` when that is set. Saved web pages load the
  issuer's scripts and images, so offline they show text without styling.
