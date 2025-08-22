import { useState } from "react";
import { formatCurrency, formatPercentage, formatTokenAmount } from "@/lib/utils";
import { ZerionAsset } from "@/lib/zerion";
import { CHAIN_COLORS, CHAIN_NAMES } from "@/lib/constants";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AssetItemProps {
  asset: ZerionAsset;
}

export default function AssetItem({ asset }: AssetItemProps) {
  const [expanded, setExpanded] = useState(false);

  const implementations = asset.attributes.implementations || {};
  
  // Filter chains that have non-zero balances and sort by value (highest first)
  const chainsWithBalances = Object.entries(implementations)
    .filter(([_, impl]) => {
      const balance = parseFloat(impl.balance);
      return balance > 0;
    })
    .sort(([_, implA], [__, implB]) => {
      const balanceA = parseFloat(implA.balance) * (implA.price?.value || 0);
      const balanceB = parseFloat(implB.balance) * (implB.price?.value || 0);
      return balanceB - balanceA; // Sort by value descending
    })
    .map(([chain]) => chain);
  
  // Calculate total asset value and balance across all chains
  let totalValue = 0;
  let totalTokens = 0;
  
  Object.entries(implementations).forEach(([_, impl]) => {
    const balance = parseFloat(impl.balance);
    const price = impl.price?.value || 0;
    totalValue += balance * price;
    totalTokens += balance;
  });
  
  // Get 24h price change
  const priceChange = asset.attributes.price?.relative_change_24h || 0;
  const isPositive = priceChange > 0;
  const isNegative = priceChange < 0;
  
  // Format values
  const formattedValue = formatCurrency(totalValue);
  const formattedChange = formatPercentage(priceChange);
  
  // Get asset symbol and icon
  const symbol = asset.attributes.symbol || "??";
  const name = asset.attributes.name || "Unknown Asset";
  const iconUrl = asset.attributes.icon?.url;
  
  // Get display name for the asset (first two characters of symbol)
  const displaySymbol = symbol.slice(0, 2).toUpperCase();
  
  // Generate a color based on the asset symbol if no icon
  const symbolColor = `hsl(${symbol.charCodeAt(0) * 10 % 360}, 70%, 50%)`;

  return (
    <div className="px-6 py-4 hover:bg-muted/30 transition-colors">
      <Button 
        variant="ghost" 
        className="w-full p-0 h-auto justify-start hover:bg-transparent"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center space-x-3">
            {iconUrl ? (
              <img 
                src={iconUrl} 
                alt={symbol} 
                className="w-10 h-10 rounded-full" 
              />
            ) : (
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: symbolColor }}
              >
                {displaySymbol}
              </div>
            )}
            <div>
              <h4 className="font-medium text-left">
                {name}
                {symbol && <span className="ml-2 text-muted-foreground text-sm">{symbol}</span>}
              </h4>
              <div className="flex items-center text-xs text-muted-foreground">
                <span>{chainsWithBalances.length > 1 ? "Various Chains" : (CHAIN_NAMES[chainsWithBalances[0]] || chainsWithBalances[0])}</span>
                {chainsWithBalances.length > 1 && (
                  <div className="inline-flex ml-2 space-x-1">
                    {chainsWithBalances.slice(0, 3).map((chain) => (
                      <span 
                        key={chain}
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: CHAIN_COLORS[chain] || CHAIN_COLORS.default }}
                      />
                    ))}
                    {chainsWithBalances.length > 3 && <span className="text-xs">+{chainsWithBalances.length - 3}</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="text-right flex items-center">
            <div>
              <div className="font-medium font-mono">{formattedValue}</div>
              <div 
                className={`text-xs flex items-center justify-end ${
                  isPositive 
                    ? "text-emerald-500" 
                    : isNegative 
                    ? "text-rose-500" 
                    : "text-muted-foreground"
                }`}
              >
                {isPositive && (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                  </svg>
                )}
                {isNegative && (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12 13a1 1 0 100 2h5a1 1 0 001-1v-5a1 1 0 10-2 0v2.586l-4.293-4.293a1 1 0 00-1.414 0L8 9.586l-4.293-4.293a1 1 0 00-1.414 1.414l5 5a1 1 0 001.414 0L11 9.414 14.586 13H12z" clipRule="evenodd" />
                  </svg>
                )}
                <span>{formattedChange}</span>
              </div>
            </div>
            <div className="ml-2">
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          </div>
        </div>
      </Button>
      
      {/* Expanded chain details */}
      {expanded && chainsWithBalances.length > 0 && (
        <div className="mt-3 pl-12 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          {chainsWithBalances.map((chain) => {
            const impl = implementations[chain];
            const balance = parseFloat(impl.balance);
            const chainName = CHAIN_NAMES[chain] || chain;
            const chainColor = CHAIN_COLORS[chain] || CHAIN_COLORS.default;
            
            // Calculate value for this implementation
            const implPrice = impl.price?.value || 0;
            const implValue = balance * implPrice;
            const percentage = totalValue > 0 ? (implValue / totalValue) * 100 : 0;
            
            return (
              <div key={chain} className="flex justify-between bg-muted/50 rounded px-3 py-2">
                <div className="flex items-center">
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: chainColor }}
                  />
                  <span>{chainName}</span>
                </div>
                <div className="text-right">
                  <div className="font-mono">{formatTokenAmount(balance, symbol)}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatCurrency(implValue)} ({percentage.toFixed(1)}%)
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
