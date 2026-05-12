/**
 * Pure helpers derived from PCA results. All inputs come from the
 * derived `data` shape produced by derivePcaResults().
 */

/**
 * Participation ratio of explained variance, mapped to a 0–100 score.
 * PR = (Σ λᵢ)² / Σ(λᵢ²)
 * score = (PR − 1) / (N − 1) · 100
 * 100 = variance spread evenly across all PCs; 0 = one PC dominates.
 */
export function diversificationScore(explainedVariance) {
  if (!explainedVariance?.length) return 0;
  const lambdas = explainedVariance.filter(v => v > 0);
  const n = lambdas.length;
  if (n < 2) return 0;
  const sum = lambdas.reduce((a, v) => a + v, 0);
  const sumSq = lambdas.reduce((a, v) => a + v * v, 0);
  const pr = (sum * sum) / sumSq;
  const score = ((pr - 1) / (n - 1)) * 100;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function diversificationLabel(score) {
  if (score < 40) return "Low diversification";
  if (score < 70) return "Moderate diversification";
  return "High diversification";
}

export function riskAlert(pc1Variance) {
  if (pc1Variance > 0.7) return { level: "red",   text: "High Market Exposure" };
  if (pc1Variance > 0.5) return { level: "amber", text: "Moderate Market Exposure" };
  return { level: "green", text: "Well Diversified" };
}

export function pcaInsightBullets(explainedVariance) {
  if (!explainedVariance?.length) return [];
  const pc1 = explainedVariance[0] ?? 0;
  const pc2 = explainedVariance[1] ?? 0;
  const bullets = [
    `PC1 = Market movement (${(pc1 * 100).toFixed(0)}% of variance)`,
    `PC2 = Sector / style difference (${(pc2 * 100).toFixed(0)}% of variance)`,
  ];
  bullets.push(pc1 > 0.7
    ? "Portfolio heavily depends on the market factor"
    : "Portfolio has balanced factor exposure");
  return bullets;
}

/* ─────────────── Weight-aware helpers ─────────────── */

/**
 * Equal-weight vector for N stocks.
 */
export function equalWeights(n) {
  if (n <= 0) return [];
  return Array(n).fill(1 / n);
}

/**
 * Project a vector onto the probability simplex {w : Σwᵢ = 1, wᵢ ≥ 0}.
 * Wang & Carreira-Perpiñán (2013), O(n log n) via sort.
 */
function projectToSimplex(v) {
  const n = v.length;
  if (n === 0) return v;
  const u = [...v].sort((a, b) => b - a);
  let cssv = 0;
  let rho = -1;
  for (let i = 0; i < n; i++) {
    cssv += u[i];
    if (u[i] - (cssv - 1) / (i + 1) > 0) rho = i;
  }
  if (rho < 0) return new Array(n).fill(1 / n);
  let sumTop = 0;
  for (let i = 0; i <= rho; i++) sumTop += u[i];
  const lambda = (sumTop - 1) / (rho + 1);
  return v.map(x => Math.max(0, x - lambda));
}

/**
 * Inverse-PC1 weighting: wᵢ ∝ 1 / |L_PC1[i]|.
 * Most directly "PCA-derived" preset — down-weights the stocks most exposed
 * to the dominant market factor. Honest framing: reduces historical exposure
 * to the PC1 direction, not a return forecast.
 */
export function defensiveWeights(stocks, loadings) {
  const n = stocks?.length ?? 0;
  if (n < 2) return equalWeights(n);
  const eps = 1e-3;
  const raw = stocks.map(s => 1 / (Math.abs(loadings?.[s]?.[0] ?? 0) + eps));
  const sum = raw.reduce((a, v) => a + v, 0);
  return sum > 0 ? raw.map(v => v / sum) : equalWeights(n);
}

/**
 * Risk-parity: wᵢ ∝ 1 / σᵢ. Each stock contributes equally to volatility
 * when correlations are zero. Doesn't use PCA — included as a baseline so
 * users can compare the PCA-driven preset against a classic risk-equalizer.
 */
export function riskParityWeights(stocks, annualizedStats) {
  const n = stocks?.length ?? 0;
  if (n < 2) return equalWeights(n);
  const eps = 1e-6;
  const raw = stocks.map(s => 1 / ((annualizedStats?.[s]?.vol ?? 0) + eps));
  const sum = raw.reduce((a, v) => a + v, 0);
  return sum > 0 ? raw.map(v => v / sum) : equalWeights(n);
}

/**
 * Long-only minimum-variance portfolio: argmin wᵀΣw s.t. wᵢ ≥ 0, Σwᵢ = 1.
 * Solved by projected gradient descent — step size 1/(2·trace(Σ)) is a
 * conservative upper bound on 1/(2·λ_max). Σ is built from the existing
 * correlation matrix and per-stock vols, so this uses the same covariance
 * structure that PCA decomposed.
 */
export function minVarianceWeights(stocks, correlationMatrix, annualizedStats, opts = {}) {
  const n = stocks?.length ?? 0;
  if (n < 2) return equalWeights(n);
  const sigma = Array.from({ length: n }, () => new Array(n).fill(0));
  let trace = 0;
  for (let i = 0; i < n; i++) {
    const si = annualizedStats?.[stocks[i]]?.vol ?? 0;
    for (let j = 0; j < n; j++) {
      const sj = annualizedStats?.[stocks[j]]?.vol ?? 0;
      const rho = correlationMatrix?.[stocks[i]]?.[stocks[j]] ?? 0;
      sigma[i][j] = rho * si * sj;
    }
    trace += sigma[i][i];
  }
  if (trace < 1e-12) return equalWeights(n);
  const step = 1 / (2 * trace);
  const maxIter = opts.maxIter ?? 5000;
  const tol = opts.tol ?? 1e-10;
  let w = equalWeights(n);
  for (let iter = 0; iter < maxIter; iter++) {
    const grad = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += sigma[i][j] * w[j];
      grad[i] = 2 * s;
    }
    const wNext = projectToSimplex(w.map((wi, i) => wi - step * grad[i]));
    let diff = 0;
    for (let i = 0; i < n; i++) diff += Math.abs(wNext[i] - w[i]);
    w = wNext;
    if (diff < tol) break;
  }
  return w;
}

