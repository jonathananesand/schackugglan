# Research: learning path after "knows the rules" (ages 6 and 9)

Research date: 2026-12-01. Target: Swedish-language, touch-first chess coach app, 5-10 minute sessions, hand-authored lessons.

Conventions used in this document:

- `[S#]` points to the numbered source list at the end.
- **Fact** = read on a fetched page. **My synthesis** = my own judgement, not stated by any source. **Unverified** = could not be confirmed.
- Several key sites returned HTTP 403 or empty pages to my fetch tool (schack.se, chesskid.com, uschess.org, edu.fide.com, juditpolgarchess.com). Nothing from those sites is claimed here. See "Unverified / gaps".

---

## 1. What do established curricula teach right after "knows the rules"?

Four curricula could be read at lesson level. Where each puts each topic:

| Topic | Stappenmethode (NL) | Chess.com Lessons | Lichess Learn / Practice | Chess in Schools & Communities (UK) |
|---|---|---|---|---|
| Rules / piece moves | Step 1 (lessons 1-4 board, pieces, capture, pawn; castling at 9; en passant at 14) [S2][S3] | "Learn To Play", 12 lessons [S5] | Chess Pieces + Fundamentals + Intermediate categories [S9] | Term 1 [S12] |
| Capturing, attack, defence ("is my piece safe?") | Step 1: "Attack and capture" (3), "Defending" (5), "Favorable exchange" (10) [S3] | Not a separate beginner course I could find [S6] | Fundamentals: capture, protection, combat [S9][S10] | Term 2 "what makes a good move" (not broken down) [S12] |
| Check / checkmate | Step 1 lessons 6-8 and 13 (queen mate); the Step 1 page says teaching checkmate is deliberately postponed [S3][S4] | Rules course ends with check, escape check, checkmate; then "Finding Checkmate" and "Winning the Game" [S5][S7][S8] | Fundamentals: check in one, out of check, mate in one [S9][S10] | Term 1 ends with check and checkmate; Term 2 "simple checkmates" [S12] |
| Piece values | Step 1 "Favorable exchange" (10) [S3] | Mentioned in the "Learn" article under basic strategy [S6a] | Last: "Advanced" category, "Piece value" stage [S9][S11] | Not stated [S12] |
| Double attacks / forks | Step 1 lesson 11, Step 2 (queen double attack, double attacks on rook, bishop, knight, king) [S3][S13] | "Winning with Tactics" (tagged Beginner and Intermediate) starts with sacrifices, not forks [S8b] | Fork stage exists in code but is commented out of the learn list; "Fundamental Tactics" in Practice [S9][S14] | Term 3: forks, pins, skewers [S12] |
| Pins / removing defender / discovered attack | Step 2 [S13] | "Winning with Tactics" lessons 3-6 [S8b] | Practice: Fundamental Tactics [S14] | Term 3 (pins, skewers) [S12] |
| Opening principles | Step 3 "general opening principles" (FAQ); Step 2 plus has one "opening" lesson [S4a][S13] | "Opening Principles", 5 lessons, tagged Beginner [S6b] | Not in Learn/Practice lists [S9][S14] | Not stated [S12] |
| Pawn endgames / passed pawns | Step 1 plus "passed pawn"; Step 2 plus "pawn endgames"; Step 3 "first pawn endgames"; Step 5 "Eindspel" [S1][S13][S15] | "Finding Checkmate" lesson 1 is a pawn race [S7] | Practice: Pawn Endgames (key squares, opposition) as a late section [S14] | Not stated [S12] |
| Notation | Step 1 lesson 15 (but Opstapje drops it for ages 6-8) [S3][S16] | Not in the courses I read | Not in the lists I read | Not stated |

### Where they agree

