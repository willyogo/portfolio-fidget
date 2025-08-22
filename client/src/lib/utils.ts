import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Function to format address for display (0x1234...5678)
export function formatAddress(address: string): string {
  if (!address) return "";
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
}

// Function to format currency values
export function formatCurrency(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

// Function to format percentage values
export function formatPercentage(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero'
  }).format(value / 100);
}

// Function to format token amounts (e.g. 3.24 ETH)
export function formatTokenAmount(amount: number, symbol: string): string {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  }).format(amount);
  
  return `${formattedAmount} ${symbol}`;
}

// Function to check if a string is a valid Ethereum address
export function isValidEthereumAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// Function to generate a color from a chain name
export function getChainColor(chainId: string, defaultColor = "#718096"): string {
  // Hash the chain ID to a predictable color value
  let hash = 0;
  for (let i = 0; i < chainId.length; i++) {
    hash = chainId.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const colors = [
    "#3b82f6", // blue
    "#8b5cf6", // violet
    "#10b981", // emerald
    "#f59e0b", // amber
    "#ef4444", // red
    "#06b6d4", // cyan
    "#ec4899", // pink
  ];
  
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

// Generate chart gradients
export function createChartGradient(
  ctx: CanvasRenderingContext2D, 
  color: string, 
  isDark: boolean
): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, isDark ? `${color}50` : `${color}40`);
  gradient.addColorStop(1, isDark ? `${color}00` : `${color}00`);
  return gradient;
}
