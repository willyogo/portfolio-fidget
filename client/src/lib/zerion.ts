// Define types for Zerion API responses
export interface ZerionAsset {
  id: string;
  type: string;
  attributes: {
    name: string;
    symbol: string;
    decimals: number;
    implementations: {
      [key: string]: {
        address: string;
        balance: string;
        price: {
          value: number;
        };
      };
    };
    icon?: {
      url: string;
    };
    price: {
      value: number;
      relative_change_24h: number;
    };
  };
}

export interface ZerionPortfolio {
  total_value: number;
  total_value_change_24h: number;
  assets: ZerionAsset[];
}

export interface ZerionHistoricalValue {
  timestamp: number;
  value: number;
}

// Function to get portfolio data by address using server proxy
export const getPortfolio = async (address: string): Promise<ZerionPortfolio> => {
  try {
    const response = await fetch(`/api/portfolio/${address}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch portfolio: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error fetching portfolio data:", error);
    throw error;
  }
};

// Function to get historical portfolio value using server proxy
export const getHistoricalValue = async (
  address: string,
  timeRange: string
): Promise<ZerionHistoricalValue[]> => {
  try {
    const response = await fetch(`/api/historical/${address}/${timeRange}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch historical data: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error fetching historical data:", error);
    throw error;
  }
};

// Function to get chains supported by Zerion using server proxy
export const getSupportedChains = async (): Promise<string[]> => {
  try {
    const response = await fetch(`/api/chains`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch supported chains: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error fetching supported chains:", error);
    return []; // Return empty array as fallback
  }
};
