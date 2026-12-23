// ─── Tokenomics — types, config, milestones, and pure helpers ───
//
// Data philosophy (Sep 2026 rewrite):
//   • Every USD number on the page is live. DefiLlama "holders revenue" is the
//     unified buyback feed for all four protocols (it is what each adapter
//     measures as fees routed to token buybacks / burns).
//   • Hyperliquid gets a second, fully on-chain feed: the Assistance Fund
//     wallet's spot balance (tokens held = tokens bought) and its fills.
//   • Hand-typed figures survive only as MILESTONES (dated, sourced events) and
//     REPORTED_TOTALS (documented fallbacks shown next to live values).

export type TimeGranularity = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

// ─── Interfaces ────────────────────────────────────────────────

export interface TokenConfig {
  id: string;
  name: string;
  ticker: string;
  color: string;
  coinGeckoId: string;
  /** DefiLlama parent slug (fees + revenue + holders revenue). */
  defiLlamaSlug: string;
  /** Optional child slug when the parent lacks a dataType (e.g. Aster revenue). */
  defiLlamaFallbackSlug?: string;
  /** Child listings to take out of the parent's fee total, by DefiLlama name.
   *  DefiLlama flags them `doublecounted` on the child's own summary (e.g.
   *  /summary/fees/lighter-llp) but still adds them to the parent. */
  defiLlamaDoubleCounted?: string[];
  totalSupply: number;
  circulatingSupply: number;        // seed fallback; live CoinGecko overrides
  /** Documented policy share of fees routed to buybacks (0–1). null = undisclosed. */
  policyBuybackRate: number | null;
  policyNote: string;
  buybackWallet?: string;
  explorerUrl?: string;
  docsUrl?: string;
}

export interface LiveTokenData {
  tokenId: string;
  price: number | null;
  priceChange24h: number | null;
  priceChange7d: number | null;
  priceChange30d: number | null;
  ath: number | null;
  athDate: string | null;
  athChangePct: number | null;
  volume24h: number | null;
  marketCapRank: number | null;
  circulatingSupply: number | null;
  totalSupply: number | null;
  marketCap: number | null;
  fdv: number | null;
  fees7d: number | null;
  fees30d: number | null;
  revenue30d: number | null;
  /** DefiLlama holders revenue = fees routed to buybacks. */
  buyback7d: number | null;
  buyback30d: number | null;
  buybackAllTime: number | null;
  buybackTrackedSince: string | null;
  /** Last 90 daily fee points for sparklines: [dateISO, usd]. */
  feesDaily: [string, number][];
  /** Hyperliquid only: Assistance Fund spot balance + cost basis, on-chain. */
  onChainTokensHeld: number | null;
  onChainCostBasisUsd: number | null;
  fetchedAt: number;
  errors: string[];
}

export interface TokenomicsApiResponse {
  data: LiveTokenData[];
  fetchedAt: number;
}

export interface DailyBuyback {
  date: string;    // YYYY-MM-DD UTC
  usd: number;
  tokens: number;  // 0 when not derivable
  txCount: number; // 0 when aggregated / not on-chain
}

export interface TokenBuybackData {
  tokenId: string;
  daily: DailyBuyback[];
  source: string;
  /** "onchain" = per-tx wallet data, "tracked" = DefiLlama adapter, "estimated" = proxy. */
  quality: "onchain" | "tracked" | "estimated";
  tokensDerivedFromPrice: boolean;
  fetchedAt: number;
  error?: string;
}

export interface BuybacksApiResponse {
  data: TokenBuybackData[];
  days: number;
  fetchedAt: number;
}

export interface Milestone {
  tokenId: string;
  date: string;          // YYYY-MM-DD
  title: string;
  detail: string;
  kind: "burn" | "policy" | "launch" | "governance" | "market";
  tokens?: number;
  usd?: number;
  sourceLabel: string;
  sourceUrl?: string;
  confidence: "verified" | "reported";
}

export interface ReportedTotal {
  tokenId: string;
  tokensRemoved: number | null;
  tokensRemovedLabel: string;
  usdSpent: number | null;
  usdSpentLabel: string;
  asOf: string;
  /** Last day (UTC) of buys already inside tokensRemoved. Tracked buys after it are added on top. */
  buysThrough?: string;
  sourceUrl?: string;
}

export interface AnalystNote {
  date: string;
  tokenId: string | "market";
  text: string;
  sourceLabel: string;
  sourceUrl: string;
}

// Trailing GAAP P/E, checked Dec 23 2026 on stockanalysis.com. Coinbase came off the list
// that day: it lost $702M over the last four quarters, so it has no P/E.
export const TRADFI_COMPS = [
  { label: "CME Group", ticker: "CME",  pe: 26 },
  { label: "Robinhood", ticker: "HOOD", pe: 35 },
] as const;

// ─── Token configs ─────────────────────────────────────────────