1. **Pieces and rules first, one piece at a time, with a game or goal per piece.** Lichess uses "grab the stars" levels per piece; CSC uses a mini-game per piece (Capture the Flag for the pawn) [S9][S12]. Stappenmethode starts with square names, then piece movement, mostly practised through games [S1][S2].
2. **Check, escaping check and mate-in-one belong to the first block.** Chess.com, Lichess and CSC all end the rules block on check/checkmate [S5][S9][S12]. Stappenmethode also has them in Step 1 (lessons 6-8) [S3].
3. **Basic tactics come after a simple "don't hang pieces / take free pieces" block.** Stappenmethode Step 1 (attack, capture, defend, exchange) before Step 2 (double attacks, pins, discovered attack); CSC Term 2 "good moves" before Term 3 tactics; Lichess protection/combat before later items [S3][S12][S13][S10].
4. **Small exercise units.** Chess.com lessons are about 2-7 minutes with 5 challenges each [S7][S8][S8b][S6b]. Lichess levels are mostly one to a handful of moves [S10]. This supports the 5-10 minute session design.
5. **Play is part of the lesson.** CSC says roughly half of each lesson is children practising [S12]. Stappenmethode says to stay on a step until students use the material in their own games [S4a].

### Where they diverge

1. **When to teach checkmate.** This is the biggest disagreement.
   - Stappenmethode Step 1: mate is "deliberately postponed" and arrives at lesson 7 of 15, after attack/capture, the pawn, defending, and check [S3][S4]. Its young-child workbook Opstapje 2 "starts with checkmate" [S4].
   - Chess.com, Lichess and CSC put check and mate at the end of the rules block, before any tactics [S5][S9][S12].
2. **Piece values.** Lichess teaches them last (Advanced category) [S9]. Stappenmethode puts "favorable exchange" at lesson 10 of 15 in Step 1 [S3]. Chess.com lists them under "basic strategy" in a rules article [S6a].
3. **Openings at beginner level.** Chess.com has a Beginner "Opening Principles" course and "Intro to Book Openings" [S6b][S6]. Stappenmethode defers general opening principles to Step 3 [S4a]. Lichess has none in Learn or Practice [S9][S14].
4. **What counts as "basic tactics".** Chess.com's beginner-tagged tactics course is about sacrifices, trapped pieces, discovered/double check, removing the defender, smothered mate, deflection, decoy, desperado (broader and harder than CSC/Stappenmethode) [S8b]. CSC limits Term 3 to forks, pins, skewers [S12]. Lichess Practice orders Fundamental Tactics as pin, skewer, fork, discovered attack, double check, overloaded pieces, zwischenzug, x-ray [S14].
5. **Mate patterns vs. tactics first.** Lichess Practice lists Checkmates (pieces, patterns I-IV) before Fundamental Tactics [S14]. Stappenmethode integrates mating in Steps 1-2 alongside double attacks [S3][S13]. Chess.com splits "Finding Checkmate" and "Winning the Game" (queen/rook/two-rook mates) from "Winning with Tactics" [S7][S8][S8b].
6. **Pacing.** Stappenmethode advises "at least a year" for Step 1 alone [S4a]; CSC runs the whole beginner curriculum in 30 weeks [S12]. These cannot both be right for the same age, so I treat them as a range (my synthesis).

Note on age: the original Stappenmethode Step 1 was designed in 1987 for children aged 9 and up; Opstapje 1 and 2 were created for ages 6-8 [S16][S3].

---

## 2. Recommended staged path (my synthesis, built from the above)

Principles taken from the sources: pieces/rules known, then "is it safe" and "what can I take" before tactics (Stappenmethode, CSC, Lichess), check/mate early (Chess.com, Lichess, CSC), tactics in the CSC/Stappenmethode order (fork first, then pin/skewer, then discovered attack), openings and pawn endings late (Stappenmethode).

Lesson = one 5-10 minute session with about 5 exercises (Chess.com uses 5 challenges per lesson [S7]). Lesson counts are my estimates, not taken from any source.

