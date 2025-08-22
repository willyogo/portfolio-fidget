import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AssetItem from "@/components/asset-item";
import { ZerionAsset } from "@/lib/zerion";
import { Search } from "lucide-react";
import { CHAIN_NAMES } from "@/lib/constants";

interface AssetsListProps {
  assets: ZerionAsset[];
}

export default function AssetsList({ assets }: AssetsListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChain, setSelectedChain] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Extract unique chains from assets
  const uniqueChains = Array.from(
    new Set(
      assets.flatMap((asset) => 
        Object.keys(asset.attributes.implementations || {})
      )
    )
  ).sort();

  // Filter assets by search term and selected chain
  const filteredAssets = assets.filter((asset) => {
    const name = asset.attributes.name || "";
    const symbol = asset.attributes.symbol || "";
    
    const matchesSearch =
      searchTerm === "" ||
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      symbol.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesChain =
      selectedChain === "all" ||
      Object.keys(asset.attributes.implementations || {}).includes(selectedChain);

    return matchesSearch && matchesChain;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentAssets = filteredAssets.slice(startIndex, endIndex);

  return (
    <div>
      <div className="border-b border-border px-2 py-4">
        <div className="flex justify-between items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-1/2 transform -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Search assets..."
              className="pl-8 h-9"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1); // Reset to first page when searching
              }}
            />
          </div>
          <Select 
            value={selectedChain} 
            onValueChange={(value) => {
              setSelectedChain(value);
              setCurrentPage(1); // Reset to first page when changing chain
            }}
          >
            <SelectTrigger className="h-9 w-[140px] shrink-0">
              <SelectValue placeholder="All chains" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All chains</SelectItem>
              {uniqueChains.map((chain) => (
                <SelectItem key={chain} value={chain}>
                  {CHAIN_NAMES[chain] || chain}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="divide-y divide-border">
        {currentAssets.length > 0 ? (
          currentAssets.map((asset) => (
            <AssetItem key={asset.id} asset={asset} />
          ))
        ) : (
          <div className="px-6 py-8 text-center text-muted-foreground">
            No assets found matching your criteria.
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredAssets.length > itemsPerPage && (
        <div className="px-6 py-4 border-t border-border flex flex-col items-center space-y-3 text-sm">
          <div className="flex flex-wrap justify-center gap-1">
            {/* Previous button */}
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
              className={`px-3 py-1.5 rounded-md ${
                currentPage === 1
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "hover:bg-muted"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </button>
            
            {/* Page numbers logic - show only 5 pages with ellipsis */}
            {(() => {
              let pages = [];
              if (totalPages <= 7) {
                // If 7 or fewer pages, show all
                pages = Array.from({ length: totalPages }, (_, i) => i + 1);
              } else {
                // Always include first and last page
                // Show ellipsis when needed
                if (currentPage <= 3) {
                  // Near start: show 1-5, ellipsis, last
                  pages = [1, 2, 3, 4, 5, '...', totalPages];
                } else if (currentPage >= totalPages - 2) {
                  // Near end: show first, ellipsis, last 5
                  pages = [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                } else {
                  // Middle: show first, ellipsis, current-1, current, current+1, ellipsis, last
                  pages = [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                }
              }
              
              return pages.map((page, index) => {
                if (page === '...') {
                  return (
                    <span key={`ellipsis-${index}`} className="px-3 py-1.5">
                      ...
                    </span>
                  );
                }
                
                return (
                  <button
                    key={`page-${page}`}
                    onClick={() => setCurrentPage(Number(page))}
                    className={`px-3 py-1.5 rounded-md ${
                      currentPage === page
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    {page}
                  </button>
                );
              });
            })()}
            
            {/* Next button */}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
              className={`px-3 py-1.5 rounded-md ${
                currentPage === totalPages
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "hover:bg-muted"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          
          {/* Centered asset count text */}
          <div className="text-center text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(endIndex, filteredAssets.length)} of{" "}
            {filteredAssets.length} assets
          </div>
        </div>
      )}
    </div>
  );
}
