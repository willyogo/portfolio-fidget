import { useState } from "react";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, Plus, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { isValidEthereumAddress } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { 
  Alert,
  AlertDescription
} from "@/components/ui/alert";

export default function AddressInput() {
  const [addresses, setAddresses] = useState<string[]>([""]);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter out empty addresses
    const filteredAddresses = addresses
      .map(addr => addr.trim())
      .filter(addr => addr !== "");
    
    if (filteredAddresses.length === 0) {
      toast({
        title: "Address Required",
        description: "Please enter at least one wallet address",
        variant: "destructive",
      });
      return;
    }
    
    // Validate all addresses
    const invalidAddresses = filteredAddresses.filter(addr => !isValidEthereumAddress(addr));
    if (invalidAddresses.length > 0) {
      toast({
        title: "Invalid Address" + (invalidAddresses.length > 1 ? "es" : ""),
        description: `Please enter valid Ethereum address${invalidAddresses.length > 1 ? "es" : ""}`,
        variant: "destructive",
      });
      return;
    }
    
    // Navigate to portfolio with the entered addresses (comma-separated)
    setLocation(`/portfolio/${filteredAddresses.join(',')}`);
  };

  const addAddressField = () => {
    setAddresses([...addresses, ""]);
  };

  const removeAddressField = (index: number) => {
    if (addresses.length <= 1) return; // Don't remove the last field
    const newAddresses = [...addresses];
    newAddresses.splice(index, 1);
    setAddresses(newAddresses);
  };

  const updateAddress = (index: number, value: string) => {
    const newAddresses = [...addresses];
    newAddresses[index] = value;
    setAddresses(newAddresses);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col space-y-3">
        <div className="flex justify-between items-center">
          <Label htmlFor="wallet-address-0" className="text-sm font-medium">
            Wallet Address{addresses.length > 1 ? "es" : ""}
          </Label>
          <Button 
            type="button" 
            variant="outline" 
            size="sm" 
            onClick={addAddressField}
            className="h-7 text-xs"
          >
            <Plus className="h-3 w-3 mr-1" /> Add Address
          </Button>
        </div>

        {addresses.map((address, index) => (
          <div key={index} className="relative flex gap-2 items-center">
            <Input
              id={`wallet-address-${index}`}
              type="text"
              placeholder="0x..."
              value={address}
              onChange={(e) => updateAddress(index, e.target.value)}
              className="pr-12"
            />
            {index === addresses.length - 1 && index === 0 ? (
              <Button 
                type="submit" 
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button 
                type="button" 
                variant="ghost" 
                size="icon"
                onClick={() => removeAddressField(index)}
                className="h-8 w-8 shrink-0"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>
        ))}

        {addresses.length > 1 && (
          <Alert variant="default" className="bg-muted/50 border border-muted">
            <AlertDescription className="text-xs text-muted-foreground">
              Adding multiple addresses will show a combined portfolio view across all wallets
            </AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end mt-2">
          <Button type="submit" className="ml-auto">
            View Portfolio
          </Button>
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          Enter any Ethereum or compatible blockchain address{addresses.length > 1 ? "es" : ""}
        </p>
      </div>
    </form>
  );
}