| Stage | Title | Lessons | Contents | Example exercise types |
|---|---|---|---|---|
| 0 | Warm-up and placement | 2-3 | Square names, piece moves via games. Diagnostic: which pieces do they move wrongly? | Tap squares a piece attacks; "stars" collection with one piece |
| 1 | Safe and unsafe pieces | 8-10 | Attack, defend, "undefended" pieces, take free pieces, protect a piece, escape a threat | Capture the undefended piece; "Is it defended? yes/no"; move the attacked piece to safety; capture-all with a move limit |
| 2 | Check and mate | 8-10 | Check, three ways to escape check, mate in 1 (queen, rook, then bishop/knight), back-rank mate, stalemate (avoid it) | Give check; mate in 1; "escape check: find all 3 kinds"; queen+king vs king mate (9-year-old first) |
| 3 | Winning material | 8-10 | Piece values (pawn 1, knight/bishop 3, rook 5, queen 9), good vs bad trades, fork (knight first, then queen, pawn), pin, skewer | Which capture wins more; "find the fork"; "which trade is good?" |
| 4 | Defend and look ahead | 6-8 | "What does my opponent threaten?" check before moving, defend against mate, mate in 2 (simple), discovered attack, remove the defender | Spot the threat; find the best defence; mate in 2 with forced replies |
| 5 | Pawns and endings | 6-8 | Passed pawn, promotion, pawn race (count moves), king + pawn vs king (key squares/opposition only for the older child) | Count the race; promote or block; mini king-and-pawn game |
| 6 | Openings as principles, then whole games | 5-6 | Centre, develop knights and bishops, castle, do not move the queen out early; play short guided games | Pick the best developing move; "castle now or later?"; guided game with coach hints |

Estimated total: about 45-55 lessons (about 6-9 hours of app time at 7 minutes each). Stappenmethode's own estimate for Step 1 alone is "at least a year" at classroom pace [S4a], so this is a compressed path; the app supplies repetition through review rounds rather than breadth.

Order note: Stage 1 (safety) before Stage 2 (mate) follows Stappenmethode and CSC. Since both children already play casually, Stage 2 can be offered in parallel for motivation, since three of four curricula teach mate before tactics [S5][S9][S12]. This is a judgement call rather than a sourced finding.

### Differences between the 6-year-old and the 9-year-old

Sourced anchors: Opstapje (ages 6-8) uses larger diagrams, very little text, no memory aids, no notation, simpler and partly different exercises, topics split into smaller parts, and covers only up to lesson 6 of the Step 1 handbook; the standard Step 1 targets age 9+ [S16][S3].

Applied to the app (my synthesis):

| Aspect | Age 6 | Age 9 |
|---|---|---|
| Scope | Stages 0-2 only at first (about Stappenmethode lessons 1-8). Defer piece values, forks, pawn endings. | Full path; can skip Stage 0 after a short diagnostic |
| Reading | Audio or icon prompts; one short sentence, no explanation text | Short Swedish explanatory text is fine |
| Exercise length | 3-4 exercises per session, 1 move each | 5-6 exercises, 1-2 moves, introduce mate in 2 |
| Position size | 3-6 pieces, no clutter | up to 8-12 pieces |
| Abstraction | Concrete ("take the free piece"); counting values as points only after piece recognition is solid | Piece values, "good trade", simple "what does the opponent threaten" |
| Notation | None | Optional, late (Stappenmethode lesson 15) [S3] |
| Repetition | Same exercise type across sessions, small variation | Mixed review |
| Fail handling | Show the answer and replay, no scores | Hint ladder: highlight, then answer |

Frame sessions as learning, not competition, per the brief; I found no source arguing otherwise, but the "no scores for the 6-year-old" point is my judgement.

---

## 3. Exercise formats and implementation cost

Cost assessment is my engineering judgement, not from a source. "FEN + accepted moves" means: store a start FEN and a set of accepted moves (UCI/SAN); the app verifies the single tapped move.

