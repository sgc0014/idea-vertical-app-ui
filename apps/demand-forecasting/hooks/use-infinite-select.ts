import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface InfiniteSelectOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface InfiniteSelectConfig {
  /** Function to fetch data with pagination */
  fetchData: (params: { page: number; page_size: number; search?: string }) => Promise<{
    data: InfiniteSelectOption[];
    hasMore: boolean;
    total?: number;
  }>;
  /** Initial page size */
  pageSize?: number;
  /** Debounce delay for search in milliseconds */
  searchDebounceMs?: number;
  /** Whether to enable search functionality */
  enableSearch?: boolean;
  /** Whether to load data on initialization */
  loadOnInit?: boolean;
  /** Query key for cache invalidation */
  queryKey?: string[];
}

export interface UseInfiniteSelectReturn {
  /** All loaded options */
  options: InfiniteSelectOption[];
  /** Whether more data is available */
  hasMore: boolean;
  /** Whether currently loading */
  isLoading: boolean;
  /** Whether loading more data (for pagination) */
  isLoadingMore: boolean;
  /** Current search term */
  searchTerm: string;
  /** Function to set search term */
  setSearchTerm: (term: string) => void;
  /** Function to load more data */
  loadMore: () => Promise<void>;
  /** Function to refresh data */
  refresh: () => Promise<void>;
  /** Total count if available */
  total?: number;
}

export function useInfiniteSelect(config: InfiniteSelectConfig): UseInfiniteSelectReturn {
  const {
    fetchData,
    pageSize = 20,
    searchDebounceMs = 300,
    enableSearch = true,
    loadOnInit = true,
    queryKey,
  } = config;

  const queryClient = useQueryClient();
  const [options, setOptions] = useState<InfiniteSelectOption[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchTerm, setSearchTermState] = useState('');
  const [total, setTotal] = useState<number | undefined>();

  const currentPage = useRef(1);
  const searchTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const isInitialized = useRef(false);

  const loadData = useCallback(
    async (page: number, isLoadMore = false, search?: string) => {
      try {
        if (isLoadMore) {
          setIsLoadingMore(true);
        } else {
          setIsLoading(true);
        }

        const result = await fetchData({
          page,
          page_size: pageSize,
          search: enableSearch ? search ?? searchTerm : undefined,
        });

        if (isLoadMore) {
          setOptions(prev => [...prev, ...result.data]);
        } else {
          setOptions(result.data);
        }

        setHasMore(result.hasMore);
        setTotal(result.total);
      } catch (error) {
        console.error('Error loading data:', error instanceof Error ? error.message : error);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [fetchData, pageSize, enableSearch, searchTerm]
  );

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore) {
      return;
    }

    currentPage.current += 1;
    await loadData(currentPage.current, true);
  }, [hasMore, isLoadingMore, loadData]);

  const refresh = useCallback(async () => {
    currentPage.current = 1;
    await loadData(1, false);
  }, [loadData]);

  // Handle search with debouncing
  const setSearchTerm = useCallback(
    (term: string) => {
      setSearchTermState(term);

      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      searchTimeoutRef.current = setTimeout(() => {
        currentPage.current = 1;
        loadData(1, false, term);
      }, searchDebounceMs);
    },
    [searchDebounceMs, loadData]
  );

  // Listen for cache invalidations and refresh data
  useEffect(() => {
    if (!queryKey) return;

    const unsubscribe = queryClient.getQueryCache().subscribe(event => {
      if (event.type === 'removed' || event.type === 'updated') {
        const eventQueryKey = event.query.queryKey;

        if (
          Array.isArray(eventQueryKey) &&
          eventQueryKey.length >= queryKey.length &&
          queryKey.every((key, index) => eventQueryKey[index] === key)
        ) {
          refresh();
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [queryKey, queryClient, refresh]);

  // Initial load
  useEffect(() => {
    if (!isInitialized.current && loadOnInit) {
      isInitialized.current = true;
      loadData(1, false);
    }
  }, [loadData, loadOnInit]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return {
    options,
    hasMore,
    isLoading,
    isLoadingMore,
    searchTerm,
    setSearchTerm,
    loadMore,
    refresh,
    total,
  };
}
