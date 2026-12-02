// RemitSentinel risk engine — the payroll wallet's hard rules.
//
// Every payout passes through `checkPayout` BEFORE any quote is
// requested and `checkQuote` AFTER the firm quote arrives. A single
// failed check aborts that payee's payout; nothing is ever sent.
// The engine is pure (no network, no wallet) so it is fully testable.
//
// Sentinel lineage: same idea as the HSK vault's on-chain limits
// (per-trade cap, daily loss limit, slippage guard, pause), rewritten
// here for payroll: per-payee cap, daily budget, slippage vs the firm
// quote, quote-expiry check, payee allowlist.

export function createRiskEngine({ allowlist = [], limits = {}, spentTodayUsd = 0, paused = false } = {}) {
  const allowed = new Set(allowlist.map((a) => a.toLowerCase()));
  return {
    limits,
    spentTodayUsd,
    paused,

    isAllowed(address) {
      return allowed.has(String(address).toLowerCase());
    },

    // Static checks: payee, size, budget. Runs before the RFQ call.
    checkPayout({ payee, amountUsd }) {
      const reasons = [];
      if (this.paused) reasons.push('paused');
      if (!payee || !this.isAllowed(payee.address)) reasons.push('payee-not-allowlisted');
      if (!(amountUsd > 0)) reasons.push('amount-not-positive');
      if (amountUsd < 1) reasons.push('below-textile-minimum-1-usd');
      if (amountUsd > limits.maxPerPayeeUsd) reasons.push('over-per-payee-cap');
      if (this.spentTodayUsd + amountUsd > limits.maxDailyUsd) reasons.push('over-daily-budget');
      return { ok: reasons.length === 0, reasons };
    },

    // Quote checks: the firm quote must still be the deal we asked for.
    // quotedRate = buy-per-sell from the RFQ response (human units).
    checkQuote({ quote, nowMs = Date.now() }) {
      const reasons = [];
      if (!quote || quote.status !== 'quoted') reasons.push('no-firm-quote');
      if (quote) {
        const expiresMs = Date.parse(quote.expiresAt);
        if (!Number.isFinite(expiresMs)) reasons.push('quote-expiry-unparseable');
        else if (expiresMs - nowMs < (limits.minQuoteTtlMs ?? 10_000)) reasons.push('quote-expiring');
        // Slippage: compare the executed rate against the preview rate
        // the operator saw when approving the run, if one was recorded.
        if (quote.previewRate && quote.rate) {
          const slipBps = Math.abs(quote.rate / quote.previewRate - 1) * 10_000;
          if (slipBps > limits.maxSlippageBps) reasons.push(`slippage-${slipBps.toFixed(0)}bps-over-limit`);
        }
      }
      return { ok: reasons.length === 0, reasons };
    },

    // Call after a payout settles so the daily budget tracks reality.
    recordSpend(amountUsd) {
      this.spentTodayUsd += amountUsd;
    },
  };
}

// Human-readable rate from an RFQ quote body:
// buyAmount / sellAmount, both in base units, adjusted for decimals.
export function quoteRate(quote, sellDecimals, buyDecimals) {
  const sell = Number(quote.sellAmount) / 10 ** sellDecimals;
  const buy = Number(quote.buyAmount) / 10 ** buyDecimals;
  if (!(sell > 0)) return null;
  return buy / sell;
}
