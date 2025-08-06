import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/router';

type SortOrder = 'asc' | 'desc';

interface UseTableFilterOptions {
  defaultPageSize?: number;
  defaultSortBy?: string;
  defaultSortOrder?: SortOrder;
  enableUrlSync?: boolean;
  urlParamPrefix?: string;
}

export function useTableFilter({
  defaultPageSize = 10,
  defaultSortBy = '',
  defaultSortOrder = 'asc',
  enableUrlSync = false,
  urlParamPrefix = '',
}: UseTableFilterOptions) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const getParam = (key: string, fallback: string) => {
    if (!enableUrlSync) return fallback;
    const paramKey = urlParamPrefix ? `${urlParamPrefix}_${key}` : key;
    return searchParams.get(paramKey) || fallback;
  };

  const [currentPage, setCurrentPage] = useState(() =>
    enableUrlSync ? Number(getParam('page', '1')) : 1
  );
  const [searchQuery, setSearchQuery] = useState(() =>
    enableUrlSync ? getParam('search', '') : ''
  );
  const [sortBy, setSortBy] = useState(() =>
    enableUrlSync ? getParam('sortBy', defaultSortBy) : defaultSortBy
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>(() =>
    enableUrlSync ? (getParam('sortOrder', defaultSortOrder) as SortOrder) : defaultSortOrder
  );

  const pageSize = defaultPageSize;

  useEffect(() => {
    if (!enableUrlSync) return;

    const newParams = new URLSearchParams(searchParams.toString());

    newParams.set(urlParamPrefix ? `${urlParamPrefix}_page` : 'page', String(currentPage));
    newParams.set(urlParamPrefix ? `${urlParamPrefix}_search` : 'search', searchQuery);
    newParams.set(urlParamPrefix ? `${urlParamPrefix}_sortBy` : 'sortBy', sortBy);
    newParams.set(urlParamPrefix ? `${urlParamPrefix}_sortOrder` : 'sortOrder', sortOrder);

    // Remove empty params
    if (currentPage === 1) newParams.delete(urlParamPrefix ? `${urlParamPrefix}_page` : 'page');
    if (!searchQuery) newParams.delete(urlParamPrefix ? `${urlParamPrefix}_search` : 'search');
    if (!sortBy) newParams.delete(urlParamPrefix ? `${urlParamPrefix}_sortBy` : 'sortBy');
    if (sortOrder === defaultSortOrder) {
      newParams.delete(urlParamPrefix ? `${urlParamPrefix}_sortOrder` : 'sortOrder');
    }

    const newUrl = `${router.pathname}${newParams.toString() ? `?${newParams.toString()}` : ''}`;
    router.replace(newUrl, undefined, { shallow: true });
  }, [
    currentPage,
    searchQuery,
    sortBy,
    sortOrder,
    enableUrlSync,
    urlParamPrefix,
    router,
    searchParams,
    defaultSortOrder,
  ]);

  /**
   * Resets all filter controls to their default values
   */
  const resetControls = () => {
    setCurrentPage(1);
    setSearchQuery('');
    setSortBy(defaultSortBy);
    setSortOrder(defaultSortOrder);
  };

  /**
   * Handles sorting changes for table columns
   * @param column - The column to sort by
   * @param order - The sort order ('asc' or 'desc')
   */
  const handleSortingChange = (column: string, order: SortOrder) => {
    setSortBy(column);
    setSortOrder(order);
  };

  return {
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    pageSize,
    resetControls,
    handleSortingChange,
  };
}
