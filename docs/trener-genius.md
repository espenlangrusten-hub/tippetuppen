# Trener Genius

The user authorized publication on 24 September 2026 after local verification.

Four daily coach questions with four options each: one easy, two medium, one hard.
Normal answers award 25/0. Once per round, «Gå offensivt» awards 50/−25.
50/50 removes two wrong choices once per round and awards 10/0. It cannot be
combined with offensive play on that question. Only the final sum is clamped to
0–100, matching the other daily league games' maximum.

The API owns questions, answer validation, attempts and points. Each account has
one attempt per puzzle; row locking and a unique league result prevent replay
scoring. Refresh resumes the attempt. Guests use an unguessable attempt ID and
do not receive league points. Sign in before starting. No answer keys, future
questions or source facts are sent before answering. Day rollover locks old rounds.

## Question bank

`data/source/trenerquiz.json` is the coach bank (until 9 October it was left untouched).
`data/source/trener-genius.json` adds reviewed distractors, difficulty, facts and
sources. The first 24 entries (six rounds, 24 September) were written by hand. On
25 September 117 more were added, giving 33 daily rounds (to about 27 October).

**Source check.** A bank question at `single_source` only means its article
contains the `verify` keywords - «Arne Erlandsen» and «2006», say - not that the
article says what the question claims. So on 25 September the article sentences
behind every new entry were printed (a one-off Action; the sandbox cannot reach
Wikipedia) and read against the question, the answer and the fact shown after it:
- 16 were dropped because the article does not back the claim (nicknames, quotes,
  exact dates, a caretaker spell, the Fredrikstad cup coach in 2006).
- 30 prompts were narrowed to what the article says. Three were wrong as written:
  Club Brugge won in 2003 and 2005, not 2004; Hareide left Brøndby *before* the 2002
  title; Tom Lund coached Lillestrøm 1985–1988, not –1987.
- Facts the article does not support were replaced with ones it does (one was wrong:
  Strømsgodset finished 10th in 2007, not 11th).
- 21 unused candidates whose article states answer and year in the same sentence
  replaced them, skipping any that another question or fact would give away.

**Wrong answers** were drafted with these rules, then read through one by one:
- A wrong coach is never one who, according to `trenere.json`, coached the club named
  in the question in the year it names; it is from the same era, and from the same
  country when the question says «svensk», «dansk» and so on.
- A wrong club is never one the coach has coached, and is an established top-flight
  side (no Sarpsborg 08 in a 1994 question) - from the same region or city when the
  question says «Oslo-klubb», «nordnorsk», «Göteborg-klubb» and so on, and from the
  right country for Danish, Swedish, Belgian, Dutch, Greek and German clubs.
- Wrong years are the neighbouring years; wrong countries were checked against the
  match archive (no other 2–0 home win in 1993, no other 2–1 win at the 1998 World Cup).
- New entries are ordered by a hash, so questions about the same club and season land
  on different days.

`trenere.json` itself is still at `recall`, so the wrong-coach rule is only as good as
the coaching spells it lists. The next extension needs more easy (level 1) questions:
every sourced easy question in the bank is now used, and each round takes one.

