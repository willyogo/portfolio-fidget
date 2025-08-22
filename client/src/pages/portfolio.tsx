import { useEffect, useState, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useWallet } from "@/hooks/use-wallet";
import { useQuery } from "@tanstack/react-query";
import { ZerionPortfolio } from "@/lib/zerion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import PortfolioSummary from "@/components/portfolio-summary";
import AssetsList from "@/components/assets-list";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { isValidEthereumAddress } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function Portfolio() {
  const [, setLocation] = useLocation();
  const [portfolioMatch, portfolioParams] = useRoute<{ addresses?: string }>("/portfolio/:addresses?");
  const [farcasterMatch, farcasterParams] = useRoute<{ username: string }>("/fc/:username");
  
  const { address: connectedAddress, isConnected, setAddressManually } = useWallet();
  const [addressList, setAddressList] = useState<string[]>([]);
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const [isFarcasterMode, setIsFarcasterMode] = useState(false);
  const [farcasterUsername, setFarcasterUsername] = useState<string | null>(null);
  interface FarcasterProfile {
    username: string;
    displayName: string;
    avatar: string;
    fid: number;
    isVerified: boolean;
  }
  
  const [farcasterProfile, setFarcasterProfile] = useState<FarcasterProfile | null>(null);
  
  const initialized = useRef(false);

  // Define interface for Farcaster user data response
  interface FarcasterUserResponse {
    user: {
      username: string;
      displayName: string;
      avatar: string;
      fid: number;
      isVerified: boolean;
    };
    ethAddresses: string[];
    addressCount: number;
  }

  // Fetch Farcaster user data if needed
  const {
    data: farcasterUserData,
    isLoading: isFarcasterLoading,
    isError: isFarcasterError,
    error: farcasterError
  } = useQuery<FarcasterUserResponse>({
    queryKey: [`/api/farcaster/username/${farcasterUsername}`],
    enabled: isFarcasterMode && !!farcasterUsername,
  });

  // Process Farcaster user data and set addresses
  useEffect(() => {
    if (isFarcasterMode && farcasterUserData && farcasterUserData.ethAddresses?.length > 0) {
      // Set the Farcaster profile data
      setFarcasterProfile(farcasterUserData.user);
      
      // Use the ETH addresses from the Farcaster user for the portfolio
      setAddressList(farcasterUserData.ethAddresses);
    }
  }, [isFarcasterMode, farcasterUserData]);

  // One-time initialization to set up the address list and redirect if needed
  useEffect(() => {
    // Only run this once
    if (initialized.current) return;
    initialized.current = true;
    
    // Check if we're in Farcaster username mode
    if (farcasterMatch && farcasterParams && farcasterParams.username) {
      setIsFarcasterMode(true);
      setFarcasterUsername(farcasterParams.username);
      return;
    }
    
    // Otherwise, use normal portfolio address mode
    const initializeAddresses = () => {
      // Case 1: URL has addresses
      if (portfolioMatch && portfolioParams && portfolioParams.addresses) {
        const addresses = portfolioParams.addresses.split(',').map(addr => addr.trim());
        const validAddresses = addresses.filter(isValidEthereumAddress);
        
        if (validAddresses.length === 0) {
          // No valid addresses, prepare to redirect
          setShouldRedirect(true);
          return;
        }
        
        if (validAddresses.length !== addresses.length) {
          // Some invalid addresses, update URL with only valid ones
          setLocation(`/portfolio/${validAddresses.join(',')}`);
          return;
        }
        
        // All good, set addresses
        setAddressList(validAddresses);
        
        // If only one address and not the connected one, set it manually
        if (validAddresses.length === 1 && validAddresses[0] !== connectedAddress) {
          setAddressManually(validAddresses[0]);
        }
      } 
      // Case 2: No addresses but wallet is connected
      else if (isConnected && connectedAddress) {
        setAddressList([connectedAddress]);
        setLocation(`/portfolio/${connectedAddress}`);
      }
      // Case 3: No addresses and no wallet
      else {
        setShouldRedirect(true);
      }
    };
    
    initializeAddresses();
  }, [portfolioMatch, portfolioParams, farcasterMatch, farcasterParams, connectedAddress, isConnected, setLocation, setAddressManually]);
  
  // Handle redirects
  useEffect(() => {
    if (shouldRedirect) {
      setLocation("/");
    }
  }, [shouldRedirect, setLocation]);
  
  // Join addresses for API calls
  const addressesString = addressList.join(',');
  
  // Fetch portfolio data
  const {
    data: portfolio,
    isLoading: isPortfolioLoading,
    isError: isPortfolioError,
    error: portfolioError
  } = useQuery<ZerionPortfolio>({
    queryKey: [`/api/portfolio/${addressesString}`],
    enabled: addressList.length > 0,
    refetchInterval: 60000, // Refresh every minute
  });
  
  // Loading or waiting for Farcaster data
  const isLoading = isPortfolioLoading || (isFarcasterMode && isFarcasterLoading && !addressList.length);

  // Return nothing while redirecting
  if (shouldRedirect) {
    return null;
  }
  
  // Waiting for Farcaster data
  if (isFarcasterMode && !addressList.length && !isFarcasterError && !isFarcasterLoading && farcasterUserData) {
    return (
      <div className="py-2">
        <div className="flex items-center mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/')}
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </div>
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No wallet addresses found for Farcaster username: @{farcasterUsername}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  // Return nothing while in Farcaster mode and waiting for addresses
  if (isFarcasterMode && !addressList.length && !isFarcasterError) {
    return null;
  }
  
  // Error state for portfolio data
  if (isPortfolioError) {
    return (
      <div className="py-2">
        <div className="flex items-center mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/')}
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </div>
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Error loading portfolio data: {portfolioError instanceof Error ? portfolioError.message : 'Unknown error'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  // Error state for Farcaster data
  if (isFarcasterMode && isFarcasterError && !addressList.length) {
    return (
      <div className="py-2">
        <div className="flex items-center mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/')}
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </div>
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Error loading Farcaster data: {farcasterError instanceof Error ? farcasterError.message : 'Unknown error'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  // Regular error when no addresses (e.g., after first init)
  if (!isFarcasterMode && addressList.length === 0) {
    return null;
  }
  
  return (
    <div className="py-2">

      
      {isLoading ? (
        <div className="space-y-4">
          <div className="mb-2">
            <div className="flex">
              <Skeleton className="h-16 w-16 rounded-full mr-4" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-36 mt-4" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <Skeleton className="h-32 w-full mt-4" />
          </div>
          <div>
            <div className="p-4 border-b border-gray-200 dark:border-zinc-800">
              <Skeleton className="h-8 w-32" />
            </div>
            <div className="divide-y divide-gray-200 dark:divide-zinc-800">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4">
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <div className="ml-auto space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : portfolio ? (
        <>
          <PortfolioSummary
            totalValue={portfolio.total_value}
            change24h={portfolio.total_value_change_24h}
            addresses={addressList}
            farcasterProfile={isFarcasterMode ? farcasterProfile : null}
          />
          <AssetsList assets={portfolio.assets} />
        </>
      ) : (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No portfolio data available. The wallet{addressList.length > 1 ? 's' : ''} may be empty.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}