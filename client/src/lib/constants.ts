export const TIME_RANGES = [
  { label: "1H", value: "1h" },
  { label: "24H", value: "24h" },
  { label: "7D", value: "7d" },
  { label: "1M", value: "1m" },
  { label: "1Y", value: "1y" },
  { label: "ALL", value: "all" },
];

export const ZERION_API_URL = "https://app.zerion.io/api/v1";

export const CHAIN_COLORS: Record<string, string> = {
  ethereum: "#627EEA",
  polygon: "#8247E5",
  arbitrum: "#28A0F0",
  optimism: "#FF0420",
  base: "#0052FF",
  avalanche: "#E84142",
  binance: "#F3BA2F",
  fantom: "#1969FF",
  zksync: "#4E529A",
  default: "#718096"
};

export const CHAIN_NAMES: Record<string, string> = {
  ethereum: "Ethereum",
  polygon: "Polygon",
  arbitrum: "Arbitrum",
  optimism: "Optimism",
  base: "Base",
  avalanche: "Avalanche",
  binance: "BNB Chain",
  fantom: "Fantom",
  zksync: "zkSync",
};