**Extension, 9 October.** 141 more reviewed entries (31 easy, 62 medium, 48 hard)
give 64 rounds, to about 27 November. Rounds 1–33 are unchanged; new entries are
appended in hash order. 118 are new bank entries (`tq-<coach>-<n>` continues each
coach's numbering), and 23 reuse existing `recall` entries. Four coaches were added to
`trenere.json`: Ole Gunnar Solskjær, Kjetil Knutsen, Nils Johan Semb and Lars Lagerbäck.
- Every answer, wrong answer and fact was checked against a sentence in one
  Norwegian or English Wikipedia article (fetched 9 October). The sentence is quoted
  in the bank entry's source `note`. The check was done by Grok Bot, not by a person,
  so the status is `single_source` and not anything stronger.
- Three bank claims were wrong and are not used: Østsiden is a Fredrikstad club, not
  an Oslo club. Bengtsson's Madeira club in the article is Nacional, not Marítimo.
  Eggen coached 7 of Rosenborg's eight Champions League seasons, not all eight.
- Three reused entries got narrower prompts: Sollied in 1997, Deila before
  Strømsgodset, and Bengtsson's birthplace.
- Questions about one match say who lost («tapte 0–10 for Norge»), because «Hvilket
  land slo Norge» can be read both ways in Norwegian.
- Entries from 2025–26 (Berg in Omonia, Høgmo in Molde and Ludogorets, Solskjær in
  Beşiktaş) describe recent events. Check them again before those days if anything changes.

- A second, independent check (Boss, 9 October) found no wrong answer keys, but 14
  wording problems that were fixed before merge: Rösler left City on a free transfer
  (not «solgte»), the Ullevaal football museum closed in 2013, «Kontrollert sinnssyk»
  is spelled with double s, Glimt's title was 2024 (Viking won 2025), Lagerbäck also
  coached Norway, Høgmo and Nordlie left by mutual agreement, four club questions said
  «slo», which reads both ways, the PSG prompt now says who won 2–0, Løv-Ham is no longer a
  wrong answer for Knutsen (Fyllingsdalen came partly from Løv-Ham), and Bengtsson's
  unsourced «one loss» fact became «three of 22» from the 1983 table. Aliases such as
  «Besiktas» and «Eik-Tønsberg» are not needed: answers are compared after
  `normalizeName`, and the validator rejects an alias that equals the answer.

The next extension again needs easy questions: all 31 new easy entries are used. 2 medium
and 24 hard reviewed entries are left over.

**Extension, 22 November.** 114 more reviewed entries (32 easy, 64 medium, 18 hard)
give 96 rounds, to about 28 December. Rounds 1–64 are unchanged (byte-identical
`buildGeniusPuzzles()` output before and after); new entries are appended in hash order.
The 2 medium and 24 hard entries left over on 9 October are used first, in rounds 65–96.
- All 114 are new bank entries; no `recall` entries were reused. 19 coaches were added to
  `trenere.json` to get enough easy questions: Sven-Göran Eriksson, Michael Laudrup,
  Morten Olsen, Kasper Hjulmand, Henrik Larsson, Jon Dahl Tomasson, Graham Potter,
  Bob Bradley, Jørn Andersen, Eirik Horneland, Richard Møller Nielsen, Sepp Piontek,
  Tommy Svensson, Janne Andersson, Markku Kanerva, Heimir Hallgrímsson, Even Pellerud,
  Hege Riise and Bob Houghton. Their spells are `recall`, like the rest of the file.
- Every answer, wrong-answer premise and fact was checked against a sentence in one
  Norwegian or English Wikipedia article fetched 22 November. The sentence is quoted in
  the bank entry's source `note`; the build script fails if a quote is not in the article.
  Status is `single_source`, checked by Grok Bot and not by a person.
- The rules from 25 September and 9 October still apply: match questions say who lost
  («tapte 1–2 for»), no prompt contains its own answer or an alias, and no prompt or fact
  gives away the answer to another new question.
- Entries from 2025–26 describe recent events and should be checked again if anything
  changes: Norway at the 2026 World Cup (Brazil, England, Italy), Graham Potter and Sweden
  (West Ham, the 2026 play-off final against Poland), Hjulmand at Leverkusen, Tomasson
  sacked by Sweden, Deila at Atlanta, Hareide's last job with Iceland.

The next extension again needs easy questions: all 32 new easy entries are used. 2 medium
and 10 hard reviewed entries are left over.

**Extension, 30 December.** 108 more reviewed entries (30 easy, 58 medium, 20 hard)
give 126 rounds, to about 28 January. Rounds 1–96 are unchanged (byte-identical
`buildGeniusPuzzles()` output before and after); new entries are appended in hash order.
The 2 medium and 10 hard entries left over on 22 November are used first, in rounds 97–126.
- All 108 are new bank entries; no `recall` entries were reused. 16 coaches were added to
  `trenere.json` to get enough easy questions: Erling Moe, Geir Bakke, Lars Bohinen,
  Vegard Hansen, Christian Michelsen, Thomas Frank, Pia Sundhage, Martin Sjögren,
  Sami Hyypiä, Rikard Norling, Stuart Baxter, Roland Nilsson, Jörgen Lennartsson,
  Henrik Rydström, Jess Thorup and Bo Henriksen. Their spells are `recall`, like the rest
  of the file.
- Every answer, wrong-answer premise and fact was checked against a sentence in one
  Norwegian or English Wikipedia article fetched 29 December. The sentence is quoted in
  the bank entry's source `note`. Status is `single_source`, checked by Grok Bot and not
  by a person. A second, independent check (Boss, 29 December) found wording problems
  that were fixed before merge.
- The rules from 25 September, 9 October and 22 November still apply: match questions say
  who lost («tapte 1–2 for»), no prompt contains its own answer or an alias, and no prompt
  or fact gives away the answer to another new question.
- Entries from 2024–26 describe recent events and should be checked again if anything
  changes: Erling Moe leaving Molde, Thomas Frank at Tottenham, Bo Henriksen at Mainz,
  Henrik Rydström at Malmö, and the fact texts for Christian Michelsen and Sami Hyypiä.

The next extension again needs easy questions: all 30 new easy entries are used. 0 medium
and 0 hard reviewed entries are left over.

Unreviewed bank entries are deliberately excluded. If no daily round exists, the
screen says the round is not ready; it does not silently repeat questions.

The builder validates source identity/answer, rejects duplicate choices, and
gives everyone identical daily rounds with four different coaches. Sources remain
visible in the answer reveal. The generated coach is a fictional illustration,
created for this implementation, not a portrait of a named coach.

## Local verification

Run `npm run db:migrate`, `npm run db:seed`, and `npm run data:schedule -- --days 10`
against the local PGlite database. Build the static export, start `scripts/dev-stack.sh`
with local `ADMIN_KEY` and `ANALYTICS_SALT`, and serve `out/` on port 3200.
`npx playwright test e2e/trener-genius.spec.ts --workers=1` exercises real API
ownership, refresh persistence, tactics, replay prevention and league scoring on
mobile and desktop. Unit tests cover negative scores, final caps and hidden answers.

## Deployment

Apply migration `0011_trener_genius.sql`, deploy the API with its shared modules,
schedule reviewed rounds, then deploy the static frontend. Keep this order so the
new card never points at a missing API/table. Existing games and scores are preserved.
The new game joins monthly totals when deployed; choose an appropriate launch date
before enabling it. The deploy workflow prepares the database and daily schedule
before the API, and waits for the API before publishing the frontend. Database
preparation shares a concurrency group with the data workflow.
