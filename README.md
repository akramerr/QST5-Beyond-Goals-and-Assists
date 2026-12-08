# Beyond Goals and Assists: Exploring Soccer Player Contributions

**QST843 Big Data Analytics for Business · Boston University Questrom · Fall 2026 · Team 5**

**[Live dashboard →](https://beyond-goals-and-assists.vercel.app)** · **[Final notebook →](QST5-Beyond-Goals-and-Assists-Exploring-Soccer-Player-Contributions.ipynb)**

---

## The idea

A center back wins the ball, carries it into midfield and plays the pass that splits the line. Two passes later the striker scores. The box score credits the striker, and maybe the player who made the last pass. The defender who started it gets nothing.

That's the problem we wanted to solve. Goals and assists only record the last one or two touches of an attack, yet most public rankings, and plenty of transfer fees, still lean on them. That makes defenders and midfielders easy to undervalue.

We used event data from 3,926 matches to follow **whole possessions** instead of just their final moment. We asked two questions:

1. **Which actions and situations actually turn a possession into a shot?**
2. **Which players keep showing up in dangerous possessions without getting on the scoresheet?**

---

## At a glance

| | |
|---|---|
| **Matches** | 3,926 across 19 men's and women's competitions (La Liga, Premier League, Serie A, Bundesliga, Ligue 1, WSL, NWSL, Liga F, World Cups, Euros, Copa América and more) |
| **Events** | 13,683,580 cleaned events from nested JSON |
| **Players** | 9,306 players, 112,731 player-match appearances |
| **Possessions modeled** | 741,733 |
| **Stack** | PySpark 3.5.3, Spark MLlib, Google Cloud Dataproc (1 master + 4 workers), Google Cloud Storage |
| **Best model** | Gradient-boosted trees, **test AUC 0.921** on matches the model never saw |

---

## What we found

### Part 1: What creates a shot (exploratory analysis, Q1–Q8)

**Every position does a different job.** Defenders pass the most (median 42.2 per 90), midfielders carry (32.6) and press (19.9) the most, and forwards pass far less (24.6). Judging everyone on one scale is unfair, so every player comparison after this is made **within position and per 90 minutes**.

**How an attack starts matters a lot.** 37.2% of possessions from a corner and 32.6% from a counter end in a shot, against 10.4% for regular play and 8.9% for throw-ins.

**Moderate pressure is survivable, heavy pressure is not.** Possessions with 20–40% of actions under pressure have the *highest* shot rate (13.9%). Above 80% it collapses to 2.1%. Players who stay composed under some pressure keep attacks alive.

**Patience buys more shots, not better ones.** 22.1% of possessions with 16+ passes end in a shot (11.0% for 0–2 passes), but the shortest possessions produce the best shots on average (0.112 xG per shot).

**Midfielders and forwards mark dangerous possessions.** Midfielders take part in 87.1% of shot possessions against 75.6% of the rest, and forwards in 82.4% against 69.4%. Defenders show no such rise.

**The scoreline matters less than you'd think.** Trailing teams don't shoot more often (11.7%, the same as when level). Leading teams create the best chances (0.0173 xG per possession, roughly 40% more).

**Men's and women's football create chances at the same rate:** 12.01% vs. 11.99% of possessions end in a shot. This was one of our favorite results, and it let us model both together.

**Having the ball more only helps so much.** Possessions and shots per match correlate at 0.31 for men's teams and 0.48 for women's teams.

### Part 2: The model (machine learning, Q9–Q15)

We built **one row per possession** with 30 features describing everything that happened *before* the first shot: progress up the pitch, pass completion, carries, pressure, start location, play pattern, timing and which positions were involved. Then we trained two models to predict whether the possession ends in a shot.

| Model | Test AUC | Test PR-AUC |
|---|---|---|
| Logistic regression | 0.870 | 0.480 |
| **Gradient-boosted trees** | **0.921** | **0.680** |

*PR-AUC baseline (always guessing the shot rate): 0.114*

**The model can be trusted, and we checked:**
- **Calibration:** after undoing the training weight, predicted probabilities are within 1.5 percentage points of reality (expected calibration error 0.015). That matters because we add them up as player credit.
- **Leakage check:** the strongest feature is how far up the pitch the possession got (`max_x`). We worried it might be "the answer" in disguise, so we refit without it. AUC only drops from 0.921 to 0.912.
- **Confident misses are rare:** 13 of 17,180 test shot possessions (0.08%), mostly long-range, low-xG situations.
- **It transfers across genders:** trained on women's matches, it scores 0.911 on men's matches; trained on men's, it scores 0.929 on women's.

**The exploratory patterns hold up.** With everything else held constant, carries and progress up the pitch each multiply the odds of a shot by about 4.3 per standard deviation, pass completion by 2.5, and heavier pressure lowers them (0.74). Once progress is held fixed, more passes and longer duration actually *lower* the odds. It's progress that makes long possessions dangerous, not pass count.

### The payoff: players the scoresheet misses (Q15)

Every player gets credit for the model's shot probability of each possession they took part in, summed per 90 minutes and compared with the median player **in their own position**. Among 4,588 players with at least 270 minutes:

| Player | Team | Position | Minutes | Credit vs. position median | Goals + assists per 90 |
|---|---|---|---|---|---|
| Irene Paredes | Spain | Defender | 3,382 | +5.2 | 0.11 |
| Alex Greenwood | England | Defender | 5,478 | +4.1 | 0.12 |
| Jorginho | Italy | Midfielder | 3,974 | +4.1 | 0.09 |
| Ingrid Engen | Norway | Defender | 2,743 | +3.9 | 0.00 |
| Faouzi Ghoulam | Napoli | Defender | 3,025 | +3.2 | 0.09 |

These are players with real minutes, involved in far more dangerous possessions than their positional peers, who barely register in goals and assists. That's exactly the kind of value this project set out to find.

---

## Recommendations

| For | What to do |
|---|---|
| **Scouts** | Add model credit per 90, compared with the position median, to player reports next to goals and assists. Use it to build a shortlist for video, not as a final verdict. |
| **Recruitment** | Look for high-credit defenders and midfielders with few goals or assists. A market that pays for scoring is likely to undervalue them. The same tool works for men's and women's football. |
| **Coaches** | Treat corners, free kicks and counters as separate high-value routines, train ball retention under moderate pressure, and reward progress up the pitch over pass counts. |
| **Analysts** | Compare in context. Leading (usually stronger) teams create the best chances, so team and opponent quality belong in any comparison. |

---

## Being honest about the limits

- **These are associations, not causes.**
- **Coverage is uneven.** Some seasons have a single match, and some teams are heavily represented (Barcelona especially), which is why we compare per 90 and within position.
- **The counter result depends on labeling.** StatsBomb often switches a possession to "From Counter" midway, right when it gets dangerous. Keeping only single-pattern possessions drops the counter shot rate to 8.8%. Corners and free kicks are unaffected.
- **Credit for training-match possessions is slightly optimistic**, and the model doesn't yet account for opponent strength.
- **Low-minute players can top the raw ranking.** Jana Fernández (Barcelona) leads at +7.4 with only 725 minutes, so a scouting shortlist should use 900+ minutes.

**Next steps:** add opponent strength and game state as features, compute credit from out-of-fold predictions only, test whether a player's credit holds from season to season, and use StatsBomb 360 freeze frames to credit off-ball movement.

---

## The big data side

This wasn't a laptop project. A few of the challenges, and how we handled them:

- **Nested, multi-line JSON with no match ID in the event files.** We read with `multiLine`, flattened with `selectExpr`, and pulled the match ID from each file name with `input_file_name()` and `regexp_extract`.
- **13.8 million raw events.** We developed on a 128-match `TEST_MODE` sample, then saved flat Parquet so the JSON is parsed only once.
- **Memory.** Our first single-node cluster ran out of memory, so we moved to a multi-node Dataproc cluster and persisted reused tables.
- **Training time.** GBT cross-validation launched thousands of Spark jobs, so we trimmed the grid and reused the winning settings.
- **Leakage and imbalance.** Features use only events before the first shot. Only 11% of possessions end in a shot, so we weighted shot possessions, corrected probabilities afterwards, and split every fold **by match**, never by possession.
- **Real-world chaos.** A full run takes about five hours. We survived kernel restarts and a billing shutdown because every cleaned table lived in Cloud Storage.

---

## What's in this repo

| File | What it is |
|---|---|
| `QST5-Beyond-Goals-and-Assists-Exploring-Soccer-Player-Contributions.ipynb` | Final notebook: cleaning, 15 analysis questions, models, conclusions |
| `index.html`, `app.js`, `data.js`, `style.css`, `favicon.svg` | The project dashboard ([live here](https://beyond-goals-and-assists.vercel.app)) |
| `pitch.json` | Shot rate for every 10 × 10 square of the pitch, by how the possession started (exported from the notebook) |
| `players.json` | Model credit and stats for all 4,588 qualifying players, behind the dashboard's player cards |

**To rerun the notebook** you'll need a Spark cluster (we used Dataproc) and the [StatsBomb Open Data](https://github.com/hudl/open-data) files in cloud storage. Update the bucket paths in the setup cell. Set `TEST_MODE = True` for a quick run on a small sample.

---

## Team

Xiaoyan Wang · Yiheng Chen · Michael Lee · Allison Kramer · Athila Koli · Yashaswini Reddy Vari

---

## Data and references

- **Data:** [StatsBomb Open Data](https://github.com/hudl/open-data), used under the StatsBomb Open Data user agreement
- Decroos, T., Bransen, L., Van Haaren, J., & Davis, J. (2019). *Actions speak louder than goals: Valuing player actions in soccer.* KDD '19
- Singh, K. (2018). *Introducing Expected Threat (xT).*
- Full reference list and generative AI disclosure are in the notebook (Sections 8 and 9).
