import { Button } from "@/components/ui/button";
import { formatAddress } from "@/lib/utils";
import { useWallet } from "@/hooks/use-wallet.tsx";
import { useLocation } from "wouter";
import { LogOut, RefreshCw } from "lucide-react";
import CopyAddressButton from "@/components/copy-address-button";

interface WalletInfoProps {
  address: string;
  onRefresh?: () => void;
}

export default function WalletInfo({ address, onRefresh }: WalletInfoProps) {
  const { disconnect } = useWallet();
  const [, setLocation] = useLocation();

  const handleDisconnect = () => {
    disconnect();
    setLocation("/");
  };

  return (
    <div className="mb-6 flex justify-between items-center">
      <div className="flex items-center space-x-2">
        <h2 className="text-base font-medium">Wallet</h2>
        <div className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center space-x-1 text-xs text-blue-800 dark:text-blue-200">
          <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span>
          <span>Connected</span>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        <div className="hidden md:flex items-center mr-2">
          <code className="text-xs font-mono text-muted-foreground">
            {formatAddress(address)}
          </code>
          <CopyAddressButton address={address} variant="ghost" size="sm" />
        </div>
        
        {onRefresh && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRefresh}
            title="Refresh data"
            className="h-9 w-9"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        )}
        
        <Button
          variant="outline"
          onClick={handleDisconnect}
          className="flex items-center"
        >
          <span>Disconnect</span>
        </Button>
      </div>
    </div>
  );
}
