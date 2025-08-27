import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { X } from "lucide-react";
import DynamicChartRenderer from "../dynamic-chart-renderer";
import { executeCubeQuery } from "../../../lib/cubeApi";

interface DrilldownDialogProps {
  isOpen: boolean;
  onClose: () => void;
  drilldownConfig: any;
  data?: any;
}

const DrilldownDialog: React.FC<DrilldownDialogProps> = ({
  isOpen,
  onClose,
  drilldownConfig,
  data,
}) => {
  const [drilldownData, setDrilldownData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Debug drilldown config
  console.log("DrilldownDialog received config:", drilldownConfig);
  console.log("DrilldownDialog isOpen:", isOpen);

  useEffect(() => {
    console.log("DrilldownDialog useEffect triggered");
    console.log("drilldownConfig:", drilldownConfig);
    console.log("isOpen:", isOpen);

    if (isOpen && drilldownConfig?.data) {
      console.log("Starting to fetch drilldown data...");
      fetchDrilldownData();
    }
  }, [isOpen, drilldownConfig]);

  const fetchDrilldownData = async () => {
    if (!drilldownConfig?.data) return;

    setLoading(true);
    try {
      console.log("Drilldown config data:", drilldownConfig.data);

      const queryPromises = drilldownConfig.data.map(
        async (dataSource: any) => {
          if (dataSource.source === "cube" && dataSource.cubeQuery) {
            console.log("Executing drilldown query:", dataSource.cubeQuery);
            console.log("Query type:", typeof dataSource.cubeQuery);
            console.log("Query keys:", Object.keys(dataSource.cubeQuery));
            console.log("Query filters:", dataSource.cubeQuery.filters);
            console.log("Query measures:", dataSource.cubeQuery.measures);
            console.log(
              "Full cubeQuery object:",
              JSON.stringify(dataSource.cubeQuery, null, 2)
            );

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

            console.log("Safe query object:", safeQuery);

            const result = await executeCubeQuery(safeQuery);
            console.log("Drilldown query result:", result);
            return result;
          }
          return dataSource;
        }
      );

      const results = await Promise.all(queryPromises);
      console.log("All drilldown query results:", results);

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

      console.log("Transformed data for table:", transformedData);

      // Update the config with the fetched data
      const updatedConfig = {
        ...drilldownConfig.config,
        data: transformedData,
      };

      console.log(
        "Final updated config for DynamicChartRenderer:",
        updatedConfig
      );
      console.log("Config dataTableConfig:", updatedConfig.dataTableConfig);
      console.log("Config data length:", updatedConfig.data?.length);
      console.log("Config chartType:", updatedConfig.chartType);
      console.log("Config keys:", Object.keys(updatedConfig));

      setDrilldownData(updatedConfig);
    } catch (error) {
      console.error("Error fetching drilldown data:", error);
      console.error("Error details:", {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        drilldownConfig: drilldownConfig,
      });
    } finally {
      setLoading(false);
    }
  };

  if (!drilldownConfig) return null;

  const {
    title,
    description,
    chartType,
    config,
    size = "lg",
  } = drilldownConfig;

  console.log("DrilldownDialog render - drilldownConfig:", drilldownConfig);
  console.log("DrilldownDialog render - config:", config);
  console.log("DrilldownDialog render - drilldownData:", drilldownData);

  // Create a dashboard item structure for the drilldown
  const drilldownItem = {
    id: `drilldown-${Date.now()}`,
    type: chartType,
    title: title,
    description: description,
    config: config,
    position: { x: 0, y: 0, width: 12, height: 6 },
    isResizable: false,
    isDraggable: false,
    isEditable: false,
  };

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
              {console.log(
                "About to render DynamicChartRenderer with config:",
                {
                  chartType: chartType,
                  dataTableConfig:
                    drilldownData?.dataTableConfig ||
                    drilldownConfig.config.dataTableConfig,
                  data: drilldownData?.data || [],
                }
              )}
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
