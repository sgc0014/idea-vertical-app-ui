import { useMemo } from 'react';
import { useGetApiDropdownData } from '@/hooks/data-fetching/useResources';

interface ApiDropdownData {
  data: any;
  isLoading: boolean;
}

interface UseApiDropdownOptions {
  endpoints: string[];
  maxEndpoints?: number;
}

export function useApiDropdown({ endpoints, maxEndpoints = 3 }: UseApiDropdownOptions) {
  // Limit the number of endpoints to avoid too many API calls
  const limitedEndpoints = useMemo(() => {
    return endpoints.slice(0, maxEndpoints).filter(endpoint => endpoint && endpoint.trim() !== '');
  }, [endpoints, maxEndpoints]);

  // Create individual hook calls for each endpoint
  const firstEndpoint = limitedEndpoints[0] || '';
  const secondEndpoint = limitedEndpoints[1] || '';
  const thirdEndpoint = limitedEndpoints[2] || '';

  const { data: firstApiData, isLoading: isFirstApiLoading } = useGetApiDropdownData(firstEndpoint);
  const { data: secondApiData, isLoading: isSecondApiLoading } =
    useGetApiDropdownData(secondEndpoint);
  const { data: thirdApiData, isLoading: isThirdApiLoading } = useGetApiDropdownData(thirdEndpoint);

  // Create a map of API data by endpoint
  const apiDataMap = useMemo(() => {
    const map = new Map<string, ApiDropdownData>();

    if (firstEndpoint) {
      map.set(firstEndpoint, { data: firstApiData, isLoading: isFirstApiLoading });
    }
    if (secondEndpoint) {
      map.set(secondEndpoint, { data: secondApiData, isLoading: isSecondApiLoading });
    }
    if (thirdEndpoint) {
      map.set(thirdEndpoint, { data: thirdApiData, isLoading: isThirdApiLoading });
    }

    return map;
  }, [
    firstEndpoint,
    secondEndpoint,
    thirdEndpoint,
    firstApiData,
    isFirstApiLoading,
    secondApiData,
    isSecondApiLoading,
    thirdApiData,
    isThirdApiLoading,
  ]);

  // Helper function to get options from API data
  const getOptionsFromApiData = (endpoint: string): Array<{ label: string; value: string }> => {
    const apiDataInfo = apiDataMap.get(endpoint);
    const apiData = apiDataInfo?.data;

    if (!apiData?.data) {
      return [];
    }

    // Handle different possible data structures
    if (Array.isArray(apiData.data)) {
      return apiData.data.map((item: { id: string; name: string }) => ({
        label: item.name,
        value: item.id,
      }));
    }

    // Handle the case where data has a nested structure like { projects: [...] }
    if (apiData.data.projects && Array.isArray(apiData.data.projects)) {
      return apiData.data.projects.map((item: { id: string; name: string }) => ({
        label: item.name,
        value: item.id,
      }));
    }

    // Handle the case where data has a nested data structure like { data: [...] }
    if (apiData.data.data && Array.isArray(apiData.data.data)) {
      return apiData.data.data.map((item: { id: string; name: string }) => ({
        label: item.name,
        value: item.id,
      }));
    }

    // Handle the case where data has a nested users structure like { users: [...] }
    if (apiData.data.users && Array.isArray(apiData.data.users)) {
      return apiData.data.users.map(
        (item: { id: string; full_name: string; username: string }) => ({
          label: item.full_name || item.username,
          value: item.id,
        })
      );
    }

    return [];
  };

  // Helper function to get loading state for a specific endpoint
  const getLoadingState = (endpoint: string): boolean => {
    const apiDataInfo = apiDataMap.get(endpoint);
    return apiDataInfo?.isLoading || false;
  };

  // Helper function to map IDs back to names for display
  const mapIdsToNames = (endpoint: string, ids: string | string[]): string => {
    const options = getOptionsFromApiData(endpoint);

    if (Array.isArray(ids)) {
      return ids
        .map(id => {
          const option = options.find(opt => opt.value === id);
          return option ? option.label : id;
        })
        .join(', ');
    } else {
      const option = options.find(opt => opt.value === ids);
      return option ? option.label : ids;
    }
  };

  return {
    apiDataMap,
    getOptionsFromApiData,
    getLoadingState,
    mapIdsToNames,
  };
}
