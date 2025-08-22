import { useState, useEffect } from "react";
import { formatCurrency, formatPercentage } from "@/lib/utils";
import PortfolioChart from "@/components/portfolio-chart";
import FarcasterProfile from "@/components/farcaster-profile";
import { useQuery } from "@tanstack/react-query";
import { ZerionHistoricalValue } from "@/lib/zerion";

interface PortfolioSummaryProps {
  totalValue: number;
  change24h: number;
  addresses: string[];
  farcasterProfile?: {
    username: string;
    displayName: string;
    avatar: string;
    fid: number;
    isVerified: boolean;
  } | null;
}

export default function PortfolioSummary({
  totalValue,
  change24h,
  addresses,
  farcasterProfile,
}: PortfolioSummaryProps) {
  const [timeRange, setTimeRange] = useState("1h");
  const [percentChange, setPercentChange] = useState(change24h);
  const [refreshKey, setRefreshKey] = useState(0);
  
  // Create a comma-separated string of all addresses for API calls
  const addressesString = addresses.join(',');
  
  // Function to refresh the portfolio data
  const handleRefresh = () => {
    setRefreshKey(prevKey => prevKey + 1);
  };
  
  // Fetch historical data to calculate actual percentage change
  const { data: historicalData } = useQuery<ZerionHistoricalValue[]>({
    queryKey: [`/api/historical/${addressesString}/${timeRange}`, refreshKey],
    enabled: addresses.length > 0 && !!timeRange,
  });
  
  // Calculate percentage change and optionally absolute change value
  useEffect(() => {
    if (historicalData && historicalData.length > 1) {
      const firstValue = historicalData[0].value;
      const lastValue = historicalData[historicalData.length - 1].value;
      
      if (firstValue > 0) {
        const calculatedChange = ((lastValue - firstValue) / firstValue) * 100;
        setPercentChange(calculatedChange);
      }
    }
  }, [historicalData, timeRange]);
  
  const isPositive = percentChange > 0;
  const isNegative = percentChange < 0;
  const absoluteChange = totalValue * (percentChange / 100);

  return (
    <div className="mb-2">
      <div className="pb-2">
        <div className="flex flex-col space-y-6">
          {/* User profile and portfolio value */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex-1">
              <FarcasterProfile 
                address={addressesString} 
                onRefresh={handleRefresh}
                farcasterProfile={farcasterProfile}
              />
              
              <div className="mt-4 pl-1">
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold font-mono">
                    {formatCurrency(totalValue)}
                  </div>
                  <div
                    className={`flex items-center ${
                      isPositive
                        ? "text-emerald-500"
                        : isNegative
                        ? "text-rose-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {isPositive && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    {isNegative && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12 13a1 1 0 100 2h5a1 1 0 001-1v-5a1 1 0 10-2 0v2.586l-4.293-4.293a1 1 0 00-1.414 0L8 9.586l-4.293-4.293a1 1 0 00-1.414 1.414l5 5a1 1 0 001.414 0L11 9.414 14.586 13H12z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    <span className="text-sm font-medium mr-1">
                      {formatPercentage(percentChange)}
                    </span>
                    <span className="text-sm">
                      ({isPositive ? "+" : ""}{formatCurrency(absoluteChange)})
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Time range selector */}
            <div className="flex items-center bg-primary/5 rounded-lg p-1 self-start">
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "1h" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("1h")}
              >
                1H
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "24h" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("24h")}
              >
                1D
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "7d" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("7d")}
              >
                1W
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "1m" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("1m")}
              >
                1M
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "1y" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("1y")}
              >
                1Y
              </button>
              <button 
                className={`px-3 py-1 text-xs font-medium rounded-md ${timeRange === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-primary/10"}`}
                onClick={() => setTimeRange("all")}
              >
                Max
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="pb-2">
        <PortfolioChart address={addressesString} timeRange={timeRange} />
      </div>
    </div>
  );
}