/**
 * When the user edits weights[changedIdx] to newValue (0..1), rescale
 * the other weights proportionally so the vector still sums to 1.
 * If all other weights are 0, distributes the remainder equally.
 */
export function normalizeWeights(weights, changedIdx, newValue) {
  const n = weights.length;
  if (n === 0) return weights;
  const clamped = Math.max(0, Math.min(1, newValue));
  const out = [...weights];
  out[changedIdx] = clamped;
  const remaining = 1 - clamped;
  const othersSum = weights.reduce((a, v, i) => a + (i === changedIdx ? 0 : v), 0);
  if (othersSum < 1e-9) {
    const each = n > 1 ? remaining / (n - 1) : 0;
    for (let i = 0; i < n; i++) if (i !== changedIdx) out[i] = each;
  } else {
    const scale = remaining / othersSum;
    for (let i = 0; i < n; i++) if (i !== changedIdx) out[i] = weights[i] * scale;
  }
  return out;
}

/**
 * Weighted annualized return: Σ wᵢ · μᵢ. Returns a fraction (e.g. 0.12 = 12%).
 */
export function portfolioReturn(weights, stocks, annualizedStats) {
  if (!weights?.length || !stocks?.length) return 0;
  return stocks.reduce((a, s, i) => a + (weights[i] ?? 0) * (annualizedStats?.[s]?.ret ?? 0), 0);
}

/**
 * Portfolio volatility using the full covariance: σ_p = √(wᵀ Σ w)
 * where Σ[i,j] = ρ[i,j] · σᵢ · σⱼ. Returns annualized fraction.
 */
export function portfolioVolatility(weights, stocks, correlationMatrix, annualizedStats) {
  if (!weights?.length || !stocks?.length) return 0;
  let variance = 0;
  for (let i = 0; i < stocks.length; i++) {
    for (let j = 0; j < stocks.length; j++) {
      const rho = correlationMatrix?.[stocks[i]]?.[stocks[j]] ?? 0;
      const si  = annualizedStats?.[stocks[i]]?.vol ?? 0;
      const sj  = annualizedStats?.[stocks[j]]?.vol ?? 0;
      variance += (weights[i] ?? 0) * (weights[j] ?? 0) * rho * si * sj;
    }
  }
  return Math.sqrt(Math.max(0, variance));
}

/**
 * Weighted PC1 sensitivity, normalized so an equal-weight, fully-correlated
 * portfolio has beta ≈ 1: β = √N · Σ wᵢ · L_PC1[i].
 */
export function portfolioMarketBeta(weights, stocks, loadings) {
  if (!weights?.length || !stocks?.length) return 0;
  const n = stocks.length;
  const dot = stocks.reduce((a, s, i) => a + (weights[i] ?? 0) * (loadings?.[s]?.[0] ?? 0), 0);
  return Math.sqrt(n) * dot;
}

/**
 * Crash simulation: apply a market shock (in %) to PC1, weighted portfolio.
 * Returns { totalPct, totalDollar, perStock: [{ stock, weight, dollar, pct, contribution }] }
 * where contribution is the share of the total loss attributable to that stock.
 */
