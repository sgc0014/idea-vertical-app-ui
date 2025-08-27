import React, { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DynamicChartRenderer from "../dynamic-chart-renderer";
import { executeCubeQuery } from "../../../lib/cubeApi";

interface DrilldownDialogProps {
  isOpen: boolean;
  onClose: () => void;
  drilldownConfig: any;
}

const DrilldownDialog: React.FC<DrilldownDialogProps> = ({
  isOpen,
  onClose,
  drilldownConfig,
}) => {
  const [drilldownData, setDrilldownData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchDrilldownData = useCallback(async () => {
    if (!drilldownConfig?.data) return;

    setLoading(true);
    try {
      const queryPromises = drilldownConfig.data.map(
        async (dataSource: any) => {
          if (dataSource.source === "cube" && dataSource.cubeQuery) {
            // Ensure the query has required properties
            const safeQuery = {
              measures: dataSource.cubeQuery.measures || [],
              dimensions: dataSource.cubeQuery.dimensions || [],
              filters: dataSource.cubeQuery.filters || [],
              timeDimensions: dataSource.cubeQuery.timeDimensions || [],
              segments: dataSource.cubeQuery.segments || [],
              order: dataSource.cubeQuery.order || {},
              limit: dataSource.cubeQuery.limit || 5000,
            };

            const result = await executeCubeQuery(safeQuery);
            return result;
          }
          return dataSource;
        }
      );

      const results = await Promise.all(queryPromises);

      // Transform the Cube.js response data for the data table
      let transformedData = [];
      if (results.length > 0 && results[0]?.data) {
        transformedData = results[0].data.map((row: any) => {
          // Transform the data to match the column keys
          const transformedRow: any = {};
          Object.keys(row).forEach((key) => {
            // Extract the column name from the full dimension path
            const columnName = key.split(".").pop();
            if (columnName) {
              transformedRow[columnName] = row[key];
            }
          });
          return transformedRow;
        });
      }

      // Update the config with the fetched data
      const updatedConfig = {
        ...drilldownConfig.config,
        data: transformedData,
      };

      setDrilldownData(updatedConfig);
    } catch {
      // Handle error silently for now
      // Could add error state handling here if needed
    } finally {
      setLoading(false);
    }
  }, [drilldownConfig]);

  useEffect(() => {
    if (isOpen && drilldownConfig?.data) {
      fetchDrilldownData();
    }
  }, [isOpen, drilldownConfig, fetchDrilldownData]);

  if (!drilldownConfig) return null;

  const { chartType } = drilldownConfig;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] overflow-hidden">
        <div className="flex-1 overflow-y-auto pt-8">
          {loading ? (
            <div className="flex flex-col h-full">
              {/* Header skeleton */}
              <div className="mb-6">
                <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>

              {/* Table header skeleton */}
              <div className="border-b border-gray-200 pb-3 mb-4">
                <div className="grid grid-cols-4 gap-4">
                  <div className="h-5 bg-gray-200 rounded"></div>
                  <div className="h-5 bg-gray-200 rounded"></div>
                  <div className="h-5 bg-gray-200 rounded"></div>
                  <div className="h-5 bg-gray-200 rounded"></div>
                </div>
              </div>

              {/* Table rows skeleton */}
              <div className="space-y-3">
                {[...Array(8)].map((_, index) => (
                  <div key={index} className="grid grid-cols-4 gap-4">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>

              {/* Pagination skeleton */}
              <div className="mt-6 pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="flex space-x-2">
                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <DynamicChartRenderer
                config={{
                  chartType: chartType,
                  dataTableConfig:
                    drilldownData?.dataTableConfig ||
                    drilldownConfig.config.dataTableConfig,
                  data: drilldownData?.data || [],
                }}
                className="min-h-0"
                style={{ width: "100%", minHeight: "400px" }}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DrilldownDialog;