export const TOKEN_CONFIGS: TokenConfig[] = [
  {
    id: "hyperliquid",
    name: "Hyperliquid",
    ticker: "HYPE",
    color: "#4ade80",
    coinGeckoId: "hyperliquid",
    defiLlamaSlug: "hyperliquid",
    // HLP's 1% share of trading fees is already inside the perps and spot listings.
    defiLlamaDoubleCounted: ["Hyperliquid HLP"],
    totalSupply: 1_000_000_000,
    circulatingSupply: 222_445_714,
    policyBuybackRate: 0.99,
    policyNote:
      "About 99% of fees, after builder codes and deployer shares, go to the Assistance Fund, which buys HYPE on the spot book. The other 1% goes to HLP, Hyperliquid's liquidity vault. Since Aug 2026 the fund also gets about 90% of the yield on USDC held on Hyperliquid. A validator vote counted on Dec 24 2025 treats the fund's HYPE as burned.",
    buybackWallet: "0xfefefefefefefefefefefefefefefefefefefefe",
    explorerUrl: "https://hypurrscan.io/address/0xfefefefefefefefefefefefefefefefefefefefe",
    docsUrl: "https://hyperliquid.gitbook.io/hyperliquid-docs/trading/fees",
  },
  {
    id: "lighter",
    name: "Lighter",
    ticker: "LIT",
    color: "#facc15",
    coinGeckoId: "lighter",
    defiLlamaSlug: "lighter",
    defiLlamaFallbackSlug: "lighter-perps",
    // The LLP's liquidation fees are already inside the perps listings.
    defiLlamaDoubleCounted: ["Lighter LLP"],
    totalSupply: 1_000_000_000,
    circulatingSupply: 250_000_000,
    policyBuybackRate: null,
    policyNote:
      "Daily 24h TWAP buybacks from the protocol treasury (account 0) since Jan 2026. Since Jun 30 2026 buybacks are matched by burns, which may use undistributed LIT. The fee share is not published. The effective rate above is DefiLlama holders revenue ÷ fees.",
    buybackWallet: "Lighter treasury account 0",
    explorerUrl: "https://app.lighter.xyz/explorer/accounts/0",
    docsUrl: "https://tokenomist.ai/lighter/buyback",
  },
  {
    id: "aster",
    name: "Aster",
    ticker: "ASTER",
    color: "#e879f9",
    coinGeckoId: "aster-2",
    defiLlamaSlug: "aster",
    defiLlamaFallbackSlug: "aster-perps",
    totalSupply: 7_727_831_398,
    circulatingSupply: 2_704_071_066,
    policyBuybackRate: 0.99,
    policyNote:
      "Since Jun 17 2026: 99% of daily platform fees buy ASTER by TWAP on Aster Chain and go to veASTER stakers. An equal amount is burned from reserves (team allocation first). Supply target 8B → 3B. Before that: stage-based buy-and-burn (S1–S6).",
    buybackWallet: "0xa0edBaBcb48034e368de286b49F9603C7AfA1b60",
    explorerUrl: "https://www.asterburn.info/",
    docsUrl: "https://docs.asterdex.com/",
  },
  {
    id: "edgex",
    name: "edgeX",
    ticker: "EDGE",
    color: "#22d3ee",
    coinGeckoId: "edgex",
    defiLlamaSlug: "edgex",
    totalSupply: 1_000_000_000,
    circulatingSupply: 350_000_000,
    policyBuybackRate: null,
    policyNote:
      "Fees paid for daily buybacks and burns from April to Nov 12 2026. None has been found since, and no announcement about it. edgeX's token page says buybacks can be changed or stopped at any time. The share of fees was never published.",
    buybackWallet: "0x221e7fca09589ab2d7dc552ee72acf1a2ff10048",
    explorerUrl: "https://etherscan.io/token/0xb0076de78dc50581770bba1d211ddc0ad4f2a241?a=0x221e7fca09589ab2d7dc552ee72acf1a2ff10048",
    docsUrl: "https://pro.edgex.exchange/en-US/tokenomics",
  },
];

// ─── Documented totals (fallback / context next to live values) ─

export const REPORTED_TOTALS: ReportedTotal[] = [
  {
    tokenId: "hyperliquid",
    tokensRemoved: null,
    tokensRemovedLabel: "Live from the fund's spot balance",
    usdSpent: null,
    usdSpentLabel: "Live from the fund's cost basis",
    asOf: "live",
  },
  {
    tokenId: "lighter",
    tokensRemoved: 18_090_719,
    tokensRemovedLabel: "Burned Jul 10 (15,638,702) + Oct 12 (2,452,017, Q3 buybacks through Sep 30)",
    usdSpent: null,
    usdSpentLabel: "Live from DefiLlama",
    asOf: "2026-10-12",
    buysThrough: "2026-09-30",
    sourceUrl: "https://www.kucoin.com/news/flash/lighter-burns-2-45-million-lit-tokens-after-buybacks",
  },
  {
    tokenId: "aster",
    tokensRemoved: 272_168_602,
    tokensRemovedLabel: "Burn address balance on Dec 23 2026 (matches buys through Dec 13)",
    usdSpent: 211_000_000,
    usdSpentLabel: "S1–S6 reported spend through Mar 2026; DefiLlama tracks daily since Jan 20 2026",
    asOf: "2026-12-23",
    buysThrough: "2026-12-13",
    sourceUrl: "https://bscscan.com/token/0x000Ae314E2A2172a039B26378814C252734f556A?a=0x000000000000000000000000000000000000dEaD",
  },
  {
    tokenId: "edgex",
    tokensRemoved: 51_395_345,
    tokensRemovedLabel: "Burn address balance on Dec 23 2026 (last burn Nov 12)",
    usdSpent: null,
    usdSpentLabel: "Live from DefiLlama",
    asOf: "2026-12-23",
    buysThrough: "2026-11-12",
    sourceUrl: "https://etherscan.io/token/0xb0076de78dc50581770bba1d211ddc0ad4f2a241?a=0x000000000000000000000000000000000000dEaD",
  },
];