| Format | Used by | Cheap from FEN + accepted moves? | Notes |
|---|---|---|---|
| Mate in 1 | Lichess "Mate in One" (7 levels, one move each, any non-mating move fails) [S10]; Chess.com Finding Checkmate [S7] | Yes | Compute all mating moves with a move generator (dataset lists only one; several may be valid) [S17] |
| Give check in 1 | Lichess check1 (7 levels) [S10] | Yes | Accept every checking move |
| Capture the undefended piece / "take the free piece" | Lichess protection/capture stages [S10] | Yes | Accepted = captures of undefended pieces; wrong capture can show "it was defended" |
| Move the attacked piece / protect it | Lichess protection (escape / no-escape levels) [S10] | Yes | Accepted list from engine or by hand; hand-author for clean positions |
| Capture all black pieces without losing yours, with move limit | Lichess capture and combat (5 levels each) [S10] | Partly | Needs a static opponent and a move counter plus a safe-square check; multi-move |
| Collect the stars with one piece, fewest moves | Lichess rook and other piece stages [S10] | Partly | Needs path search for the optimum; nice for Stage 0 |
| Which capture wins more material (piece values) | Lichess "value" stage (5 levels) [S11] | Yes | Accepted = highest-value legal capture |
| Find the fork | Lichess Practice tactics, CSC Term 3 [S12][S14] | Yes (1st move) | The first move is accepted; follow-up optional |
| Pin / skewer / discovered attack | same | Yes (1st move) | Hand-pick positions with simple geometry |
| What does this piece attack? (tap squares) | Not found as a named exercise in sources read; fits Stappenmethode "attack and defence" topic [S3] | Yes | Verify by set equality against attacked squares from the move generator |
| Count attackers/defenders; "is it safe?" yes/no | Stappenmethode Step 1 lessons 3, 5 [S3] | Yes | Multiple choice, answer from move generator |
| Pawn race / count moves to promote | Chess.com "Pawn Race" [S7] | Yes | Numeric answer; or tap who wins |
| King and pawn mini-game | Lichess Practice pawn endgames [S14] | No (needs opponent) | Needs a small search or tablebase for the replies |
| Pawn-only mini-game (race to the last rank) | CSC Capture the Flag (pawn game) [S12] | No (needs opponent AI) | Greedy/random AI is enough for a non-competitive tone |

Implementation hint (my synthesis): most Stage 1-4 exercises reduce to "single tapped move checked against a set", which keeps content authoring to FEN plus a set computed by script and reviewed by hand.

---

## 4. Open puzzle dataset: Lichess puzzle database

### License and format

- **Fact [S17]:** Lichess database exports, including the puzzle file, are released under CC0; the page says commercial use and redistribution are allowed. The file is `lichess_db_puzzle.csv.zst`, 6,193,530 puzzles, last updated 2026-11-11 per the page.
- **Fact [S17]:** Columns: `PuzzleId, FEN, Moves, Rating, RatingDeviation, Popularity, NbPlays, Themes, GameUrl, OpeningTags, DailyDate`.
- **Fact [S17]:** The FEN is the position before the opponent's move. The first move in `Moves` is the opponent's; apply it to get the position shown to the player. The second move is the solver's first move. For mate in one, several moves may win and any checkmate solves it.
- **Fact [S17]:** Themes are space-separated; descriptions are in lila's `puzzleTheme.xml` [S18].
- I downloaded the file (309,751,173 bytes compressed; 1,177,486,537 bytes as CSV) and ran the counts below. These are my own measurements on that file; they are reproducible with a short script but the script is not part of the repo.

### Theme fit for beginners (my measurements on the file)

Puzzle rating is a Glicko-2 rating of the puzzle against Lichess users [S17]; it is not calibrated to children. Overall: minimum 399, 5th percentile 645, 25th 1038, median 1411.

| Theme | Total | Median rating | Count rating <=1000 | Count <=1200 | Count after "good" filter* | Fit |
|---|---|---|---|---|---|---|
| mateIn1 | 914,142 | 909 | 583,551 | 754,452 | 139,125 | Best fit; solution is always 2 plies (opponent move + mate) |
| backRankMate | 209,223 | 784 | 151,319 | 183,930 | 29,125 | Good; many are mate in 1-2 |
| smotheredMate | 24,506 | 971 | 13,388 | 17,530 | 5,340 | OK as a "wow" example, pattern is rare in real play |
| hangingPiece | 225,428 | 1359 | 64,249 | 92,656 | 27,216 | Good for Stage 1; mix of one-move and multi-move |
| fork | 795,016 | 1312 | 191,740 | 338,888 | 117,703 | Good; solution tends to be 2+ moves (see below) |
| skewer | 137,063 | 1292 | 33,344 | 59,727 | 21,844 | Usable; positions are often rook endings |
| pin | 371,586 | 1637 | 20,256 | 67,015 | 32,191 | Weak at low ratings; hand-author instead |
| discoveredAttack | 312,980 | 1466 | 38,276 | 93,155 | 41,899 | Moderate |
| promotion | 149,233 | 1476 | 28,032 | 48,873 | 15,748 | Moderate |
| advancedPawn | 385,402 | 1637 | 48,523 | 93,119 | 31,907 | Moderate |
| pawnEndgame | 229,853 | 1809 | 26,261 | 46,820 | 13,507 | Too hard on average; small pieces count is good, solutions are usually calculation |
| trappedPiece | 67,913 | 1669 | 897 | 4,527 | 2,559 | Poor fit |
| capturingDefender | 40,449 | 1600 | 1,014 | 4,727 | 3,080 | Poor fit for under 1200 |
| doubleCheck | 32,410 | 1631 | 2,732 | 6,518 | 3,759 | Poor fit |
| enPassant | 8,715 | 2034 | 7 | 46 | 24 | Not usable as a puzzle source |
| castling | 2,520 | 2294 | 1 | 3 | 2 | Not usable |
| mateIn2 | 820,099 | 1083 | 347,072 | 528,188 | 143,462 | OK for the 9-year-old (Stage 4) |

