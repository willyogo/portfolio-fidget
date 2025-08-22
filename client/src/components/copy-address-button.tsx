import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CopyAddressButtonProps {
  address: string;
  variant?: "default" | "ghost" | "link";
  size?: "sm" | "icon";
}

export default function CopyAddressButton({ 
  address, 
  variant = "ghost", 
  size = "icon" 
}: CopyAddressButtonProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy address:", err);
    }
  };

  return (
    <Button 
      variant={variant} 
      size={size} 
      onClick={copyToClipboard}
      title="Copy address to clipboard"
      className="hover:bg-muted transition-colors"
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
}