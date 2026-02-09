import { useQuery, useMutation } from "@tanstack/react-query";
import { get, put, post } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { MainResponse } from "./types";

export interface CustomItem {
  id: string | null;
  item_number: string;
  item_sku: string;
  type_config_id: string | null;
  alpha: number;
  item_type: string;
}

// Hook to fetch custom items
export const useCustomItemsConfig = (
  endpoint?: string,
  options?: { enabled?: boolean }
) => {
  return useQuery<MainResponse<CustomItem[]>, Error>({
    queryKey: ["custom-items-config", endpoint],
    queryFn: async () => {
      if (!endpoint) {
        throw new Error("Endpoint is required");
      }
      return await get<MainResponse<CustomItem[]>>(endpoint);
    },
    enabled: options?.enabled !== false && !!endpoint,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to save custom items
export const useSaveCustomItemsConfig = () => {
  return useMutation<
    MainResponse<CustomItem[]>,
    Error,
    {
      endpoint: string;
      data: Omit<CustomItem, 'alpha'>[];
    }
  >({
    mutationFn: async ({ endpoint, data }) => {
      // Split items into create (no id) and update (has id) groups
      const itemsToCreate = data.filter((item) => !item.id);
      const itemsToUpdate = data.filter((item) => !!item.id);

      const promises: Promise<MainResponse<CustomItem[]>>[] = [];
      const operationTypes: string[] = [];

      // POST for new items (no id)
      if (itemsToCreate.length > 0) {
        promises.push(
          post<MainResponse<CustomItem[]>>(endpoint + '/bulk', {
            items: itemsToCreate,
          })
        );
        operationTypes.push(`creating ${itemsToCreate.length} item(s)`);
      }

      // PUT for existing items (has id)
      if (itemsToUpdate.length > 0) {
        promises.push(
          put<MainResponse<CustomItem[]>>(endpoint + '/bulk', {
            items: itemsToUpdate,
          })
        );
        operationTypes.push(`updating ${itemsToUpdate.length} item(s)`);
      }

      // If no items to save, return empty response
      if (promises.length === 0) {
        return {
          data: [],
          code: 200,
          message: 'No items to save',
        } as MainResponse<CustomItem[]>;
      }

      try {
        // Wait for all requests to complete
        const responses = await Promise.all(promises);

        // Combine all items from responses
        const allItems: CustomItem[] = [];
        responses.forEach((response) => {
          if (response.data && Array.isArray(response.data)) {
            allItems.push(...response.data);
          }
        });

        return {
          ...responses[0],
          data: allItems,
        };
      } catch (error: any) {
        // Provide more detailed error message
        const errorMessage = error?.message || 'Unknown error occurred';
        const operations = operationTypes.join(' and ');
        throw new Error(`Failed while ${operations}: ${errorMessage}`);
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate the query cache
      queryClient.invalidateQueries({
        queryKey: ["custom-items-config", variables.endpoint],
      });
    },
  });
};