*"Good filter" = Rating <= 1200, Popularity >= 80, NbPlays >= 500, RatingDeviation <= 100 (my choice of thresholds). The count for each theme reflects puzzles carrying that tag; a puzzle can carry several tags.

Other measurements (filtered to the "good" set above):

- mateIn1 puzzles by piece count in the FEN: only 6,527 of 139,125 have 10 or fewer pieces; 22,188 have 14 or fewer. Real-game positions are crowded; a 6-year-old will need hand-authored or heavily filtered positions.
- fork puzzles with 4 plies (opponent move, fork, reply, capture): 94,357 filtered; 7,512 have 10 or fewer pieces.
- hangingPiece with `oneMove`: 9,361 filtered, only 122 with 10 or fewer pieces. hangingPiece in 4 plies: 14,283.
- skewer in 4 plies: 16,064 filtered; 5,833 have 10 or fewer pieces.
- pawnEndgame: 13,507 filtered, 10,063 of them with 10 or fewer pieces.
- `oneMove` (916,691) and `mateIn1` (914,142) have almost the same size; I did not compute the overlap.
- All mateIn1 puzzles but one have exactly 2 plies.

### How to filter (practical)

1. Decompress with zstd; read CSV.
2. Rating <= about 900-1200 for Stages 1-3 (use <= 800 for the 6-year-old, my judgement; there is no source for a child-to-Lichess rating mapping).
3. Popularity >= 80, NbPlays >= 500, RatingDeviation <= 100 to drop badly rated or unpopular puzzles.
4. Piece count <= 10-14 (count letters in the FEN board field) for readability on a phone.
5. Select by theme (mateIn1, hangingPiece, fork, etc.); require exact move length (2 plies for mate in 1, 4 for one-move tactics).
6. Apply the first move to get the displayed position; compute all mating or winning moves with a move generator to build the accepted-move list.
7. Hand-review every selected puzzle. Real-game puzzles contain "only move" logic and sometimes ambiguous alternatives [S17].

Dataset limits: positions come from real games, so pieces are not in "teaching layouts"; solution lengths are not designed for a stage; themes tag the final tactic, not the lesson concept. For ages 6-7 I recommend hand-authored positions and using the dataset for the 9-year-old's review pool.

Not verified: the licence of the Lichess Learn source code (the repo is lila; I did not check its licence file). Do not copy the Learn levels or assets into the app without checking. The structure and mechanics in section 1 are used as a reference only.

---

## 5. Swedish glossary (draft; needs a native-speaker or federation review)

I could not open schack.se (Sveriges Schackförbund; HTTP 403), so the glossary comes from Swedish Wikipedia, which is not a federation source. Wikipedia names the federation "Sveriges Schackförbund", not "Svenska Schackförbundet" [S19]; the user brief uses the latter.

