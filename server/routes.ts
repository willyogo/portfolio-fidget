import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import axios from "axios";

// Zerion API base URL and endpoints
const ZERION_API_BASE = "https://api.zerion.io/v1";

// Helper function to convert our time range to Zerion chart timeframe format
function timeRangeToChartTimeframe(timeRange: string): string {
  // Map our time ranges to Zerion API chart timeframes
  // Available timeframes: hour, day, week, month, 3months, year, max (NOT "all")
  switch (timeRange) {
    case "1h":
      return "hour";
    case "24h":
      return "day";
    case "7d":
      return "week";
    case "1m":
      return "month";
    case "3m":
      return "3months";
    case "1y":
      return "year";
    case "all":
      return "max"; // "all" should be mapped to "max" for Zerion API
    default:
      return "hour"; // Default to hour
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Zerion API proxy routes
  
  // Proxy endpoint to get portfolio data for single or multiple addresses
  app.get("/api/portfolio/:addresses", async (req, res) => {
    try {
      const { addresses } = req.params;
      // Use the client-side environment variable
      const apiKey = process.env.VITE_ZERION_API_KEY;
      
      // Split addresses by comma and validate each one
      const addressList = addresses.split(',').map(addr => addr.trim());
      
      // Basic address validation for each address
      const invalidAddresses = addressList.filter(addr => !/^0x[a-fA-F0-9]{40}$/.test(addr));
      if (invalidAddresses.length > 0) {
        return res.status(400).json({ 
          message: "Invalid wallet address(es)",
          details: invalidAddresses
        });
      }
      
      // If no valid addresses provided
      if (addressList.length === 0) {
        return res.status(400).json({ message: "No valid wallet addresses provided" });
      }
      
      // Just for logging
      if (addressList.length > 1) {
        console.log(`Processing ${addressList.length} wallet addresses`);
      }
      
      // Configure headers for Zerion API
      const headers: Record<string, string> = {
        'accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add API key if available
      if (apiKey) {
        console.log("Server: Using Zerion API key for authentication");
        
        // Use Basic Auth with API key as username and empty password
        // This is the only method that works with the current Zerion API
        headers['Authorization'] = `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
        
        // Note: These other methods don't work with the current API
        // headers['X-API-KEY'] = apiKey;
        // headers['Authorization'] = `Bearer ${apiKey}`;
      } else {
        console.warn("Server: No Zerion API key found");
      }
      
      // Create aggregated results for multiple addresses
      let allPositions: any[] = [];
      let allAddresses: string[] = [];
      
      // Process each address sequentially
      for (const address of addressList) {
        try {
          // Get wallet positions from Zerion API with trailing slash
          const response = await axios.get(`${ZERION_API_BASE}/wallets/${address}/positions/`, {
            headers
          });
          
          // Log the raw API response for debugging (only for the first address)
          if (allPositions.length === 0) {
            console.log("Zerion API response structure:", JSON.stringify({
              status: response.status,
              data_type: typeof response.data,
              has_data: !!response.data,
              data_keys: response.data ? Object.keys(response.data) : [],
              data_array_length: Array.isArray(response.data.data) ? response.data.data.length : 'not an array'
            }));
          }
          
          // Add these positions to our aggregate
          const positions = response.data.data || [];
          if (positions.length > 0) {
            console.log(`Address ${address}: Found ${positions.length} positions`);
            allPositions = allPositions.concat(positions);
            allAddresses.push(address);
          } else {
            console.log(`Address ${address}: No positions found`);
          }
        } catch (error) {
          console.error(`Error fetching data for address ${address}:`, error);
          // Continue with other addresses even if one fails
        }
      }
      
      console.log(`Total positions from all addresses: ${allPositions.length}`);
      
      // Process the data to match our frontend schema - new API format
      const positions = allPositions;
      let totalValue = 0;
      let totalValueBefore24h = 0;
      
      console.log("Positions count:", positions.length);
      if (positions.length > 0) {
        console.log("First position sample:", JSON.stringify(positions[0]));
      }
      
      // Create asset map to aggregate same assets across chains
      const assetMap: Record<string, any> = {};
      
      // Create lookup maps for common tokens to ensure proper aggregation
      // These are hardcoded common token symbols we want to aggregate
      const commonTokens = ['ETH', 'WETH', 'BTC', 'WBTC', 'MATIC'];
      
      console.log("Starting asset aggregation");
      
      // First pass: Identify ETH positions for debugging
      const ethPositions = positions.filter((position: any) => {
        const symbol = position.attributes?.fungible_info?.symbol || '';
        const fungibleId = position.relationships?.fungible?.data?.id;
        return symbol.toUpperCase() === 'ETH' || fungibleId === 'eth';
      });
      
      console.log(`Found ${ethPositions.length} ETH positions`);
      
      ethPositions.forEach((position: any, index: number) => {
        const chainId = position.relationships?.chain?.data?.id || 'unknown';
        const fungibleId = position.relationships?.fungible?.data?.id;
        const symbol = position.attributes?.fungible_info?.symbol;
        console.log(`ETH #${index}: chain=${chainId}, fungibleId=${fungibleId}, symbol=${symbol}`);
      });
      
      // Process all positions
      positions.forEach((position: any) => {
        if (!position.attributes) {
          return;
        }
        
        // Extract basic info
        const { quantity, value, changes, fungible_info } = position.attributes;
        const chainId = position.relationships?.chain?.data?.id || 'ethereum';
        
        // Skip positions with zero balance
        if (!quantity?.numeric || parseFloat(quantity.numeric) === 0) {
          return;
        }
        
        // Get basic token info
        const name = fungible_info?.name || position.attributes.name || 'Unknown Asset';
        const symbol = fungible_info?.symbol || '';
        const iconUrl = fungible_info?.icon?.url;
        const normalizedSymbol = symbol.toUpperCase();
        
        // Get fungible ID for identification
        const fungibleId = position.relationships?.fungible?.data?.id;
        
        // For common tokens like ETH, use the normalized symbol as the key for aggregation
        // For other tokens, use the fungible ID if available, or position ID as fallback
        let assetKey;
        
        if (commonTokens.includes(normalizedSymbol)) {
          // Use symbol for common tokens to aggregate across chains
          assetKey = normalizedSymbol;
        } else if (fungibleId) {
          // Use fungible ID for most tokens
          assetKey = fungibleId;
        } else {
          // Fallback: use position ID prefixed with chain
          assetKey = `${chainId}-${position.id.split('-')[0]}`;
        }
        
        // Debug ETH keys
        if (normalizedSymbol === 'ETH') {
          console.log(`ETH position on ${chainId} using key: ${assetKey}, position ID: ${position.id}`);
        }
        
        // Create new asset entry if needed
        if (!assetMap[assetKey]) {
          assetMap[assetKey] = {
            id: assetKey,
            type: "asset",
            attributes: {
              name,
              symbol,
              decimals: quantity?.decimals || 18,
              implementations: {},
              icon: iconUrl ? { url: iconUrl } : undefined,
              price: {
                value: value / (parseFloat(quantity?.numeric || '1') || 1),
                relative_change_24h: changes?.percent_1d || 0
              },
              totalValue: 0
            }
          };
        }
        
        // Add implementation for this chain
        assetMap[assetKey].attributes.implementations[chainId] = {
          address: position.id.split('-')[0] || '',
          balance: quantity?.numeric || '0',
          price: {
            value: value / (parseFloat(quantity?.numeric || '1') || 1)
          }
        };
        
        // Add to total value
        assetMap[assetKey].attributes.totalValue += value;
      });
      
      // Add debugging
      console.log("Special tokens (ETH, etc) found:", 
        Object.entries(assetMap)
          .filter(([key]) => ['ETH', 'WETH', 'MATIC', 'BTC', 'WBTC'].includes(key))
          .map(([key, asset]) => {
            const chainIds = Object.keys((asset as any).attributes.implementations);
            return `${key} on chains: ${chainIds.join(', ')}`;
          })
      );
      
      // Log a few samples of normalized assets
      console.log("Sample normalized assets:", 
        Object.entries(assetMap).slice(0, 3).map(([key, val]) => ({
          id: key,
          symbol: (val as any).attributes.symbol,
          chains: Object.keys((val as any).attributes.implementations)
        }))
      );

      // Convert asset map to array and sort by value
      const assets = Object.values(assetMap)
        .sort((a: any, b: any) => b.attributes.totalValue - a.attributes.totalValue)
        .map((asset: any) => {
          // Remove the temporary totalValue property we used for sorting
          const { totalValue, ...attributes } = asset.attributes;
          return { ...asset, attributes };
        });
      
      // Calculate total value
      totalValue = positions.reduce((sum: number, position: any) => {
        return sum + (position.attributes?.value || 0);
      }, 0);
      
      // We don't have 24h change data in the new API format
      const totalValueChange24h = 0;
      
      console.log("Processed portfolio summary:", { 
        totalValue, 
        totalValueChange24h, 
        assetsCount: assets.length 
      });
      
      // Log ETH asset IDs to debug
      const ethAssets = assets.filter(asset => 
        asset.attributes.symbol.toUpperCase() === 'ETH'
      );
      console.log(`Found ${ethAssets.length} ETH assets after processing:`);
      ethAssets.forEach(asset => {
        console.log(`ETH asset ID: ${asset.id}, chains: ${Object.keys(asset.attributes.implementations).join(', ')}`);
      });
      
      // Send processed portfolio data
      res.json({
        total_value: totalValue,
        total_value_change_24h: totalValueChange24h,
        assets
      });
    } catch (error: unknown) {
      console.error("Error fetching portfolio data:", error);
      
      // Extract and log detailed error info
      const axiosError = error as any;
      if (axiosError.response && axiosError.response.data) {
        console.error("Zerion API detailed error (server):", JSON.stringify(axiosError.response.data));
      }
      
      res.status(500).json({ 
        message: "Failed to fetch portfolio data",
        error: error instanceof Error ? error.message : String(error),
        details: axiosError.response?.data || null
      });
    }
  });
  
  // Simple in-memory cache for historical data
  const historicalDataCache: Record<string, { data: any[], timestamp: number }> = {};
  const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache TTL
  
  // Helper function for API retries with exponential backoff
  async function fetchWithRetry(url: string, options: any, maxRetries = 3): Promise<any> {
    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Attempt the request
        return await axios.get(url, options);
      } catch (error: any) {
        lastError = error;
        
        // Only retry on 5xx server errors or network issues
        const isServerError = error.response && error.response.status >= 500;
        const isNetworkError = !error.response;
        
        if (!isServerError && !isNetworkError) {
          // Don't retry on client errors (4xx)
          throw error;
        }
        
        // If this was our last attempt, throw the error
        if (attempt === maxRetries - 1) {
          throw error;
        }
        
        // Calculate backoff delay: 2^attempt * 100ms + random jitter
        const delay = Math.min(Math.pow(2, attempt) * 100 + Math.random() * 100, 2000);
        console.log(`API retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
        
        // Wait before trying again
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    // This should never be reached, but just in case
    throw lastError;
  }

  // Proxy endpoint to get historical portfolio value
  app.get("/api/historical/:addresses/:timeRange", async (req, res) => {
    try {
      const { addresses, timeRange } = req.params;
      // Use the client-side environment variable
      const apiKey = process.env.VITE_ZERION_API_KEY;
      
      // Split addresses by comma and validate each one
      const addressList = addresses.split(',').map(addr => addr.trim());
      
      // Basic address validation for each address
      const invalidAddresses = addressList.filter(addr => !/^0x[a-fA-F0-9]{40}$/.test(addr));
      if (invalidAddresses.length > 0) {
        return res.status(400).json({ 
          message: "Invalid wallet address(es)",
          details: invalidAddresses
        });
      }
      
      // If no valid addresses provided
      if (addressList.length === 0) {
        return res.status(400).json({ message: "No valid wallet addresses provided" });
      }
      
      // Just for logging
      if (addressList.length > 1) {
        console.log(`Processing historical data for ${addressList.length} wallet addresses`);
      }
      
      // Check cache first
      const cacheKey = `${addresses}-${timeRange}`;
      const cachedData = historicalDataCache[cacheKey];
      
      if (cachedData && (Date.now() - cachedData.timestamp) < CACHE_TTL) {
        console.log(`Serving cached historical data for ${addresses} (${timeRange}), cache age: ${(Date.now() - cachedData.timestamp) / 1000}s`);
        return res.json(cachedData.data);
      }
      
      // Configure headers for Zerion API
      const headers: Record<string, string> = {
        'accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add API key if available
      if (apiKey) {
        console.log("Server: Using Zerion API key for historical data");
        
        // Use Basic Auth with API key as username and empty password
        // This is the only method that works with the current Zerion API
        headers['Authorization'] = `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
        
        // Note: These other methods don't work with the current API
        // headers['X-API-KEY'] = apiKey;
        // headers['Authorization'] = `Bearer ${apiKey}`;
      } else {
        console.warn("Server: No Zerion API key found for historical data");
      }
      
      // Configure params based on time range
      const params = new URLSearchParams();
      params.set("currency", "usd");
      
      switch (timeRange) {
        case "1h":
          params.set("resolution", "1m");  // 1 minute resolution
          params.set("max_items", "60");
          break;
        case "24h":
          params.set("resolution", "30m"); // 30 minute resolution
          params.set("max_items", "48");
          break;
        case "7d":
          params.set("resolution", "3h");  // 3 hour resolution
          params.set("max_items", "56");
          break;
        case "1m":
          params.set("resolution", "1d");
          params.set("max_items", "30");
          break;
        case "1y":
          params.set("resolution", "1d");
          params.set("max_items", "365");
          break;
        case "all":
          params.set("resolution", "1w");
          params.set("max_items", "260"); // ~5 years
          break;
        default:
          params.set("resolution", "1d");
          params.set("max_items", "30");
      }
      
      // Get historical portfolio data for each address and aggregate
      const timeframe = timeRangeToChartTimeframe(timeRange);
      let aggregatedData: Record<number, number> = {}; // Timestamp -> Value map
      let allTimestamps = new Set<number>();
      
      // Track successful and failed addresses
      const successAddresses: string[] = [];
      const failedAddresses: string[] = [];
      
      // Process each address sequentially
      for (const address of addressList) {
        try {
          const apiUrl = `${ZERION_API_BASE}/wallets/${address}/charts/${timeframe}?currency=usd`;
          
          // Use retries for the API call
          const response = await fetchWithRetry(apiUrl, { headers }, 3);
          
          // Log the raw API response for debugging (only for the first address)
          if (successAddresses.length === 0 && failedAddresses.length === 0) {
            console.log("Zerion History API response structure:", JSON.stringify({
              status: response.status,
              data_type: typeof response.data,
              has_data: !!response.data,
              data_keys: response.data ? Object.keys(response.data) : [],
              data_array_length: Array.isArray(response.data.data) ? response.data.data.length : 'not an array'
            }));
          }
          
          // Extract and aggregate historical data points
          if (response.data.data && 
              response.data.data.attributes && 
              response.data.data.attributes.points &&
              response.data.data.attributes.points.length > 0) {
            
            // Log the first point to understand structure (only for the first address)
            if (successAddresses.length === 0) {
              console.log("First chart point sample:", JSON.stringify(response.data.data.attributes.points[0]));
            }
            
            // Process each data point
            response.data.data.attributes.points.forEach((point: any) => {
              if (Array.isArray(point) && point.length >= 2) {
                const timestamp = point[0];
                const value = point[1] || 0;
                
                // Add to our set of all timestamps
                allTimestamps.add(timestamp);
                
                // Add to our aggregated data (summing values for the same timestamp)
                if (aggregatedData[timestamp]) {
                  aggregatedData[timestamp] += value;
                } else {
                  aggregatedData[timestamp] = value;
                }
              }
            });
            
            successAddresses.push(address);
            console.log(`Added historical data for address ${address}`);
          } else {
            console.log(`No historical data found for address ${address}`);
            failedAddresses.push(address);
          }
        } catch (error) {
          console.error(`Error fetching historical data for address ${address}:`, error);
          failedAddresses.push(address);
        }
      }
      
      console.log(`Historical data: ${successAddresses.length} addresses succeeded, ${failedAddresses.length} failed`);
      
      // Convert aggregated data to array format for frontend
      let historicalData: any[] = [];
      
      if (Object.keys(aggregatedData).length > 0) {
        // Convert the aggregated data to the format expected by the frontend
        historicalData = Array.from(allTimestamps).sort().map(timestamp => ({
          timestamp,
          value: aggregatedData[timestamp] || 0
        }));
      }
      
      // Update the cache
      historicalDataCache[cacheKey] = {
        data: historicalData,
        timestamp: Date.now()
      };
      
      console.log("Processed historical data:", {
        count: historicalData.length,
        sample: historicalData.length > 0 ? historicalData[0] : 'no data'
      });
      
      res.json(historicalData);
    } catch (error: unknown) {
      console.error("Error fetching historical data:", error);
      const axiosError = error as any;
      
      // Extract and log detailed error info
      if (axiosError.response && axiosError.response.data) {
        console.error("Zerion API historical data error:", JSON.stringify(axiosError.response.data));
      }
      
      // Return a more user-friendly error message
      res.status(500).json({ 
        message: "Failed to fetch historical data",
        error: error instanceof Error ? error.message : String(error),
        details: axiosError.response?.data || {
          errors: [{
            title: "Service Temporarily Unavailable",
            detail: "Unable to retrieve chart data at this time. Please try again later."
          }]
        }
      });
    }
  });
  
  // Proxy endpoint to get supported chains
  app.get("/api/chains", async (req, res) => {
    try {
      // Use the client-side environment variable 
      const apiKey = process.env.VITE_ZERION_API_KEY;
      
      // Configure headers for Zerion API
      const headers: Record<string, string> = {
        'accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add API key if available
      if (apiKey) {
        console.log("Server: Using Zerion API key for chains data");
        
        // Use Basic Auth with API key as username and empty password
        // This is the only method that works with the current Zerion API
        headers['Authorization'] = `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
        
        // Note: These other methods don't work with the current API
        // headers['X-API-KEY'] = apiKey;
        // headers['Authorization'] = `Bearer ${apiKey}`;
      } else {
        console.warn("Server: No Zerion API key found for chains data");
      }
      
      // Get chains supported by Zerion API with trailing slash
      const response = await axios.get(`${ZERION_API_BASE}/chains/`, { headers });
      const chains = (response.data.data || []).map((item: any) => item.id);
      
      res.json(chains);
    } catch (error: unknown) {
      console.error("Error fetching chains:", error);
      const axiosError = error as any;
      
      // Extract and log detailed error info
      if (axiosError.response && axiosError.response.data) {
        console.error("Zerion API chains error:", JSON.stringify(axiosError.response.data));
      }
      
      res.status(500).json({ 
        message: "Failed to fetch supported chains",
        error: error instanceof Error ? error.message : String(error),
        details: axiosError.response?.data || null
      });
    }
  });

  // Farcaster profile endpoint - serves as a proxy to avoid exposing API key on frontend
  app.get("/api/farcaster/profile/:addresses", async (req, res) => {
    try {
      const { addresses } = req.params;
      
      // Split addresses by comma and validate each one
      const addressList = addresses.split(',').map(addr => addr.trim());
      
      // Basic address validation for each address
      const invalidAddresses = addressList.filter(addr => !/^0x[a-fA-F0-9]{40}$/.test(addr));
      if (invalidAddresses.length > 0) {
        return res.status(400).json({ 
          message: "Invalid wallet address(es)",
          details: invalidAddresses
        });
      }
      
      // If no valid addresses provided
      if (addressList.length === 0) {
        return res.status(400).json({ message: "No valid wallet addresses provided" });
      }
      
      const apiKey = process.env.VITE_NEYNAR_API_KEY;
      
      if (!apiKey) {
        console.warn("Server: No Neynar API key found");
        return res.status(401).json({ message: "Neynar API key missing" });
      }
      
      // Configure headers for Neynar API
      const headers = {
        'Accept': 'application/json',
        'api_key': apiKey
      };
      
      // For multiple addresses, we'll return an object with address keys
      const profiles: Record<string, any> = {};
      let primaryProfile = null;
      
      // Use the v2 bulk endpoint to fetch all addresses at once
      console.log(`Server: Fetching Farcaster profiles for ${addressList.length} addresses using bulk endpoint`);
      
      try {
        // Create comma-separated list of addresses for the bulk endpoint
        const addressesParam = addressList.join(',');
        
        const response = await axios.get(
          `https://api.neynar.com/v2/farcaster/user/bulk-by-address?addresses=${addressesParam}`,
          { 
            headers: {
              'Accept': 'application/json',
              'x-api-key': apiKey,
              'x-neynar-experimental': 'false'
            }
          }
        );
        
        console.log(`Bulk API response:`, JSON.stringify(response.data, null, 2));
        
        // The bulk endpoint returns an object where each key is an address
        // and the value is an array of users associated with that address
        if (response.data) {
          // Iterate through each address in the response
          Object.keys(response.data).forEach(responseAddress => {
            const users = response.data[responseAddress];
            
            // Handle array of users for this address
            if (Array.isArray(users) && users.length > 0) {
              // Take the first user if multiple exist
              const user = users[0];
              
              if (user) {
                // Find the matching address from our request (case insensitive)
                const matchingAddress = addressList.find(addr => 
                  addr.toLowerCase() === responseAddress.toLowerCase()
                );
                
                if (matchingAddress) {
                  const result = {
                    username: user.username,
                    displayName: user.display_name || user.username,
                    avatar: user.pfp_url,
                    isVerified: !!user.verifications?.length || !!user.verified_addresses?.eth_addresses?.length,
                    address: matchingAddress
                  };
                  console.log(`Farcaster profile found for ${matchingAddress}`);
                  profiles[matchingAddress] = result;
                  
                  // Set as primary if not set yet
                  if (!primaryProfile) {
                    primaryProfile = result;
                  }
                }
              }
            }
          });
        }
        
        // Set null for addresses that didn't have profiles
        addressList.forEach(address => {
          if (!profiles[address]) {
            console.log(`No Farcaster profile found for ${address}`);
            profiles[address] = null;
          }
        });
        
      } catch (bulkError) {
        console.error(`Bulk API failed:`, (bulkError as Error).message);
        
        // Set all addresses to null if bulk request fails
        addressList.forEach(address => {
          profiles[address] = null;
        });
      }
      
      // Handle single address requests for backward compatibility
      if (addressList.length === 1) {
        const address = addressList[0];
        if (profiles[address]) {
          return res.json(profiles[address]);
        } else {
          return res.status(404).json({ message: "No Farcaster profile found" });
        }
      }
      
      // For multiple addresses, include both a map and the primary profile
      return res.json({
        profiles,
        primaryProfile,
        addresses: addressList
      });
    } catch (error: unknown) {
      console.error("Error fetching Farcaster profiles:", error);
      return res.status(500).json({ 
        message: "Failed to fetch Farcaster profiles",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Endpoint to get Ethereum addresses associated with a Farcaster username
  app.get("/api/farcaster/username/:username", async (req, res) => {
    try {
      const { username } = req.params;
      
      // Use the client-side environment variable
      const apiKey = process.env.VITE_NEYNAR_API_KEY;
      
      if (!apiKey) {
        return res.status(401).json({ message: "Neynar API key not configured" });
      }
      
      // Configure headers for Neynar API
      const headers = {
        'Accept': 'application/json',
        'api_key': apiKey
      };
      
      console.log(`Server: Fetching Farcaster user data for username ${username}`);
      
      // Get user data from Neynar API v2
      const response = await axios.get(
        `https://api.neynar.com/v2/farcaster/user/by_username?username=${username}`,
        { headers }
      );
      
      if (!response.data || !response.data.user) {
        return res.status(404).json({ message: "Farcaster user not found" });
      }
      
      const user = response.data.user;
      
      // Extract Ethereum addresses from verified_addresses
      let ethAddresses: string[] = [];
      
      if (user.verified_addresses && user.verified_addresses.eth_addresses) {
        ethAddresses = user.verified_addresses.eth_addresses;
      }
      
      // Return user data and addresses
      return res.json({
        user: {
          username: user.username,
          displayName: user.display_name || user.username,
          avatar: user.pfp_url,
          fid: user.fid,
          isVerified: !!user.verifications?.length || !!user.verified_addresses?.eth_addresses?.length
        },
        ethAddresses,
        addressCount: ethAddresses.length
      });
      
    } catch (error: unknown) {
      console.error("Error fetching Farcaster user data:", error);
      
      // Check for 404 from Neynar
      const axiosError = error as any;
      if (axiosError.response && axiosError.response.status === 404) {
        return res.status(404).json({ message: "Farcaster username not found" });
      }
      
      return res.status(500).json({ 
        message: "Failed to fetch Farcaster user data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
