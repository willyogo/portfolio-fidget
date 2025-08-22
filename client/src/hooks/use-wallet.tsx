import { createContext, useContext, ReactNode } from "react";
import { useWalletState } from "./use-wallet-state.ts";

// Define the wallet context type
type WalletContextType = {
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  setAddressManually: (address: string) => void;
};

// Create the context with default values
const WalletContext = createContext<WalletContextType>({
  address: null,
  isConnected: false,
  isConnecting: false,
  connect: async () => {},
  disconnect: () => {},
  setAddressManually: () => {},
});

// Hook to use the wallet context
export const useWallet = () => useContext(WalletContext);

// Define the provider props type
type WalletProviderProps = {
  children: ReactNode;
};

// Wallet provider component
export function WalletProvider(props: WalletProviderProps) {
  const walletState = useWalletState();
  
  return (
    <WalletContext.Provider value={walletState}>
      {props.children}
    </WalletContext.Provider>
  );
}