| English | Swedish | Source and notes |
|---|---|---|
| king | kung | [S20][S21] |
| queen | dam | [S20][S21] |
| rook | torn | [S20][S21] |
| bishop | löpare | [S20][S21] |
| knight | springare | [S20][S21] |
| pawn | bonde | [S20][S21] |
| light pieces / heavy pieces | lätta pjäser (springare, löpare) / tunga pjäser (torn, dam) | [S21]; pawns often not counted as pjäser |
| square | ruta (also fält) | [S20] |
| rank / file / diagonal | rad / linje / diagonal | [S20] ("De åtta vertikala rutraderna kallas linjer") |
| check (noun/verb) | schack / att schacka; "sätta i schack" | [S20] |
| checkmate | schackmatt (short: matt) | [S20][S22] |
| stalemate | patt | [S20][S23] |
| draw | remi (oavgjort) | [S20] |
| castling; short / long | rockad; kort rockad / lång rockad | [S24] |
| en passant | en passant | [S20][S23] |
| promotion | promovering or förvandling | [S20] (both given) |
| fork | gaffel (also dubbelhot) | [S20][S25] |
| pin | bindning | [S20][S25] |
| skewer | dolk (Swedish Wikipedia term); "spett" appears in no source I could read | [S25]; see below |
| discovered attack | avdragare; discovered check = avdragsschack | [S20][S25] |
| trapping a piece | instängning | [S20][S25] |
| overloading | överlastning | [S20][S25] |
| deflection | avlänkning | [S25] |
| removing the defender | avlägsna försvarare | [S25] |
| clearance | utrymning | [S25] |
| intermezzo / in-between move | mellandrag | [S25] |
| zugzwang | dragtvång | [S25] |
| sacrifice | offer | [S20] |
| exchange (rook for minor piece) | kvalitet (winning the exchange) | [S23] |
| smothered mate / back-rank mate | kvävmatt / plaskmatt | [S22][S25] |
| fool's mate type early mates | tokmatt, skolmatt | [S22] |
| centre | centrum | [S23] |
| lead in development | utvecklingsförsprång | [S23] |
| fork on king+queen by knight | familjeschack | [S25] |

Not verified in any fetched source: "passerad bonde" (passed pawn), "pjäsvärde" (piece value), "matt i ett drag" (mate in one), "dubbelschack" (double check), "spett" for skewer, "avdragare" in Swedish federation usage vs "avdragsschack". These are standard in my own recollection, but I have not confirmed them against a federation page. The acronym GABIÖ (gaffel, avdragare, bindning, interference, överlastning) is named on Swedish Wikipedia as the five standard tactics [S23], which suggests Swedish teaching uses these terms, but I could not see the federation's own material.

---

## Unverified / gaps

- Svenska/Sveriges Schackförbund pages (schack.se) returned 403 to my tool, so I could not read the federation's school/youth materials (Schackfyran, skolschack). Wikipedia says Schackfyran is a class competition for year 4 pupils (age 10) [S19][S26]; the two Wikipedia pages give different start years (1978 vs 1993), so I do not state either.
- Stockholms Schackförbund's page mentions a school programme "Schackfyran/Schack56an" for grades 4-6 and free material, but does not describe lesson content [S27].
- ChessKid lessons (chesskid.com 403), US Chess Federation material (403), FIDE Education (empty page), and Judit Polgar's Chess Playground method (403) could not be read. I make no claims about them. I also found no web page for Bill Lombardy or Susan Polgar curricula within my attempts, so those authors are not represented.
- Stappenmethode: I could read the workbook lists and lesson titles for Steps 1-3 (and Step 2 handbook), not the lesson content. Steps 4-6 topics come only from Dutch Wikipedia (one-line each) [S1]. I did not confirm what age the Dutch original targets in practice beyond the Opstapje page [S16].
- Chess.com: only the courses listed above could be read; "Intro to Book Openings" and other beginner courses were not opened.
- No source I read measures learning outcomes for this stage order. The staged path in section 2 is a synthesis; lesson counts, age-6 adjustments, and implementation cost are my estimates.
- The Lichess puzzle rating scale is relative to Lichess users; I found no source mapping it to 6-9-year-old players.

---

## Sources