export function crashImpact(weights, stocks, loadings, shockPct, portfolioValue) {
  if (!weights?.length || !stocks?.length || !Number.isFinite(shockPct)) {
    return { totalPct: 0, totalDollar: 0, perStock: [] };
  }
  const n = stocks.length;
  const sqrtN = Math.sqrt(n);
  const perStock = stocks.map((s, i) => {
    const w = weights[i] ?? 0;
    const L = loadings?.[s]?.[0] ?? 0;
    const stockReturnPct = shockPct * L * sqrtN;
    const dollarInStock = w * portfolioValue;
    const dollarChange = dollarInStock * (stockReturnPct / 100);
    return { stock: s, weight: w, stockReturnPct, dollar: dollarChange, pct: stockReturnPct };
  });
  const totalDollar = perStock.reduce((a, x) => a + x.dollar, 0);
  const totalPct = portfolioValue > 0 ? (totalDollar / portfolioValue) * 100 : 0;
  const sumAbs = perStock.reduce((a, x) => a + Math.abs(x.dollar), 0) || 1;
  perStock.forEach(x => { x.contribution = Math.abs(x.dollar) / sumAbs; });
  return { totalPct, totalDollar, perStock };
}

/**
 * Backwards-compatible single-number what-if (equal-weight) kept for any
 * caller still using it. New UI should call crashImpact() instead.
 */
export function whatIfImpact(loadings, stocks, shockPct) {
  if (!loadings || !stocks?.length || !Number.isFinite(shockPct)) return 0;
  const pc1Loadings = stocks.map(s => loadings[s]?.[0] ?? 0);
  const meanLoading = pc1Loadings.reduce((a, v) => a + v, 0) / pc1Loadings.length;
  return shockPct * meanLoading * Math.sqrt(stocks.length);
}

/* ─────────────── Recommendations ─────────────── */

/**
 * Plain-English, stock-specific recommendations. Each names a ticker and a
 * concrete weight action. Up to 3 returned, in priority order.
 */
export function recommendations(data) {
  const { STOCKS, PCA_RESULTS, CORRELATION_MATRIX, ANNUALIZED_STATS } = data;
  if (!STOCKS?.length || !PCA_RESULTS) return [];

  const recs = [];
  const ev = PCA_RESULTS.explainedVariance;
  const loadings = PCA_RESULTS.loadings;
  const N = STOCKS.length;
  const sqrtN = Math.sqrt(N);

  // 1. Highest off-diagonal correlation pair → suggest trimming one
  let topPair = null;
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const a = STOCKS[i], b = STOCKS[j];
      const rho = CORRELATION_MATRIX?.[a]?.[b] ?? 0;
      if (!topPair || Math.abs(rho) > Math.abs(topPair.rho)) topPair = { a, b, rho };
    }
  }
  if (topPair && Math.abs(topPair.rho) > 0.7) {
    const pct = (Math.abs(topPair.rho) * 100).toFixed(0);
    const dir = topPair.rho > 0 ? "move together" : "move in opposite directions";
    // Pick whichever has higher vol to trim (riskier of the pair).
    const volA = ANNUALIZED_STATS?.[topPair.a]?.vol ?? 0;
    const volB = ANNUALIZED_STATS?.[topPair.b]?.vol ?? 0;
    const cut = volA >= volB ? topPair.a : topPair.b;
    recs.push(
      `${topPair.a} and ${topPair.b} ${dir} ${pct}% of the time — they double up on the same bet. Try cutting ${cut} to ~${Math.round(50 / N)}% (half its equal-weight slot) to free room for a less-correlated pick.`
    );
  }

  // 2. Stock with largest |PC1 loading| → translate to expected crash move
  let topStock = null;
  STOCKS.forEach(s => {
    const v = Math.abs(loadings?.[s]?.[0] ?? 0);
    if (!topStock || v > topStock.v) topStock = { s, v };
  });
  if (topStock && topStock.v > 0.5) {
    const beta = topStock.v * sqrtN;
    const crashMove = (10 * beta).toFixed(1);
    recs.push(
      `${topStock.s} is your most market-sensitive holding — in a 10% market crash, expect ${topStock.s} to drop ~${crashMove}%. Halving its weight cuts your portfolio's crash impact noticeably.`
    );
  }

  // 3. PC1 dominance → recommend the least-market-sensitive stock as defensive anchor,
  //    or flag the need to add an uncorrelated asset if all stocks are highly market-sensitive.
  if ((ev?.[0] ?? 0) > 0.6) {
    let leastExposed = null;
    STOCKS.forEach(s => {
      const v = Math.abs(loadings?.[s]?.[0] ?? 0);
      if (leastExposed === null || v < leastExposed.v) leastExposed = { s, v };
    });
    if (leastExposed && leastExposed.v * sqrtN < 0.8) {
      recs.push(
        `Your portfolio rides on one market factor (${((ev[0]) * 100).toFixed(0)}% of variance). ${leastExposed.s} has the lowest market exposure of your holdings — raising it above equal weight gives you a small defensive anchor.`
      );
    } else {
      recs.push(
        `${((ev[0]) * 100).toFixed(0)}% of your portfolio's variance comes from one direction. None of your current holdings are defensive — consider adding a stock from a different sector, or a bond/gold ETF, to break the single-factor dependence.`
      );
    }
  }

  if (recs.length === 0) {
    recs.push("Your portfolio is well-balanced across factors — no concentrated risks detected at the current equal-weighted allocation.");
  }
  return recs.slice(0, 3);
}
