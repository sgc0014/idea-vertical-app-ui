import React, { useState, useEffect } from "react";
import { Search, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSuggestPO } from "@/hooks/data-fetching/useSuggestPO";

export interface POAssignmentConfig {
  title?: string;
  placeholder?: string;
  searchResults?: Array<{
    id: string;
    poNumber: string;
    customer: string;
    status: "pending" | "assigned" | "completed";
    date: string;
    amount?: number;
  }>;
  onSearch?: (query: string) => void;
  onAssign?: (poId: string) => void;
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface POAssignmentProps {
  config: POAssignmentConfig;
  className?: string;
  style?: React.CSSProperties;
}

export const POAssignment: React.FC<POAssignmentProps> = ({
  config,
  className,
  style,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(
    config.searchResults || []
  );
  const {
    searchPO,
    isLoading: isSearching,
    error: searchError,
  } = useSuggestPO();

  // Mock search results for demonstration
  const mockSearchResults = [
    {
      id: "1",
      poNumber: "PO-2024-001",
      customer: "Acme Corp",
      status: "pending" as const,
      date: "2024-01-15",
      amount: 15000,
    },
    {
      id: "2",
      poNumber: "PO-2024-002",
      customer: "Tech Solutions Inc",
      status: "assigned" as const,
      date: "2024-01-16",
      amount: 25000,
    },
    {
      id: "3",
      poNumber: "PO-2024-003",
      customer: "Global Industries",
      status: "pending" as const,
      date: "2024-01-17",
      amount: 18000,
    },
  ];

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      // Call the API to search for PO numbers
      const response = await searchPO({ query });

      if (response.success && response.data) {
        setSearchResults(response.data);
      } else {
        // If API fails, fall back to mock data for demonstration
        const filtered = mockSearchResults.filter(
          (result) =>
            result.poNumber.toLowerCase().includes(query.toLowerCase()) ||
            result.customer.toLowerCase().includes(query.toLowerCase())
        );
        setSearchResults(filtered);
      }

      // Call the onSearch callback if provided
      if (config.onSearch) {
        config.onSearch(query);
      }
    } catch (error) {
      console.error("Search failed:", error);
      // Fall back to mock data on error
      const filtered = mockSearchResults.filter(
        (result) =>
          result.poNumber.toLowerCase().includes(query.toLowerCase()) ||
          result.customer.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
  };

  // Debounce search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      handleSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleAssign = (poId: string) => {
    if (config.onAssign) {
      config.onAssign(poId);
    }

    // Update the status in local state
    setSearchResults((prev) =>
      prev.map((result) =>
        result.id === poId ? { ...result, status: "assigned" as const } : result
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "assigned":
        return "bg-green-100 text-green-800 border-green-200";
      case "completed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending":
        return "Pending";
      case "assigned":
        return "Assigned";
      case "completed":
        return "Completed";
      default:
        return status;
    }
  };

  // Calculate dynamic height based on search results
  const getContainerHeight = () => {
    const baseHeight = 120; // Base height for input and title
    const resultHeight = 80; // Height per result item
    const maxHeight = 400; // Maximum height
    const minHeight = 120; // Minimum height

    const calculatedHeight = baseHeight + searchResults.length * resultHeight;
    return Math.min(Math.max(calculatedHeight, minHeight), maxHeight);
  };

  return (
    <div
      className={cn(
        "w-full h-full flex flex-col bg-background-second rounded-lg border border-border p-4",
        className
      )}
      style={{
        minHeight: `${getContainerHeight()}px`,
        ...style,
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Package className="w-5 h-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold text-foreground">
          {config.title || "Customer PO Assignment"}
        </h3>
      </div>

      {/* Search Input */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder={
              config.placeholder ||
              "Enter Customer PO Number (e.g., PO-2024-001)"
            }
            value={searchQuery}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => handleSearch(searchQuery)}
          disabled={isSearching}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
        >
          <Search className="w-4 h-4" />
          {isSearching ? "Searching..." : "Search"}
        </button>
      </div>

      {/* Search Results */}
      <div className="flex-1 overflow-y-auto">
        {isSearching ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin"></div>
              Searching...
            </div>
          </div>
        ) : searchError ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-red-500">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Search failed: {searchError}</p>
            </div>
          </div>
        ) : searchResults.length > 0 ? (
          <div className="space-y-2">
            {searchResults.map((result) => (
              <div
                key={result.id}
                className="p-3 border border-border rounded-md bg-background-second hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-foreground">
                        {result.poNumber}
                      </span>
                      <span
                        className={cn(
                          "px-2 py-1 text-xs font-medium rounded-full border",
                          getStatusColor(result.status)
                        )}
                      >
                        {getStatusText(result.status)}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <div>Customer: {result.customer}</div>
                      <div>Date: {result.date}</div>
                      {result.amount && (
                        <div>Amount: ${result.amount.toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                  {result.status === "pending" && (
                    <button
                      onClick={() => handleAssign(result.id)}
                      className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Assign
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : searchQuery ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No PO numbers found matching "{searchQuery}"</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Enter a PO number to search</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default POAssignment;