- [S1] Steps Method, topics per step: https://nl.wikipedia.org/wiki/Stappenmethode (Step 1 rules; 2 begin tactics and positional play; 3 defence and first pawn endings; 4 preparatory moves, positional aspects; 5 endgame; 6 strategy; designers Cor van Wijgerden and Rob Brunia)
- [S2] Stappenmethode home page, six steps, handbook and workbooks: https://www.stappenmethode.nl
- [S3] Stap 1 materials (15 lessons list, Opstapje 1 and 2, Stap 1 plus): https://www.stappenmethode.nl/lesmateriaal/stap1 and https://www.stappenmethode.nl/lesmateriaal/stap1/handleiding-stap-1
- [S4] Same Stap 1 page, statement that checkmate teaching is deliberately postponed; Opstapje 2 starts with checkmate: https://www.stappenmethode.nl/lesmateriaal/stap1
- [S4a] Stappenmethode FAQ (stay on a step; at least one year for Step 1; step 3 general opening principles): https://www.stappenmethode.nl/faq
- [S5] Chess.com "Learn To Play", 12 lessons: https://www.chess.com/lessons/learn-to-play
- [S6] Chess.com course list with level labels: https://www.chess.com/lessons?level=beginner
- [S6a] Chess.com, how to play (rules, piece point values under basic strategy): https://www.chess.com/learn-how-to-play-chess
- [S6b] Chess.com "Opening Principles": https://www.chess.com/lessons/opening-principles
- [S7] Chess.com "Finding Checkmate": https://www.chess.com/lessons/finding-checkmate
- [S8] Chess.com "Winning the Game": https://www.chess.com/lessons/winning-the-game
- [S8b] Chess.com "Winning with Tactics": https://www.chess.com/lessons/winning-with-tactics
- [S9] Lichess Learn stage list and categories (from source): https://raw.githubusercontent.com/lichess-org/lila/master/ui/learn/src/stage/list.ts and https://api.github.com/repos/lichess-org/lila/contents/ui/learn/src/stage
- [S10] Lichess Learn level definitions: https://raw.githubusercontent.com/lichess-org/lila/master/ui/learn/src/stage/rook.ts , .../capture.ts , .../combat.ts , .../protection.ts , .../check1.ts , .../checkmate1.ts (same directory as S9)
- [S11] Lichess Learn piece value stage: https://raw.githubusercontent.com/lichess-org/lila/master/ui/learn/src/stage/value.ts
- [S12] Chess in Schools and Communities curriculum (30 weeks, three terms, half of each lesson practising): https://www.chessinschools.co.uk/csc-curriculum
- [S13] Stappenmethode Step 2 handbook and workbooks: https://www.stappenmethode.nl/lesmateriaal/stap2/handleiding-stap-2 and https://www.stappenmethode.nl/lesmateriaal/stap2
- [S14] Lichess Practice sections: https://lichess.org/practice
- [S15] Stappenmethode Step 3 workbooks (tactics, defence, trapping, first pawn endgames): https://www.stappenmethode.nl/lesmateriaal/stap3
- [S16] Opstapje 1 (ages 6-8; Stap 1 designed 1987 for ages 9+): https://www.stappenmethode.nl/lesmateriaal/stap1/opstapje-1
- [S17] Lichess open database, puzzles section (CC0, columns, FEN/Moves semantics): https://database.lichess.org/#puzzles ; download: https://database.lichess.org/lichess_db_puzzle.csv.zst
- [S18] Lichess puzzle theme descriptions: https://raw.githubusercontent.com/lichess-org/lila/master/translation/source/puzzleTheme.xml
- [S19] Swedish Wikipedia, Sveriges Schackförbund: https://sv.wikipedia.org/wiki/Sveriges_Schackförbund
- [S20] Swedish Wikipedia, Schack (piece names, board terms, castling, promotion, tactics terms): https://sv.wikipedia.org/wiki/Schack
- [S21] Swedish Wikipedia, Schackpjäs: https://sv.wikipedia.org/wiki/Schackpjäs
- [S22] Swedish Wikipedia, Schackmatt: https://sv.wikipedia.org/wiki/Schackmatt
- [S23] Swedish Wikipedia, glossary page (patt, en passant, centrum, kvalitet, GABIÖ): https://sv.wikipedia.org/wiki/Lista_över_schacktermer
- [S24] Swedish Wikipedia, Rockad: https://sv.wikipedia.org/wiki/Rockad
- [S25] Swedish Wikipedia, tactics article (fetched via https://sv.wikipedia.org/wiki/Schacktaktik, titled "Taktik (schack)"): gaffel, avdragare, bindning, instängning, överlastning, avlänkning, dolk, avlägsna försvarare, utrymning, mellandrag, dragtvång, kvävmatt, plaskmatt
- [S26] Swedish Wikipedia, Schackfyran: https://sv.wikipedia.org/wiki/Schackfyran
- [S27] Stockholms Schackförbund, schools and juniors links: https://stockholmsschack.se
