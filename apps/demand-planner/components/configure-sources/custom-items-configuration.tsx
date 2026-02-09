"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, Loader2, ChevronUp, ChevronDown, Search } from "lucide-react";
import {
  useCustomItemsConfig,
  useSaveCustomItemsConfig,
  CustomItem,
} from "@/hooks/data-fetching/useCustomItemsConfig";
import { useCustomLogicConfig } from "@/hooks/data-fetching/useCustomLogicConfig";
import { useToast } from "@/hooks/use-toast";

interface CustomItemsConfigurationProps {
  modelId: string;
  endpoint?: string;
  customLogicConfigEndpoint?: string;
  disabled?: boolean;
  description?: string;
}

// Helper function to create unique identifier from item_number and item_sku
const getItemKey = (item: CustomItem): string => {
  return `${item.item_number || ''}_${item.item_sku || ''}`;
};

// Helper function to check if two items are different
const isItemChanged = (current: CustomItem, original: CustomItem): boolean => {
  return (
    current.item_type !== original.item_type ||
    current.type_config_id !== original.type_config_id
  );
};

export default function CustomItemsConfiguration({
  modelId,
  endpoint,
  customLogicConfigEndpoint,
  disabled = false,
  description,
}: CustomItemsConfigurationProps) {
  const { toast } = useToast();
  const { data, isLoading, error } = useCustomItemsConfig(endpoint, {
    enabled: !!endpoint && !!modelId,
  });
  const { data: customLogicData } = useCustomLogicConfig(
    customLogicConfigEndpoint,
    {
      enabled: !!customLogicConfigEndpoint && !!modelId,
    }
  );
  const saveMutation = useSaveCustomItemsConfig();

  const [configs, setConfigs] = useState<CustomItem[]>([]);
  const [originalConfigs, setOriginalConfigs] = useState<CustomItem[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Initialize configs from API data
  useEffect(() => {
    if (data?.data) {
      setConfigs([...data.data]);
      setOriginalConfigs([...data.data]);
      setHasChanges(false);
    }
  }, [data]);

  // Filter items based on search query
  const filteredConfigs = useMemo(() => {
    if (!searchQuery.trim()) return configs;

    const query = searchQuery.toLowerCase();
    return configs.filter(
      (item) =>
        item.item_number?.toLowerCase().includes(query) ||
        item.item_sku?.toLowerCase().includes(query) ||
        item.item_type?.toLowerCase().includes(query)
    );
  }, [configs, searchQuery]);

  // Paginate filtered items
  const paginatedConfigs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredConfigs.slice(startIndex, endIndex);
  }, [filteredConfigs, currentPage]);

  const totalPages = Math.ceil(filteredConfigs.length / itemsPerPage);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Get unique item types from custom logic config
  const itemTypeOptions = useMemo(() => {
    if (!customLogicData?.data) return [];
    return Array.from(
      new Set(customLogicData.data.map((config) => config.item_type))
    ).sort();
  }, [customLogicData]);

  // Check if there are any changes by comparing current configs with original
  useEffect(() => {
    if (originalConfigs.length === 0) {
      setHasChanges(false);
      return;
    }

    const hasAnyChanges = configs.some((currentItem) => {
      const originalItem = originalConfigs.find(
        (orig) => getItemKey(orig) === getItemKey(currentItem)
      );
      return originalItem ? isItemChanged(currentItem, originalItem) : false;
    });

    setHasChanges(hasAnyChanges);
  }, [configs, originalConfigs]);



  const handleItemNumberChange = (index: number, value: string) => {
    if (disabled) return;

    const paginatedItem = paginatedConfigs[index];
    const itemKey = getItemKey(paginatedItem);
    const actualIndex = configs.findIndex(
      (item) => getItemKey(item) === itemKey
    );

    if (actualIndex === -1) return;

    const updated = [...configs];
    updated[actualIndex] = {
      ...updated[actualIndex],
      item_number: value,
    };
    setConfigs(updated);
  };

  const handleItemSkuChange = (index: number, value: string) => {
    if (disabled) return;

    const paginatedItem = paginatedConfigs[index];
    const itemKey = getItemKey(paginatedItem);
    const actualIndex = configs.findIndex(
      (item) => getItemKey(item) === itemKey
    );

    if (actualIndex === -1) return;

    const updated = [...configs];
    updated[actualIndex] = {
      ...updated[actualIndex],
      item_sku: value,
    };
    setConfigs(updated);
  };

  const handleItemTypeChange = (index: number, value: string) => {
    if (disabled) return;

    const paginatedItem = paginatedConfigs[index];
    const itemKey = getItemKey(paginatedItem);
    const actualIndex = configs.findIndex(
      (item) => getItemKey(item) === itemKey
    );

    if (actualIndex === -1) return;

    // Find the corresponding type_config_id from custom logic config
    const typeConfig = customLogicData?.data?.find(
      (config) => config.item_type === value
    );

    const updated = [...configs];
    updated[actualIndex] = {
      ...updated[actualIndex],
      item_type: value,
      type_config_id: typeConfig?.id || updated[actualIndex].type_config_id,
    };
    setConfigs(updated);
  };

  const handleSave = async () => {
    if (!endpoint || disabled || !hasChanges || isSaving) return;

    // Find changed items by comparing current configs with original configs
    const changedItems: CustomItem[] = [];
    
    configs.forEach((currentItem) => {
      const originalItem = originalConfigs.find(
        (orig) => getItemKey(orig) === getItemKey(currentItem)
      );
      
      if (originalItem && isItemChanged(currentItem, originalItem)) {
        changedItems.push(currentItem);
      }
    });

    if (changedItems.length === 0) {
      setHasChanges(false);
      return;
    }

    // Validate that items have required fields
    const invalidItems = changedItems.filter(
      (item) => !item.item_number || !item.item_sku || !item.item_type
    );

    if (invalidItems.length > 0) {
      toast({
        title: "Validation Error",
        description: "Some items are missing required fields (item number, SKU, or type).",
        variant: "destructive",
      });
      return;
    }

    // Exclude alpha from the payload
    const itemsToSave: Omit<CustomItem, 'alpha'>[] = changedItems.map((item) => ({
      id: item.id,
      item_number: item.item_number,
      item_sku: item.item_sku,
      type_config_id: item.type_config_id,
      item_type: item.item_type,
    }));

    setIsSaving(true);
    try {
      await saveMutation.mutateAsync({
        endpoint,
        data: itemsToSave,
      });
      // Update original configs with the saved changes
      const updatedOriginals = originalConfigs.map((orig) => {
        const changed = changedItems.find(
          (changed) => getItemKey(changed) === getItemKey(orig)
        );
        return changed || orig;
      });
      setOriginalConfigs(updatedOriginals);
      setHasChanges(false);
      toast({
        title: "Success",
        description: `${changedItems.length} item(s) saved successfully.`,
      });
    } catch (error: any) {
      // Error is already handled in the hook with detailed message
      toast({
        title: "Error",
        description: error?.message || "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
      // Keep hasChanges as true so user can retry
    } finally {
      setIsSaving(false);
    }
  };

  if (!endpoint) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
          Items configuration endpoint not specified.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <p className="text-sm text-red-500 dark:text-red-400">
          Error loading items configuration: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {description}
        </p>
      )}

      <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
        {/* Header with Collapse */}
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              )}
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Items Configuration ({configs.length} items)
              </h4>
            </button>
            {!disabled && (
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
                className="h-8"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="bg-white dark:bg-gray-900">
            {/* Search Bar */}
            {configs.length > 0 && (
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by item number, SKU, or type..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-transparent"
                  />
                </div>
              </div>
            )}

            {configs.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No items found.
                </p>
              </div>
            ) : filteredConfigs.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No items match your search.
                </p>
              </div>
            ) : (
              <>
                {/* Table Header */}
                <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-700 dark:text-gray-300">
                    <div className="col-span-4">Item Number</div>
                    <div className="col-span-4">Item SKU</div>
                    <div className="col-span-4">Item Type</div>
                     </div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[500px] overflow-y-auto">
                  {paginatedConfigs.map((config, index) => (
                    <div
                      key={getItemKey(config)}
                      className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="grid grid-cols-12 gap-4 items-center">
                        <div className="col-span-4">
                          <Input
                            type="text"
                            value={config.item_number}
                            disabled={true}
                            onChange={(e) =>
                              handleItemNumberChange(index, e.target.value)
                            }
                            className="bg-transparent w-full"
                          />
                        </div>
                        <div className="col-span-4">
                          <Input
                            type="text"
                            value={config.item_sku}
                            disabled={true}
                            onChange={(e) =>
                              handleItemSkuChange(index, e.target.value)
                            }
                            className="bg-transparent w-full"
                          />
                        </div>
                        <div className="col-span-4">
                          <Select
                            value={config.item_type}
                            onValueChange={(value) =>
                              handleItemTypeChange(index, value)
                            }
                            disabled={disabled || itemTypeOptions.length === 0}
                          >
                            <SelectTrigger className="bg-transparent w-full h-9">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {itemTypeOptions.map((itemType) => (
                                <SelectItem key={itemType} value={itemType}>
                                  {itemType}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                     
                      
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                      {Math.min(currentPage * itemsPerPage, filteredConfigs.length)}{" "}
                      of {filteredConfigs.length} items
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1 || disabled}
                        className="h-8"
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-gray-600 dark:text-gray-400 px-2">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages || disabled}
                        className="h-8"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
