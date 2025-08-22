import { useState, useEffect } from "react";
import axios from "axios";
import { formatAddress } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { ChevronDown, Copy, Check, RefreshCw, Wallet } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface FarcasterProfileProps {
  address: string; // Can be comma-separated addresses
  onRefresh?: () => void;
  farcasterProfile?: {
    username: string;
    displayName: string;
    avatar: string;
    fid: number;
    isVerified: boolean;
  } | null;
}

interface FarcasterUser {
  username: string;
  displayName: string;
  avatar: string | { url: string };
  isVerified: boolean;
  address?: string; // Store associated address
}

export default function FarcasterProfile({ address, onRefresh, farcasterProfile }: FarcasterProfileProps) {
  const [primaryProfile, setPrimaryProfile] = useState<FarcasterUser | null>(null);
  const [allProfiles, setAllProfiles] = useState<Record<string, FarcasterUser | null>>({});
  const [allAddresses, setAllAddresses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    // If Farcaster profile data is provided directly, use it
    if (farcasterProfile) {
      setPrimaryProfile({
        username: farcasterProfile.username,
        displayName: farcasterProfile.displayName,
        avatar: farcasterProfile.avatar,
        isVerified: farcasterProfile.isVerified,
        address: address.split(',')[0] // Use first address as primary
      });
      setLoading(false);
      setError(false);
      return;
    }

    // Otherwise, fetch from API (fallback for regular address views)
    async function fetchFarcasterProfile() {
      if (!address) return;
      
      try {
        setLoading(true);
        setError(false);
        
        // Call our server endpoint instead of directly calling Neynar API
        const response = await axios.get(`/api/farcaster/profile/${address}`);
        
        if (response.data) {
          // Check if we received multiple profiles or a single one
          if (response.data.profiles) {
            // Handle multiple profiles
            setAllProfiles(response.data.profiles);
            setAllAddresses(response.data.addresses || []);
            
            if (response.data.primaryProfile) {
              setPrimaryProfile({
                username: response.data.primaryProfile.username,
                displayName: response.data.primaryProfile.displayName,
                avatar: response.data.primaryProfile.avatar,
                isVerified: response.data.primaryProfile.isVerified,
                address: response.data.primaryProfile.address
              });
            } else {
              // If no primary profile, use the first profile with data
              const firstProfileAddress = Object.keys(response.data.profiles).find(
                addr => response.data.profiles[addr] !== null
              );
              
              if (firstProfileAddress) {
                const profile = response.data.profiles[firstProfileAddress];
                setPrimaryProfile({
                  username: profile.username,
                  displayName: profile.displayName,
                  avatar: profile.avatar,
                  isVerified: profile.isVerified,
                  address: firstProfileAddress
                });
              } else {
                // No profiles with data
                setError(true);
              }
            }
          } else {
            // Handle single profile (backward compatibility)
            const profile = {
              username: response.data.username,
              displayName: response.data.displayName,
              avatar: response.data.avatar,
              isVerified: response.data.isVerified,
              address: address
            };
            setPrimaryProfile(profile);
            setAllProfiles({ [address]: profile });
            setAllAddresses([address]);
          }
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Error fetching Farcaster profile:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    fetchFarcasterProfile();
  }, [address, farcasterProfile]);

  const copyAddress = (addressToCopy: string) => {
    navigator.clipboard.writeText(addressToCopy);
    setCopied(true);
    setCopiedAddress(addressToCopy);
    toast({
      description: "Address copied to clipboard",
    });
    
    setTimeout(() => {
      setCopied(false);
      setCopiedAddress("");
    }, 2000);
  };

  // Split addresses if multiple
  const addressArray = address ? address.split(',') : [];
  const primaryAddress = primaryProfile?.address || addressArray[0] || "";
  
  // Generate a simplified ETH address display for the primary address
  const shortAddress = primaryAddress ? primaryAddress.slice(0, 6).toUpperCase() : "";
  const truncatedAddress = primaryAddress ? formatAddress(primaryAddress) : "";

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center">
        <div className="w-16 h-16 rounded-full bg-muted animate-pulse"></div>
        <div className="ml-4">
          <div className="h-6 w-32 bg-muted animate-pulse rounded mb-2"></div>
          <div className="h-4 w-24 bg-muted animate-pulse rounded"></div>
        </div>
      </div>
    );
  }

  // Profile Header component (non-interactive)
  const ProfileHeader = ({ name, username }: { 
    name: React.ReactNode, 
    username?: string
  }) => {
    return (
      <div className="ml-4">
        <div className="relative">
          {/* Static display of name, no dropdown */}
          <div className="text-lg font-medium">
            {name}
          </div>
        </div>
        
        {username && (
          <div className="text-sm text-muted-foreground">
            @{username}
          </div>
        )}
      </div>
    );
  };

  // We'll use direct functions without components for now

  // Fallback if no Farcaster profile found
  if (error || !primaryProfile) {
    return (
      <div className="flex items-center relative">
        <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-mono text-lg border border-zinc-800">
          {shortAddress}
        </div>
        <ProfileHeader 
          name={truncatedAddress}
        />

        {/* Explicit wallet menu button */}
        {addressArray.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="ml-4 h-8 px-2 flex items-center gap-1"
            onClick={() => {
              console.log("Wallet button clicked inline");
              
              // Create dropdown element
              const dropdown = document.createElement('div');
              dropdown.className = 'wallet-addresses-dropdown fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border p-4';
              
              // Create header
              const header = document.createElement('div');
              header.className = 'flex justify-between items-center mb-4';
              
              const title = document.createElement('h3');
              title.className = 'text-sm font-medium';
              title.textContent = addressArray.length > 1 ? `${addressArray.length} Wallet Addresses` : 'Wallet Address';
              
              const closeBtn = document.createElement('button');
              closeBtn.className = 'text-muted-foreground';
              closeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
              closeBtn.onclick = () => dropdown.remove();
              
              header.appendChild(title);
              header.appendChild(closeBtn);
              dropdown.appendChild(header);
              
              // Create addresses list
              const list = document.createElement('div');
              list.className = 'space-y-2';
              
              addressArray.forEach(addr => {
                const item = document.createElement('div');
                item.className = 'flex items-center justify-between bg-muted/50 p-2 rounded';
                
                const addrText = document.createElement('div');
                addrText.className = 'font-mono text-sm';
                addrText.textContent = formatAddress(addr);
                
                const actions = document.createElement('div');
                actions.className = 'flex gap-2';
                
                // Copy button
                const copyBtn = document.createElement('button');
                copyBtn.className = 'p-1 text-muted-foreground hover:text-foreground';
                copyBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
                copyBtn.onclick = () => {
                  navigator.clipboard.writeText(addr);
                  toast({
                    description: "Address copied to clipboard",
                  });
                };
                
                // Zerion link
                const linkBtn = document.createElement('a');
                linkBtn.className = 'p-1 text-muted-foreground hover:text-foreground';
                linkBtn.href = `https://app.zerion.io/${addr}/overview`;
                linkBtn.target = '_blank';
                linkBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm0 3.6c6.075 0 8.4 4.4 8.4 8.4 0 1.925-.525 5.6-3.225 7.65-.45.35-1.05.35-1.575.075-2.35-1.25-4.2-2.7-5.4-4.625-.225-.4-.225-.9.025-1.275.15-.25.375-.425.625-.5.3-.075.625 0 .875.2.1.05.225.125.35.1.1 0 .175-.05.225-.125.075-.125.075-.25-.025-.375-.775-.95-1.35-1.975-1.75-3.15-.075-.2-.1-.425-.075-.65.05-.2.15-.375.325-.5.325-.225.75-.225 1.05.05.025 0 .025.025.05.025 3.675 2.7 6.075 6.8 7.025 8.675.15.275.425.45.725.475.425 0 .75-.3.75-.725.025-4.1-2.55-7.8-7.55-7.8-4.875 0-6.775 3.85-6.825 7.125v.75c.075.425.125.825.25 1.225.075.225.175.45.3.65.175.35.1.775-.225 1.025-.35.275-.825.2-1.1-.15-.125-.15-.225-.325-.3-.5-.125-.25-.225-.525-.325-.8-.1-.35-.2-.7-.275-1.05C4.225 14.85 4.2 14.4 4.15 13.95V12.5c0-.55.275-6.55 7.85-8.9z"/></svg>';
                
                actions.appendChild(copyBtn);
                actions.appendChild(linkBtn);
                
                item.appendChild(addrText);
                item.appendChild(actions);
                list.appendChild(item);
              });
              
              dropdown.appendChild(list);
              document.body.appendChild(dropdown);
            }}
          >
            <Wallet className="h-4 w-4" />
            {addressArray.length > 1 ? addressArray.length : ''}
          </Button>
        )}
      </div>
    );
  }

  // Farcaster profile found
  return (
    <div className="flex items-center relative">
      <img 
        src={typeof primaryProfile.avatar === 'object' && 'url' in primaryProfile.avatar ? primaryProfile.avatar.url : (primaryProfile.avatar as string)} 
        alt={primaryProfile.username} 
        className="w-16 h-16 rounded-full object-cover border border-border"
        onError={(e) => {
          (e.target as HTMLImageElement).src = "https://cdn.zerion.io/users/defaultdp.jpg";
        }}
      />
      <div className="flex flex-col">
        <ProfileHeader 
          name={
            <>
              {primaryProfile.displayName}
              {primaryProfile.isVerified && (
                <span className="ml-1 text-blue-500">✓</span>
              )}
            </>
          }
          username={primaryProfile.username}
        />
      </div>
      
      {/* Explicit wallet menu button */}
      {addressArray.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          className="ml-4 h-8 px-2 flex items-center gap-1"
          onClick={() => {
            console.log("Wallet button clicked inline");
            
            // Create dropdown element
            const dropdown = document.createElement('div');
            dropdown.className = 'wallet-addresses-dropdown fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border p-4';
            
            // Create header
            const header = document.createElement('div');
            header.className = 'flex justify-between items-center mb-4';
            
            const title = document.createElement('h3');
            title.className = 'text-sm font-medium';
            title.textContent = addressArray.length > 1 ? `${addressArray.length} Wallet Addresses` : 'Wallet Address';
            
            const closeBtn = document.createElement('button');
            closeBtn.className = 'text-muted-foreground';
            closeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            closeBtn.onclick = () => dropdown.remove();
            
            header.appendChild(title);
            header.appendChild(closeBtn);
            dropdown.appendChild(header);
            
            // Create addresses list
            const list = document.createElement('div');
            list.className = 'space-y-2';
            
            addressArray.forEach(addr => {
              const item = document.createElement('div');
              item.className = 'flex items-center justify-between bg-muted/50 p-2 rounded';
              
              const addrText = document.createElement('div');
              addrText.className = 'font-mono text-sm';
              addrText.textContent = formatAddress(addr);
              
              const actions = document.createElement('div');
              actions.className = 'flex gap-2';
              
              // Copy button
              const copyBtn = document.createElement('button');
              copyBtn.className = 'p-1 text-muted-foreground hover:text-foreground';
              copyBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
              copyBtn.onclick = () => {
                navigator.clipboard.writeText(addr);
                toast({
                  description: "Address copied to clipboard",
                });
              };
              
              // Zerion link
              const linkBtn = document.createElement('a');
              linkBtn.className = 'p-1 text-muted-foreground hover:text-foreground';
              linkBtn.href = `https://app.zerion.io/${addr}/overview`;
              linkBtn.target = '_blank';
              linkBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm0 3.6c6.075 0 8.4 4.4 8.4 8.4 0 1.925-.525 5.6-3.225 7.65-.45.35-1.05.35-1.575.075-2.35-1.25-4.2-2.7-5.4-4.625-.225-.4-.225-.9.025-1.275.15-.25.375-.425.625-.5.3-.075.625 0 .875.2.1.05.225.125.35.1.1 0 .175-.05.225-.125.075-.125.075-.25-.025-.375-.775-.95-1.35-1.975-1.75-3.15-.075-.2-.1-.425-.075-.65.05-.2.15-.375.325-.5.325-.225.75-.225 1.05.05.025 0 .025.025.05.025 3.675 2.7 6.075 6.8 7.025 8.675.15.275.425.45.725.475.425 0 .75-.3.75-.725.025-4.1-2.55-7.8-7.55-7.8-4.875 0-6.775 3.85-6.825 7.125v.75c.075.425.125.825.25 1.225.075.225.175.45.3.65.175.35.1.775-.225 1.025-.35.275-.825.2-1.1-.15-.125-.15-.225-.325-.3-.5-.125-.25-.225-.525-.325-.8-.1-.35-.2-.7-.275-1.05C4.225 14.85 4.2 14.4 4.15 13.95V12.5c0-.55.275-6.55 7.85-8.9z"/></svg>';
              
              actions.appendChild(copyBtn);
              actions.appendChild(linkBtn);
              
              item.appendChild(addrText);
              item.appendChild(actions);
              list.appendChild(item);
            });
            
            dropdown.appendChild(list);
            document.body.appendChild(dropdown);
          }}
        >
          <Wallet className="h-4 w-4" />
          {addressArray.length > 1 ? addressArray.length : ''}
        </Button>
      )}
    </div>
  );
}