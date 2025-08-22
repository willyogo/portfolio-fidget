import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useToast } from "@/hooks/use-toast";

// Declare window.ethereum globally
declare global {
  interface Window {
    ethereum?: any;
  }
}

export function useWalletState() {
  const [address, setAddress] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();

  // Load saved wallet on mount
  useEffect(() => {
    const savedAddress = localStorage.getItem("connectedWalletAddress");
    if (savedAddress) {
      setAddress(savedAddress);
      setIsConnected(true);
    }
  }, []);

  // Handle account changes
  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        setAddress(null);
        setIsConnected(false);
        localStorage.removeItem("connectedWalletAddress");
      } else {
        const newAddress = accounts[0];
        setAddress(newAddress);
        localStorage.setItem("connectedWalletAddress", newAddress);
      }
    };

    if (window.ethereum) {
      window.ethereum.on("accountsChanged", handleAccountsChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      }
    };
  }, []);

  // Connect wallet
  const connect = async () => {
    if (!window.ethereum) {
      toast({
        title: "Wallet Not Found",
        description: "Please install a Web3 wallet like MetaMask to connect.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      
      if (accounts.length > 0) {
        const newAddress = accounts[0];
        setAddress(newAddress);
        setIsConnected(true);
        localStorage.setItem("connectedWalletAddress", newAddress);
        
        toast({
          title: "Wallet Connected",
          description: "Your wallet has been connected successfully.",
        });
      }
    } catch (error) {
      console.error("Error connecting wallet:", error);
      toast({
        title: "Connection Failed",
        description: "Failed to connect wallet. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect wallet
  const disconnect = () => {
    setAddress(null);
    setIsConnected(false);
    localStorage.removeItem("connectedWalletAddress");
    
    toast({
      title: "Wallet Disconnected",
      description: "Your wallet has been disconnected.",
    });
  };

  // Set address manually
  const setAddressManually = (address: string) => {
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Ethereum address.",
        variant: "destructive",
      });
      return;
    }
    
    setAddress(address);
    setIsConnected(true);
  };

  return {
    address,
    isConnected,
    isConnecting,
    connect,
    disconnect,
    setAddressManually
  };
}