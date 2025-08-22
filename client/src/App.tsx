import { Switch, Route, useLocation } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Portfolio from "@/pages/portfolio";
import { WalletProvider } from "@/hooks/use-wallet.tsx";
import { useTheme } from "@/hooks/use-theme";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/portfolio/:addresses?" component={Portfolio} />
      <Route path="/fc/:username" component={Portfolio} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ThemeHandler() {
  const { setTheme } = useTheme();
  const [location] = useLocation();
  
  // Set theme based on URL parameter
  useEffect(() => {
    const url = new URL(window.location.href);
    const styleParam = url.searchParams.get('style');
    
    if (styleParam === 'dark') {
      setTheme("dark");
    } else {
      setTheme("light"); // Default to light theme
    }
  }, [location, setTheme]);
  
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <WalletProvider>
          <ThemeHandler />
          <div className="min-h-screen flex flex-col dark:bg-black">
            <main className="flex-grow container mx-auto px-4 pt-2">
              <Router />
            </main>
          </div>
        </WalletProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
