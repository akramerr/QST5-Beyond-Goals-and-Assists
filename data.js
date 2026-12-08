// Headline results copied from the printed outputs of the team's final notebook (full data, 3,926 matches).
window.PROJECT = {
  scope: { competitions: 19, matches: 3926, events: 13683580, players: 9306, possessions: 741733, shotRate: 11.3 },

  // Q3: share of possessions ending in a shot, by how the possession started
  starts: [
    { label: "Corner", rate: 37.16, n: 38444 },
    { label: "Counter", rate: 32.6, n: 12955 },
    { label: "Free kick", rate: 16.01, n: 109520 },
    { label: "Regular play", rate: 10.41, n: 290150 },
    { label: "Throw-in", rate: 8.89, n: 183172 },
  ],
  // Q2: score at the start of the possession (attacking team's view)
  gameState: [
    { label: "Trailing", rate: 11.72, xg: 0.0122, share: 27.7, n: 206867 },
    { label: "Drawing", rate: 11.69, xg: 0.0126, share: 46.1, n: 344511 },
    { label: "Leading", rate: 12.84, xg: 0.0173, share: 26.2, n: 195748 },
  ],
  // Q4: share of the attacking team's actions under pressure
  pressure: [
    { label: "0–20%", rate: 12.38, n: 366585 }, { label: "20–40%", rate: 13.91, n: 227919 }, { label: "40–60%", rate: 10.05, n: 96602 },
    { label: "60–80%", rate: 6.09, n: 42364 }, { label: "80–100%", rate: 2.05, n: 13656 },
  ],
  // Q5: passes in the possession
  passes: [
    { label: "0–2", rate: 11.03, xg: 0.112, n: 294451 }, { label: "3–5", rate: 9.94, xg: 0.102, n: 235684 },
    { label: "6–10", rate: 13.65, xg: 0.101, n: 140915 }, { label: "11–15", rate: 17.22, xg: 0.097, n: 47066 },
    { label: "16+", rate: 22.11, xg: 0.101, n: 29010 },
  ],
  // Q6: share of possessions each position group took part in
  involvement: [
    { pos: "Defenders", noShot: 80.2, shot: 76.27 },
    { pos: "Midfielders", noShot: 75.62, shot: 87.09 },
    { pos: "Forwards", noShot: 69.4, shot: 82.39 },
  ],
  // Q1: median actions per 90 minutes
  roles: {
    passes: { Defenders: 42.18, Midfielders: 39.18, Forwards: 24.58 },
    carries: { Defenders: 28.17, Midfielders: 32.6, Forwards: 25.25 },
    pressures: { Defenders: 11.34, Midfielders: 19.94, Forwards: 17.56 },
  },
  // Q11: test matches (150,339 possessions)
  models: [
    { name: "Gradient-boosted trees", short: "GBT", auc: 0.9213, prauc: 0.6804, brier: 0.0612 },
    { name: "Logistic regression", short: "LR", auc: 0.8702, prauc: 0.4804, brier: 0.0766 },
  ],
  baseline: { prauc: 0.1143, brier: 0.1012 },
  calibration: { gbtCorrectedECE: 0.0153 },
  leakage: { gbtWithout: 0.9122 },
  // Q12: drop in test AUC when the feature is shuffled (GBT)
  importance: [
    { feature: "How far up the pitch it got", key: "max_x", drop: 0.1504 },
    { feature: "Pass completion", key: "pass_completion", drop: 0.1138 },
    { feature: "Number of actions", key: "n_actions", drop: 0.0269 },
    { feature: "Carries", key: "n_carries", drop: 0.0220 },
    { feature: "Players involved", key: "n_players", drop: 0.0202 },
    { feature: "Progressive actions", key: "n_progressive", drop: 0.0118 },
    { feature: "Directness", key: "directness", drop: 0.0117 },
    { feature: "Play pattern", key: "play_pattern", drop: 0.0081 },
  ],
  // Q14: train on one group, test on the other (GBT test AUC)
  transfer: [
    { train: "Women's", test: "Men's", auc: 0.9107, ownAuc: 0.9181 },
    { train: "Men's", test: "Women's", auc: 0.9293, ownAuc: 0.9284 },
  ],
};
