import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ZerionHistoricalValue } from "@/lib/zerion";
import { formatCurrency } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

interface PortfolioChartProps {
  address: string; // Will be a comma-separated string of addresses
  timeRange: string;
}

export default function PortfolioChart({ address, timeRange }: PortfolioChartProps) {
  const { isDark } = useTheme();
  const [chartData, setChartData] = useState<any[]>([]);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch historical data with automatic retries
  const { 
    data, 
    isLoading, 
    isError, 
    error, 
    refetch 
  } = useQuery<ZerionHistoricalValue[]>({
    queryKey: [`/api/historical/${address}/${timeRange}`],
    enabled: !!address && !!timeRange,
    retry: 2, // Try up to 3 times total (initial + 2 retries)
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 10000), // Exponential backoff
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
  });

  // Format the data for the chart
  useEffect(() => {
    if (data && data.length > 0) {
      // Process chart data
      
      const formattedData = data.map((item) => {
        const date = new Date(item.timestamp * 1000);
        
        // Format date based on time range
        let displayDate;
        if (timeRange === "1h" || timeRange === "24h") {
          displayDate = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else if (timeRange === "7d" || timeRange === "1m") {
          displayDate = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
        } else {
          displayDate = date.toLocaleDateString([], { month: 'short', year: 'numeric' });
        }
        
        return {
          timestamp: item.timestamp,
          value: item.value,
          displayDate,
          formattedDate: date.toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        };
      });
      
      setChartData(formattedData);
    }
  }, [data, timeRange]);

  // Handle manual retry
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    refetch();
  };

  if (isLoading) {
    return <Skeleton className="w-full h-32 bg-muted/50" />;
  }

  if (isError) {
    return (
      <Alert variant="destructive" className="h-32 flex flex-col items-start justify-between">
        <div className="flex items-start">
          <AlertCircle className="h-4 w-4 mt-0.5" />
          <div className="ml-2">
            <AlertTitle className="text-sm font-medium">Unable to load chart data</AlertTitle>
            <AlertDescription className="text-xs mt-1">
              {retryCount > 2 
                ? "We're experiencing issues with our data provider. Please try again later."
                : "There was a temporary issue loading your portfolio history."}
            </AlertDescription>
          </div>
        </div>
        
        {retryCount <= 2 && (
          <Button 
            variant="outline" 
            size="sm" 
            className="ml-auto mt-2" 
            onClick={handleRetry}
          >
            <RefreshCw className="h-3 w-3 mr-1" /> Try Again
          </Button>
        )}
      </Alert>
    );
  }

  if (!chartData || chartData.length === 0) {
    return (
      <Alert className="h-32">
        <AlertCircle className="h-4 w-4" />
        <div className="ml-2">
          <AlertTitle className="text-sm font-medium">No Data Available</AlertTitle>
          <AlertDescription className="text-xs">
            No historical data available for this time range.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  // Determine chart color based on price movement
  const firstValue = chartData[0]?.value || 0;
  const lastValue = chartData[chartData.length - 1]?.value || 0;
  const isPositive = lastValue >= firstValue;
  const chartColor = isPositive ? "#10b981" : "#ef4444";

  // Calculate min and max values
  const values = chartData.map(d => d.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  
  return (
    <div className="w-full h-32">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
        >
          <defs>
            <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartColor} stopOpacity={0.3} />
              <stop offset="95%" stopColor={chartColor} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          
          <XAxis
            dataKey="displayDate"
            tickLine={false}
            axisLine={false}
            tick={false}
            height={0}
          />
          
          <YAxis 
            hide={true}
            domain={[minValue * 0.999, maxValue * 1.001]}
          />
          
          <Tooltip
            cursor={{ stroke: chartColor, strokeWidth: 1, strokeOpacity: 0.5 }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-background dark:bg-zinc-900 border border-border rounded-md p-2 shadow-lg">
                    <p className="font-mono font-bold">
                      {formatCurrency(payload[0].value as number)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {payload[0].payload.formattedDate}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          
          <Area
            type="monotone"
            dataKey="value"
            stroke={chartColor}
            fill="url(#colorGradient)"
            strokeWidth={2}
            fillOpacity={1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