// ─── Milestones (dated, sourced events) ────────────────────────

export const MILESTONES: Milestone[] = [
  // Hyperliquid
  { tokenId: "hyperliquid", date: "2024-11-29", kind: "launch", title: "HYPE genesis", detail: "The token launches at 07:30 UTC.", sourceLabel: "Hyperliquid announcements, Nov 28 2024", sourceUrl: "https://t.me/hyperliquid_announcements/258", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2025-10-13", kind: "policy", title: "HIP-3 permissionless perps", detail: "Anyone staking 500K HYPE can deploy perp markets. Deployers can keep up to half of the fees.", sourceLabel: "Hyperliquid announcements, Oct 13 2025", sourceUrl: "https://t.me/hyperliquid_announcements/461", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2025-12-24", kind: "governance", title: "Fund holdings treated as burned", detail: "Validators with 85% of stake voted to treat all HYPE in the Assistance Fund (then ~37M, ~$920M) as permanently removed from supply. Result announced Jan 4 2026.", tokens: 37_000_000, usd: 920_000_000, sourceLabel: "Hyperliquid announcements, Jan 4 2026", sourceUrl: "https://t.me/hyperliquid_announcements/497", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-05-02", kind: "policy", title: "HIP-4 prediction markets", detail: "Outcome markets go live on mainnet as a limited first release. Open to any deployer from Aug 31.", sourceLabel: "Hyperliquid announcements, May 2 2026", sourceUrl: "https://t.me/hyperliquid_announcements/541", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-09-06", kind: "market", title: "New high $89.60", detail: "HYPE prints a new high. A 433,416 HYPE contributor unlock lands the same day. Surpassed on Sep 23.", sourceLabel: "CoinGecko", sourceUrl: "https://www.coingecko.com/en/coins/hyperliquid", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-09-23", kind: "market", title: "All-time high $97.96", detail: "Highest price so far. HYPE traded near $55 on Dec 5.", sourceLabel: "CoinGecko", sourceUrl: "https://www.coingecko.com/en/coins/hyperliquid", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-10-04", kind: "policy", title: "First USDC interest payment: $14.6M", detail: "Stablecoin issuers now pass on about 90% of the yield from USDC held on Hyperliquid, every 30 days. The fund got $15.9M on Nov 3 and $14.9M on Dec 3.", sourceLabel: "Hyperliquid docs", sourceUrl: "https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/aligned-quote-assets", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-11-06", kind: "policy", title: "Contributor payout: about 179,700 HYPE", detail: "Trackers had 9.92M scheduled. October's payout was 3.75M, sent on Oct 7. Read from the wallet whose sends match Tokenomist's contributor unlocks.", tokens: 179_700, sourceLabel: "Hyperliquid API / Tokenomist", sourceUrl: "https://tokenomist.ai/hyperliquid", confidence: "reported" },
  { tokenId: "hyperliquid", date: "2026-12-03", kind: "market", title: "Record fee day: $12.1M", detail: "BTC fell from $59,627 to $40,806 between Dec 3 and Dec 5. The old record was $9.9M on Oct 10 2025.", sourceLabel: "DefiLlama", sourceUrl: "https://defillama.com/protocol/hyperliquid", confidence: "verified" },
  { tokenId: "hyperliquid", date: "2026-12-06", kind: "policy", title: "Contributor payout: 60,000 HYPE", detail: "0.6% of the 9.92M scheduled.", tokens: 60_000, sourceLabel: "Tokenomist / Hyperliquid API", sourceUrl: "https://tokenomist.ai/hyperliquid", confidence: "reported" },
  { tokenId: "hyperliquid", date: "2027-01-06", kind: "policy", title: "Next contributor payout", detail: "9.92M HYPE is scheduled. The last four payouts were between 0.6% and 38% of schedule.", sourceLabel: "Tokenomist", sourceUrl: "https://tokenomist.ai/hyperliquid", confidence: "reported" },

  // Lighter
  { tokenId: "lighter", date: "2026-01-06", kind: "launch", title: "Buybacks begin", detail: "Treasury account 0 starts daily TWAP purchases. About 180K LIT (~$550K) bought in the first days.", tokens: 180_000, usd: 550_000, sourceLabel: "DL News, Jan 6 2026", sourceUrl: "https://www.dlnews.com/", confidence: "reported" },
  { tokenId: "lighter", date: "2026-06-30", kind: "policy", title: "Buybacks become burns", detail: "Lighter says buybacks will be used to burn LIT, starting after Q2. Burns may use undistributed LIT instead of the exact tokens bought. Staking rewards come from the ecosystem allocation.", sourceLabel: "Lighter on X, Jun 30 2026", sourceUrl: "https://x.com/Lighter_xyz/status/2072004429717307732", confidence: "verified" },
  { tokenId: "lighter", date: "2026-07-10", kind: "burn", title: "15,638,702 LIT burned", detail: "First revenue-funded supply cut. About 6.3% of circulating supply, ~$39M at $2.54. Offset by ~7.5M LIT/yr staking emissions.", tokens: 15_638_702, usd: 39_000_000, sourceLabel: "Yahoo Finance, Jul 10 2026", sourceUrl: "https://finance.yahoo.com/markets/crypto/articles/lighter-prepares-burn-15-5-210237423.html", confidence: "verified" },
  { tokenId: "lighter", date: "2026-08-31", kind: "market", title: "August: $39.5B volume, ~927.8K LIT bought", detail: "Open interest above $1B. Robinhood Wallet perps supply ~17% of daily volume.", tokens: 927_800, sourceLabel: "CoinMarketCap, Sep 4 2026", sourceUrl: "https://coinmarketcap.com/top-stories/6a9a51627b76555961509f91/", confidence: "reported" },
  { tokenId: "lighter", date: "2026-10-12", kind: "burn", title: "2,452,017 LIT burned", detail: "Second burn. Equals the cumulative programmatic buyback through Sep 30 2026 (Q3). USD spent not disclosed. Total burned to date: 18.09M LIT.", tokens: 2_452_017, sourceLabel: "KuCoin / Cointelegraph, Oct 12 2026", sourceUrl: "https://www.kucoin.com/news/flash/lighter-burns-2-45-million-lit-tokens-after-buybacks", confidence: "verified" },
  { tokenId: "lighter", date: "2026-10-21", kind: "policy", title: "CFTC applications planned", detail: "On its Q3 call Lighter planned to apply in November for CFTC licences as a designated contract market (DCM) and a derivatives clearing organization (DCO). No Lighter entry was on the CFTC's public lists on Dec 23, which does not rule out a filing.", sourceLabel: "CryptoTicker, Nov 2 2026", sourceUrl: "https://cryptoticker.io/en/lighter-lit-cftc-licence-application-november/", confidence: "reported" },
  { tokenId: "lighter", date: "2026-11-16", kind: "market", title: "Withdrawals paused after an API key leak", detail: "About $10.4M USDC was withdrawn using one trader's leaked API key, per CoinDesk. Other researchers put it at $15.5M. Lighter reopened withdrawals the same day and returned about $5M to that trader. It has not said who bears the rest of the loss.", sourceLabel: "The Block, Nov 17 2026", sourceUrl: "https://www.theblock.co/news/defi/2026-11-17-lighter-reopens-withdrawals-after-traders-api-key-leak-returns-about-5-million-in-usdc-442113", confidence: "reported" },
  { tokenId: "lighter", date: "2026-12-30", kind: "policy", title: "Team and investor unlock: Dec 30 or Jan 28", detail: "Lighter's terms are a one-year lock from launch, then three years of even releases: 26% of supply to the team, 24% to investors, about 3.3M LIT a week. No date from Lighter was found. Coinglass and Tokenomist start it on Dec 30. DefiLlama and Tokenomics.com start it on Jan 28.", sourceLabel: "Lighter on X, Dec 30 2025", sourceUrl: "https://x.com/Lighter_xyz/status/2005862687331303804", confidence: "reported" },

  // Aster
  { tokenId: "aster", date: "2025-12-05", kind: "burn", title: "S3 burn: 77,860,328 ASTER", detail: "Half of the 155.7M S3 buyback burned to the dead address (tx 0xfda509…). The other half locked for airdrops.", tokens: 77_860_328, usd: 89_800_000, sourceLabel: "asterburn.info / BscScan", sourceUrl: "https://www.asterburn.info/", confidence: "verified" },
  { tokenId: "aster", date: "2026-02-04", kind: "policy", title: "Stage 6: up to 80% of fees", detail: "40% of daily fees auto-buy ASTER each day; the rest is discretionary.", sourceLabel: "Aster on X, Feb 3 2026", sourceUrl: "https://x.com/Aster_DEX/status/2018625536218820735", confidence: "verified" },
  { tokenId: "aster", date: "2026-02-05", kind: "burn", title: "S4+S5 burn: 98,400,345 ASTER", detail: "100% of stage 4 and 5 buybacks burned at 13:00 UTC.", tokens: 98_400_345, usd: 22_000_000, sourceLabel: "asterburn.info", sourceUrl: "https://www.asterburn.info/", confidence: "verified" },
  { tokenId: "aster", date: "2026-06-17", kind: "policy", title: "99% of fees → buybacks, matching reserve burn", detail: "Bought ASTER goes to veASTER stakers by lock weight. An equal amount burns from reserves (team first). Supply target 8B → 3B. Price +12% on the day.", sourceLabel: "KuCoin / Aster, Jun 17 2026", sourceUrl: "https://www.kucoin.com/news/flash/aster-announces-198-buyback-and-burn-update-aster-token-rises-12", confidence: "verified" },
  { tokenId: "aster", date: "2026-08-10", kind: "burn", title: "Cumulative burn reaches 188.87M ASTER", detail: "Jul 27–Aug 10: 2,851,653 ASTER bought for stakers and 2,851,653 burned from team allocation. 11.09M burned since Jun 17.", tokens: 188_867_110, sourceLabel: "Aster on X, Aug 10 2026", sourceUrl: "https://x.com/Aster_DEX/status/2086807491170717917", confidence: "verified" },
  { tokenId: "aster", date: "2026-09-01", kind: "policy", title: "Team unlock pushed back a year", detail: "400M ASTER (5% of the original supply) was due to start unlocking on Sep 17 2026. It now stays locked until Sep 17 2027.", sourceLabel: "Aster on X, Sep 1 2026", sourceUrl: "https://x.com/Aster_DEX/status/2094696765257859532", confidence: "verified" },
  { tokenId: "aster", date: "2026-11-02", kind: "burn", title: "Oct 19–Nov 2: 2,604,529.88 ASTER bought, equal burn", detail: "99% of daily fees bought ASTER for veASTER stakers; a matching amount burned from the team allocation.", tokens: 2_604_530, sourceLabel: "Aster_lulu on X, Nov 3 2026", sourceUrl: "https://x.com/Aster_lulu/status/2117574564515627036", confidence: "reported" },
  { tokenId: "aster", date: "2026-11-04", kind: "policy", title: "Stage 6 airdrop: 63.38M ASTER", detail: "Claims ran from Nov 4 to Dec 4 2026. The amount left unclaimed has not been published.", tokens: 63_380_000, sourceLabel: "MEXC, Nov 5 2026", sourceUrl: "https://blog.mexc.com/crypto-knowledge/aster-airdrop-stage-6-claim/", confidence: "reported" },
  { tokenId: "aster", date: "2026-12-08", kind: "burn", title: "Stage 6 burn: 43,930,619 ASTER", detail: "Everything bought back in Stage 6, separate from the burns every two weeks.", tokens: 43_930_619, sourceLabel: "Aster on X, Dec 8 2026", sourceUrl: "https://x.com/Aster_DEX/status/2130273946956374125", confidence: "verified" },
  { tokenId: "aster", date: "2026-12-14", kind: "burn", title: "Nov 30–Dec 14: 7,170,510 ASTER bought, equal burn", detail: "The two rounds before it were 3,483,088 and 4,890,795. Aster's burn address held 272.2M ASTER on Dec 23.", tokens: 7_170_510, sourceLabel: "Aster on X, Dec 14 2026", sourceUrl: "https://x.com/Aster_DEX/status/2132392289993728245", confidence: "verified" },

  // edgeX
  { tokenId: "edgex", date: "2026-03-31", kind: "launch", title: "EDGE TGE", detail: "Liquidity partners agreed to a one-year lock. Their lock contracts held 140.8M EDGE (14% of supply) on Dec 23, read on Ethereum.", sourceLabel: "edgeX tokenomics", sourceUrl: "https://pro.edgex.exchange/en-US/tokenomics", confidence: "verified" },
  { tokenId: "edgex", date: "2026-04-03", kind: "burn", title: "First burn: 2,528,371 EDGE", detail: "Buybacks from fees started on Apr 2. Burns then ran about once a day until Nov 12.", tokens: 2_528_371, sourceLabel: "Etherscan", sourceUrl: "https://etherscan.io/tx/0xeb31ef670a4b1424c67ae6e2528ba807b9dc095a379c8ec5bf5a213bd9e777b4", confidence: "verified" },
  { tokenId: "edgex", date: "2026-06-02", kind: "launch", title: "edgeX V2", detail: "New matching architecture, 40+ pairs including US stocks and commodities. V2 API (Jun 17) requires a 1,000 EDGE stake. EDGE fell ~70% the same day; edgeX blamed external manipulation and launched a compensation program.", sourceLabel: "CoinMarketCap / Cointelegraph", sourceUrl: "https://cointelegraph.com/news/edgex-blames-external-party-for-token-crash-as-zachxbt-points-to-insider-manipulation", confidence: "reported" },
  { tokenId: "edgex", date: "2026-09-16", kind: "launch", title: "150+ perp markets on Arc Network", detail: "edgeX said on Sep 14 that traders funding from Arc could use them from Arc's mainnet launch on Sep 16.", sourceLabel: "edgeX, Sep 14 2026", sourceUrl: "https://pro.edgex.exchange/en-US/news/article/edgex-arc-mainnet-perpetual-markets", confidence: "verified" },
  { tokenId: "edgex", date: "2026-10-22", kind: "market", title: "4th perp DEX by 30-day volume", detail: "$23.8B of the $634B traded on perp DEXs over 30 days. The top five held 56.3%. By Dec 23 it was fifth, behind Variational.", usd: 23_800_000_000, sourceLabel: "TokenPost, Oct 22 2026", sourceUrl: "https://www.tokenpost.com/news/investing/38304", confidence: "reported" },
  { tokenId: "edgex", date: "2026-11-12", kind: "burn", title: "Last buyback and burn", detail: "41,987 EDGE at 12:00 UTC. The burn address has held 51,395,345 EDGE (5.1% of supply) since then. No announcement of a pause was found.", tokens: 41_987, sourceLabel: "Etherscan", sourceUrl: "https://etherscan.io/tx/0xfe95e57f1cb6fa988aca1eccc5cc1a56c1b55d1d6afcf5d345aa1bd45de33f9d", confidence: "verified" },
  { tokenId: "edgex", date: "2027-03-31", kind: "policy", title: "140.8M EDGE unlocks in one day", detail: "The liquidity partners' lock contracts all release on this date. Two more allocations of 50M each (ecosystem, foundation) also end a one-year lock around then and vest over the next two years.", tokens: 140_821_446, sourceLabel: "Lock contract on Etherscan", sourceUrl: "https://etherscan.io/address/0xb40022e0d472412abbd67b89df106c2f26d39d9f", confidence: "verified" },
  { tokenId: "edgex", date: "2027-04-01", kind: "policy", title: "Second half of June-crash compensation", detail: "Due in EDGE in the first week of April, priced at the seven-day average. The total owed has not been published.", sourceLabel: "crypto.news, Jun 8 2026", sourceUrl: "https://crypto.news/edgex-pays-half-of-june-2-losses-now-delays-rest-until-april-2027/", confidence: "reported" },
];

// ─── Analyst notes (hand-written, dated; refresh weekly) ───────
// Keep these short and factual. Every note names its source.

export const ANALYST_NOTES_UPDATED = "2026-12-23";

export const ANALYST_NOTES: AnalystNote[] = [
  { date: "2026-12-23", tokenId: "market", text: "Perp DEXs traded $712B over the last 30 days. Hyperliquid had 42% of it, Lighter 10%, Variational 10%, Aster 8% and edgeX 3%, which puts edgeX fifth. An earlier version of this note said DEXs took 56% of all perp volume. That was the top five DEXs' share of DEX volume.", sourceLabel: "DefiLlama", sourceUrl: "https://defillama.com/perps" },
  { date: "2026-12-23", tokenId: "market", text: "BTC fell from $59,627 to $40,806 on Hyperliquid between Dec 3 and 5. Perp DEXs traded $59.9B on Dec 3, their busiest day of the last 30. Those three days made 25% of Hyperliquid's 30-day fees, 30% of Lighter's, 19% of Aster's and 44% of edgeX's. They drop out of the 30-day window by Jan 5. Using only the last 7 days of buybacks, HYPE's P/E is about 18 and LIT's about 15.", sourceLabel: "arb.sh / DefiLlama", sourceUrl: "https://arb.sh/stats" },
  { date: "2026-12-23", tokenId: "hyperliquid", text: "30-day fees are $115.9M, up from $95.1M in the 30 days to Nov 8. DefiLlama's buyback figure is $88.5M, up from $75.3M. HYPE is $66, up 5% in 30 days and about a third below its Sep 23 high of $97.96. The fund holds 50.5M HYPE that cost $1.54B, read on-chain.", sourceLabel: "Hyperliquid API / DefiLlama", sourceUrl: "https://hypurrscan.io/address/0xfefefefefefefefefefefefefefefefefefefefe" },
  { date: "2026-12-23", tokenId: "hyperliquid", text: "DefiLlama's buyback figure now includes USDC yield. Since late August, stablecoin issuers pass on about 90% of the yield from USDC held on Hyperliquid. The fund got $45.4M from it between Oct 4 and Dec 3. DefiLlama spreads that yield over the month and also counts burned priority fees, so its figure can run ahead of real purchases. For Dec 16 to 22 it shows $16.7M, while the fund bought $11.8M of HYPE.", sourceLabel: "Hyperliquid docs", sourceUrl: "https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/aligned-quote-assets" },
  { date: "2026-12-23", tokenId: "hyperliquid", text: "The Dec 6 payout to core contributors was 60,000 HYPE, against 9.92M on Tokenomist's schedule. November's was about 179,700 and October's 3.75M. The next date is Jan 6, also 9.92M on the schedule. The last two payouts were taken out of staking 8 to 9 days before they were paid, so the size of the next one should show on-chain around Dec 29.", sourceLabel: "Tokenomist", sourceUrl: "https://tokenomist.ai/hyperliquid" },
  { date: "2026-12-23", tokenId: "hyperliquid", text: "HIP-3 markets (stocks, commodities, third-party perps) were about a third of Hyperliquid volume in the week to Dec 21, added up from daily candles, down from 44% in early November. Not all of their fees reach the fund, because deployers can keep up to half and markets in growth mode charge a tenth of the normal rate. An earlier version of this note said they did. Kinetiq's Elysium L2, with HYPE as gas, went live on Nov 9.", sourceLabel: "Hyperliquid docs", sourceUrl: "https://hyperliquid.gitbook.io/hyperliquid-docs/trading/fees" },
  { date: "2026-12-23", tokenId: "lighter", text: "Lighter bought $5.0M of LIT from Dec 1 to 22, after $3.7M in all of November. $3.2M of the $5.0M came on Dec 4 to 8, with no explanation found. That is a large part of why the 30-day P/E is 8x. LIT is $2.18, down 8% in 30 days. Before Dec 23 this page showed fees about 24% too high, because DefiLlama counts liquidation fees twice.", sourceLabel: "DefiLlama", sourceUrl: "https://defillama.com/protocol/lighter" },
  { date: "2026-12-23", tokenId: "lighter", text: "Team and investor LIT starts to unlock on Dec 30 or Jan 28. Lighter's terms are a one-year lock from its Dec 30 2025 launch, then three years of even releases, and no date from Lighter was found. Coinglass and Tokenomist use Dec 30. DefiLlama and Tokenomics.com use Jan 28. At about 3.3M LIT a week, 30 days of unlocks is about 14M LIT, roughly five times the 2.6M bought back in the last 30 days.", sourceLabel: "Coinglass", sourceUrl: "https://www.coinglass.com/currencies/LIT/vesting" },
  { date: "2026-12-23", tokenId: "lighter", text: "Lighter planned to apply for CFTC licences in November. No Lighter entry was on the CFTC's public lists on Dec 23, which does not rule out a filing. No LIT has been burned since Oct 12, and the burn address still holds 18.09M. Lighter has not given a date for the Q4 burn.", sourceLabel: "CFTC pending list", sourceUrl: "https://www.cftc.gov/IndustryOversight/IndustryFilings/TradingOrganizations?Status=Pending&Show_All=1" },
  { date: "2026-12-23", tokenId: "aster", text: "Aster's P/E reads high here. DefiLlama counts what one public wallet buys: 10.8M ASTER from Oct 19 to Dec 13. Posts on X for the same four rounds, three by Aster and one by a community account, add up to 18.1M. That is worth about 100% of fees at daily prices, which fits Aster's 99% policy. At that rate the P/E is about 15.", sourceLabel: "Aster on X, Dec 14 2026", sourceUrl: "https://x.com/Aster_DEX/status/2132392289993728245" },
  { date: "2026-12-23", tokenId: "aster", text: "30-day fees are $5.5M, up from $3.9M in the 30 days to Nov 8. ASTER fell 22% to $0.40. On Dec 8 Aster burned the 43.9M ASTER it bought in Stage 6, so 272.2M of the original 8B is gone. Aster has posted a total every two weeks, so the next would be around Dec 28. No date is announced.", sourceLabel: "Aster on X, Dec 8 2026", sourceUrl: "https://x.com/Aster_DEX/status/2130273946956374125" },
  { date: "2026-12-23", tokenId: "edgex", text: "edgeX's buyback contract has received no EDGE since Nov 12, and nothing has been burned since. The burn address holds 51.4M EDGE, 5.1% of supply. No announcement about it was found. edgeX's token page says buybacks can be changed or stopped at any time. With no buybacks, EDGE has no P/E on this page.", sourceLabel: "Etherscan", sourceUrl: "https://etherscan.io/token/0xb0076de78dc50581770bba1d211ddc0ad4f2a241?a=0x000000000000000000000000000000000000dEaD" },
  { date: "2026-12-23", tokenId: "edgex", text: "30-day fees are $2.9M, up from $1.9M in the 30 days to Nov 8, and $1.2M of that came on Dec 3 to 5. The other 27 days averaged $60K a day, against $65K a day in the 30 days to Nov 8. EDGE is $0.23, up 26% in a week and down 10% in 30 days. It was near $0.15 on Dec 6.", sourceLabel: "DefiLlama / CoinGecko", sourceUrl: "https://defillama.com/protocol/edgex" },
  { date: "2026-12-23", tokenId: "edgex", text: "On Mar 31 2027, 140.8M EDGE held for liquidity partners unlocks in one day, read from the lock contracts on Ethereum. That is 14% of supply. They are part of the airdrop allocation, so CoinGecko's 350M circulating figure probably counts them already; the unlock lets the holders sell. Two more allocations (5% each) start vesting the same day, and half of the June-crash compensation is due in EDGE in the first week of April.", sourceLabel: "Lock contract on Etherscan", sourceUrl: "https://etherscan.io/address/0xb40022e0d472412abbd67b89df106c2f26d39d9f" },
];

// ─── Valuation helpers ─────────────────────────────────────────

/** P/E on buyback earnings: market cap ÷ annualized holders revenue. */
export function calcPE(marketCap: number, annualizedBuybacks: number): number {
  if (annualizedBuybacks <= 0) return Infinity;
  return marketCap / annualizedBuybacks;
}

export function annualize30d(v: number | null): number | null {
  return v === null ? null : v * (365 / 30);
}

/** Buyback yield = annualized buybacks ÷ market cap (the inverse of P/E). */
export function calcBuybackYield(marketCap: number | null, annualizedBuybacks: number | null): number | null {
  if (!marketCap || annualizedBuybacks === null) return null;
  return annualizedBuybacks / marketCap;
}

/** Effective rate = buybacks ÷ fees over the same window. */
export function calcEffectiveRate(buyback30d: number | null, fees30d: number | null): number | null {
  if (buyback30d === null || !fees30d) return null;
  return Math.min(1, buyback30d / fees30d);
}

// ─── Period helpers ─────────────────────────────────────────────

export function periodKey(dateStr: string, g: TimeGranularity): string {
  const d = new Date(dateStr + "T00:00:00Z");
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  if (g === "daily") return dateStr;
  if (g === "weekly") {
    // ISO-8601 week, Monday start.
    const t = new Date(Date.UTC(y, d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const wk = Math.ceil(((t.getTime() - yStart.getTime()) / 86_400_000 + 1) / 7);
    return `${t.getUTCFullYear()}-W${String(wk).padStart(2, "0")}`;
  }
  if (g === "monthly") return `${y}-${m}`;
  if (g === "quarterly") return `${y}-Q${Math.ceil((d.getUTCMonth() + 1) / 3)}`;
  return `${y}`;
}

export function aggregateDaily(
  daily: DailyBuyback[],
  g: TimeGranularity,
): { period: string; usd: number; tokens: number; txCount: number; days: number }[] {
  const map = new Map<string, { usd: number; tokens: number; txCount: number; days: number }>();
  for (const d of daily) {
    const k = periodKey(d.date, g);
    const cur = map.get(k) ?? { usd: 0, tokens: 0, txCount: 0, days: 0 };
    map.set(k, { usd: cur.usd + d.usd, tokens: cur.tokens + d.tokens, txCount: cur.txCount + d.txCount, days: cur.days + 1 });
  }
  return [...map.entries()].map(([period, v]) => ({ period, ...v })).sort((a, b) => a.period.localeCompare(b.period));
}

export function sumWindow(daily: DailyBuyback[], days: number, field: "usd" | "tokens" = "usd"): number {
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  return daily.filter((d) => d.date >= cutoff).reduce((s, d) => s + d[field], 0);
}

// ─── Formatters ────────────────────────────────────────────────

export function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function fmtTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toFixed(0);
}

export function fmtPrice(p: number): string {
  if (p >= 100) return `$${p.toFixed(1)}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

export function fmtPct(n: number, digits = 1, signed = false): string {
  const s = signed && n > 0 ? "+" : "";
  return `${s}${n.toFixed(digits)}%`;
}

// ─── Auto-commentary ───────────────────────────────────────────
// Deterministic sentences computed from live numbers, so the commentary
// is never older than the data. Tone: short, plain, no adjectives.

export interface TokenSnapshot {
  id: string;
  name: string;
  ticker: string;
  price: number | null;
  ch7d: number | null;
  ch30d: number | null;
  athChangePct: number | null;
  marketCap: number | null;
  fdv: number | null;
  fees30d: number | null;
  buyback7d: number | null;
  buyback30d: number | null;
  pe: number | null;
  buybackYield: number | null;
  effectiveRate: number | null;
}

export interface Insight {
  tokenId: string | "market";
  tone: "up" | "down" | "flat" | "note";
  text: string;
}

export function generateInsights(rows: TokenSnapshot[]): Insight[] {
  const out: Insight[] = [];
  const withPE = rows.filter((r) => r.pe !== null && isFinite(r.pe!));
  const totalBB30 = rows.reduce((s, r) => s + (r.buyback30d ?? 0), 0);
  const totalFees30 = rows.reduce((s, r) => s + (r.fees30d ?? 0), 0);

  if (totalBB30 > 0) {
    const leader = [...rows].sort((a, b) => (b.buyback30d ?? 0) - (a.buyback30d ?? 0))[0];
    const share = ((leader.buyback30d ?? 0) / totalBB30) * 100;
    out.push({
      tokenId: "market",
      tone: "note",
      text: `The four protocols bought back ${fmtCompact(totalBB30)} of their own tokens in the last 30 days on ${fmtCompact(totalFees30)} of fees. ${leader.ticker} accounts for ${share.toFixed(0)}% of that.`,
    });
  }

  if (withPE.length >= 2) {
    const sorted = [...withPE].sort((a, b) => a.pe! - b.pe!);
    const cheap = sorted[0];
    const rich = sorted[sorted.length - 1];
    // DefiLlama counts one Aster wallet, about 60% of the buys Aster reports.
    const caveat = rich.id === "aster" ? " ASTER's figure reads high, because DefiLlama counts only part of its buybacks." : "";
    out.push({
      tokenId: "market",
      tone: "note",
      text: `${cheap.ticker} is the cheapest on buyback earnings at ${cheap.pe!.toFixed(1)}x. ${rich.ticker} is the most expensive at ${rich.pe!.toFixed(1)}x.${caveat} ${TRADFI_COMPS.map((c) => `${c.label} trades near ${c.pe}x`).join(" and ")}.`,
    });
  }

  for (const r of rows) {
    // Pace: 7-day daily average vs 30-day daily average.
    if (r.buyback7d !== null && r.buyback30d !== null && r.buyback30d > 0) {
      const pace = (r.buyback7d / 7) / (r.buyback30d / 30) - 1;
      const pct = Math.abs(pace * 100);
      if (pct >= 15) {
        out.push({
          tokenId: r.id,
          tone: pace > 0 ? "up" : "down",
          text: `${r.ticker} buybacks are ${pace > 0 ? "running" : "trailing"} the 30-day pace by ${pct.toFixed(0)}%. Last 7 days: ${fmtCompact(r.buyback7d)}, about ${fmtCompact(r.buyback7d / 7)} per day.`,
        });
      } else {
        out.push({
          tokenId: r.id,
          tone: "flat",
          text: `${r.ticker} buybacks are steady at about ${fmtCompact(r.buyback30d / 30)} per day.`,
        });
      }
    }

    // Price vs buybacks divergence.
    if (r.ch7d !== null && r.buyback7d !== null && r.buyback30d !== null && r.buyback30d > 0) {
      const pace = (r.buyback7d / 7) / (r.buyback30d / 30) - 1;
      if (r.ch7d >= 10 && pace <= -0.1) {
        out.push({ tokenId: r.id, tone: "note", text: `${r.ticker} price is up ${r.ch7d.toFixed(0)}% this week while buyback pace slowed. Price is running ahead of fee flow.` });
      } else if (r.ch7d <= -10 && pace >= 0.1) {
        out.push({ tokenId: r.id, tone: "note", text: `${r.ticker} price fell ${Math.abs(r.ch7d).toFixed(0)}% this week while buybacks accelerated. Each fee dollar now removes more tokens.` });
      }
    }

    // Yield and effective rate.
    if (r.buybackYield !== null && r.effectiveRate !== null) {
      out.push({
        tokenId: r.id,
        tone: "note",
        text: `${r.ticker} returns ${(r.buybackYield * 100).toFixed(1)}% of market cap per year through buybacks. ${(r.effectiveRate * 100).toFixed(0)}% of 30-day fees went to buybacks.`,
      });
    }

    // ATH proximity.
    if (r.athChangePct !== null && r.athChangePct > -15) {
      out.push({ tokenId: r.id, tone: "up", text: `${r.ticker} is within ${Math.abs(r.athChangePct).toFixed(0)}% of its all-time high.` });
    }
  }

  return out;
}
