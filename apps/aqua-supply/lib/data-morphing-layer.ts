// Data Morphing Layer - Transforms Cube.js responses into chart-friendly formats

export interface CubeResponse {
  query: {
    measures: string[];
    dimensions: string[];
    segments: string[];
    filters: any[];
    timeDimensions: any[];
    order: any[];
    timezone: string;
  };
  data: any[];
  lastRefreshTime: string;
  annotation: {
    measures: {
      [key: string]: {
        title: string;
        shortTitle: string;
        type: string;
        drillMembers: any[];
        drillMembersGrouped: {
          measures: any[];
          dimensions: any[];
        };
      };
    };
    dimensions: { [key: string]: any };
    segments: { [key: string]: any };
    timeDimensions: { [key: string]: any };
  };
  dataSource: string;
  dbType: string;
  extDbType: string;
  external: boolean;
  slowQuery: boolean;
  total: number | null;
}

export interface NumberChartMorphedData {
  value: number;
  trendValue?: number;
  trendDirection?: "up" | "down" | "neutral";
  metadata: {
    measure: string;
    measureTitle: string;
    measureType: string;
  };
}

export interface AdvancedMetricsMorphedData {
  metrics: Array<{
    label: string;
    value: number | string;
    unit?: string;
    color?: string;
    isAnomaly?: boolean;
  }>;
  metadata: {
    measures: string[];
    measureTitles: string[];
  };
}

export interface DataTableMorphedData {
  columns: Array<{
    key: string;
    title: string;
    type: "text" | "number" | "percentage" | "status" | "badge" | "date";
  }>;
  rows: any[];
  metadata: {
    measures: string[];
    dimensions: string[];
    measureTitles: string[];
    dimensionTitles: string[];
  };
}

export type ChartType =
  | "number"
  | "advanced-metrics"
  | "data-table"
  | "lifecycle";

export interface FieldMapping {
  measurePattern: RegExp;
  unit: string;
  displayName: string;
}

export interface LifecycleCardConfig {
  id: string;
  title: string;
  metadata?: Record<string, any>;
}

export interface DataMorphingConfig {
  chartType: ChartType;
  chartConfig?: {
    fieldMappings?: Record<string, FieldMapping>;
    cardConfig?: LifecycleCardConfig;
  };
}

/**
 * Data Morphing Layer - Transforms Cube.js responses into chart-friendly formats
 */
export class DataMorphingLayer {
  /**
   * Morph Cube.js response into number chart format
   */
  static morphForNumberChart(
    cubeResponse: CubeResponse,
    config?: DataMorphingConfig
  ): NumberChartMorphedData {
    const { data, annotation } = cubeResponse;

    if (!data || data.length === 0) {
      return {
        value: 0,
        metadata: {
          measure: "",
          measureTitle: "",
          measureType: "number",
        },
      };
    }

    // Get the first measure from the query
    const measure = cubeResponse.query.measures[0];
    const measureData = data[0];
    const value = measureData[measure] || 0;

    // Get measure metadata with defensive programming
    const measureAnnotation = annotation?.measures?.[measure];
    const measureTitle = measureAnnotation?.title || measure;
    const measureType = measureAnnotation?.type || "number";

    return {
      value,
      metadata: {
        measure,
        measureTitle,
        measureType,
      },
    };
  }

  /**
   * Morph Cube.js response into advanced metrics format
   */
  static morphForAdvancedMetrics(
    cubeResponse: CubeResponse,
    config?: DataMorphingConfig
  ): AdvancedMetricsMorphedData {
    const { data, annotation } = cubeResponse;

    if (!data || data.length === 0) {
      return {
        metrics: [],
        metadata: {
          measures: [],
          measureTitles: [],
        },
      };
    }

    const measures = cubeResponse.query.measures;
    const measureTitles = measures.map(
      (measure) => annotation?.measures?.[measure]?.title || measure
    );

    // Transform each measure into a metric
    const metrics = measures.map((measure, index) => {
      const value = data[0]?.[measure] || 0;
      const measureAnnotation = annotation?.measures?.[measure];

      return {
        label: measureAnnotation?.title || measure,
        value,
        unit: "", // Could be extracted from annotation or config
        color: undefined, // Could be determined by config or value ranges
        isAnomaly: false, // Could be determined by business logic
      };
    });

    return {
      metrics,
      metadata: {
        measures,
        measureTitles,
      },
    };
  }

  /**
   * Morph Cube.js response into data table format
   */
  static morphForDataTable(
    cubeResponse: CubeResponse,
    config?: DataMorphingConfig
  ): DataTableMorphedData {
    const { data, annotation } = cubeResponse;

    if (!data || data.length === 0) {
      return {
        columns: [],
        rows: [],
        metadata: {
          measures: [],
          dimensions: [],
          measureTitles: [],
          dimensionTitles: [],
        },
      };
    }

    const measures = cubeResponse.query.measures;
    const dimensions = cubeResponse.query.dimensions;

    // Create columns from measures and dimensions
    const columns = [
      ...dimensions.map((dimension) => ({
        key: dimension,
        title: annotation?.dimensions?.[dimension]?.title || dimension,
        type: "text" as const,
      })),
      ...measures.map((measure) => ({
        key: measure,
        title: annotation?.measures?.[measure]?.title || measure,
        type: "number" as const,
      })),
    ];

    // Transform data into rows
    const rows = data.map((row) => {
      const transformedRow: any = {};

      // Add dimension values
      dimensions.forEach((dimension) => {
        transformedRow[dimension] = row[dimension] || "";
      });

      // Add measure values
      measures.forEach((measure) => {
        transformedRow[measure] = row[measure] || 0;
      });

      return transformedRow;
    });

    const measureTitles = measures.map(
      (measure) => annotation?.measures?.[measure]?.title || measure
    );
    const dimensionTitles = dimensions.map(
      (dimension) => annotation?.dimensions?.[dimension]?.title || dimension
    );

    return {
      columns,
      rows,
      metadata: {
        measures,
        dimensions,
        measureTitles,
        dimensionTitles,
      },
    };
  }

  /**
   * Morph Cube.js response for lifecycle charts
   */
  static morphForLifecycleChart(
    cubeResponse: CubeResponse,
    config?: DataMorphingConfig
  ): {
    cards: Array<{
      id: string;
      title: string;
      values: Record<string, any>;
      metadata: Record<string, any>;
    }>;
    metadata: {
      measures: string[];
      dimensions: string[];
      measureTitles: string[];
      dimensionTitles: string[];
    };
  } {
    // Handle null/undefined cubeResponse
    if (!cubeResponse || !cubeResponse.data) {
      return {
        cards: [],
        metadata: {
          measures: [],
          dimensions: [],
          measureTitles: [],
          dimensionTitles: [],
        },
      };
    }

    // Extract data from Cube.js response
    const firstRecord = cubeResponse.data[0];
    if (!firstRecord) {
      return {
        cards: [],
        metadata: {
          measures: cubeResponse.query.measures,
          dimensions: cubeResponse.query.dimensions,
          measureTitles: cubeResponse.query.measures.map(
            (measure) =>
              cubeResponse.annotation.measures[measure]?.title || measure
          ),
          dimensionTitles: cubeResponse.query.dimensions.map(
            (dimension) =>
              cubeResponse.annotation.dimensions[dimension]?.title || dimension
          ),
        },
      };
    }

    // Get field mappings from config or use defaults
    const fieldMappings = config?.chartConfig?.fieldMappings || {
      value1: { measurePattern: /.*/, unit: "", displayName: "Value 1" },
    };

    // Extract values dynamically based on field mappings
    const extractedValues: Record<string, any> = {};
    const metadata: Record<string, any> = {};

    Object.entries(fieldMappings).forEach(
      ([valueKey, mapping]: [string, FieldMapping]) => {
        const measure = cubeResponse.query.measures.find((m) =>
          mapping.measurePattern.test(m)
        );
        if (measure) {
          let value = firstRecord[measure] || 0;

          // Handle unit formatting - don't add % for percentage values, let component handle it
          if (
            mapping.unit &&
            mapping.unit !== "%" &&
            typeof value === "number"
          ) {
            value = `${value}${mapping.unit}`;
          } else if (
            mapping.unit &&
            mapping.unit !== "%" &&
            typeof value === "string" &&
            !value.includes(mapping.unit)
          ) {
            value = `${value}${mapping.unit}`;
          }

          extractedValues[valueKey] = value;
          metadata[`${valueKey}_label`] = mapping.displayName;
          metadata[`${valueKey}_unit`] = mapping.unit;
        } else {
          // Set default values if measure not found
          extractedValues[valueKey] =
            mapping.unit && mapping.unit !== "%" ? `0${mapping.unit}` : 0;
          metadata[`${valueKey}_label`] = mapping.displayName;
          metadata[`${valueKey}_unit`] = mapping.unit;
        }
      }
    );

    // Get card configuration from config
    const cardConfig = config?.chartConfig?.cardConfig || {
      id: "lifecycle-card",
      title: "Lifecycle Stage",
      metadata: {},
    };

    // Create a single card from the data
    const card = {
      id: cardConfig.id,
      title: cardConfig.title,
      values: extractedValues,
      metadata: {
        ...metadata,
        ...cardConfig.metadata,
      },
    };

    return {
      cards: [card],
      metadata: {
        measures: cubeResponse.query.measures,
        dimensions: cubeResponse.query.dimensions,
        measureTitles: cubeResponse.query.measures.map(
          (measure) =>
            cubeResponse.annotation.measures[measure]?.title || measure
        ),
        dimensionTitles: cubeResponse.query.dimensions.map(
          (dimension) =>
            cubeResponse.annotation.dimensions[dimension]?.title || dimension
        ),
      },
    };
  }

  /**
   * Main morphing function that routes to appropriate transformer based on chart type
   */
  static morph(
    cubeResponse: CubeResponse,
    config: DataMorphingConfig
  ):
    | NumberChartMorphedData
    | AdvancedMetricsMorphedData
    | DataTableMorphedData
    | ReturnType<typeof DataMorphingLayer.morphForLifecycleChart> {
    switch (config.chartType) {
      case "number":
        return this.morphForNumberChart(cubeResponse, config);
      case "advanced-metrics":
        return this.morphForAdvancedMetrics(cubeResponse, config);
      case "data-table":
        return this.morphForDataTable(cubeResponse, config);
      case "lifecycle":
        return this.morphForLifecycleChart(cubeResponse, config);
      default:
        throw new Error(`Unsupported chart type: ${config.chartType}`);
    }
  }

  /**
   * Unified morphing function that returns a generic result object
   */
  static morphUnified(
    cubeResponse: CubeResponse,
    config: DataMorphingConfig
  ): {
    chartType: ChartType;
    data: any;
    metadata: any;
    trend?: { trendValue?: number; trendDirection?: "up" | "down" | "neutral" };
  } {
    switch (config.chartType) {
      case "number": {
        const morphedData = this.morphForNumberChart(cubeResponse, config);
        return {
          chartType: "number",
          data: morphedData.value,
          metadata: morphedData.metadata,
        };
      }
      case "advanced-metrics": {
        const morphedData = this.morphForAdvancedMetrics(cubeResponse, config);
        return {
          chartType: "advanced-metrics",
          data: morphedData.metrics,
          metadata: morphedData.metadata,
        };
      }
      case "data-table": {
        const morphedData = this.morphForDataTable(cubeResponse, config);
        return {
          chartType: "data-table",
          data: { columns: morphedData.columns, rows: morphedData.rows },
          metadata: morphedData.metadata,
        };
      }
      case "lifecycle": {
        const morphedData = this.morphForLifecycleChart(cubeResponse, config);
        return {
          chartType: "lifecycle",
          data: morphedData.cards,
          metadata: morphedData.metadata,
        };
      }
      default:
        throw new Error(`Unsupported chart type: ${config.chartType}`);
    }
  }

  /**
   * Utility function to extract trend data from previous period response
   */
  static calculateTrend(
    currentResponse: CubeResponse,
    previousResponse?: CubeResponse
  ): { trendValue?: number; trendDirection?: "up" | "down" | "neutral" } {
    if (!previousResponse || !currentResponse.data || !previousResponse.data) {
      return {};
    }

    const currentMeasure = currentResponse.query.measures[0];
    const currentValue = currentResponse.data[0]?.[currentMeasure] || 0;
    const previousValue = previousResponse.data[0]?.[currentMeasure] || 0;

    if (previousValue === 0) {
      return {};
    }

    const trendValue = ((currentValue - previousValue) / previousValue) * 100;
    const trendDirection =
      trendValue > 0 ? "up" : trendValue < 0 ? "down" : "neutral";

    return { trendValue, trendDirection };
  }

  /**
   * Extract unique dimension values for filter components
   * This transforms Cube.js response data into filter-friendly format
   */
  static morphForFilter(
    cubeResponse: CubeResponse,
    dimensionKey: string
  ): Array<{ label: string; value: string }> {
    const { data, annotation } = cubeResponse;

    if (!data || data.length === 0) {
      return [];
    }

    // Extract unique values from the specified dimension
    const uniqueValues = new Set<string>();
    const filterOptions: Array<{ label: string; value: string }> = [];

    data.forEach((row) => {
      const dimensionValue = row[dimensionKey];
      if (
        dimensionValue !== undefined &&
        dimensionValue !== null &&
        dimensionValue !== ""
      ) {
        // Handle cases where multiple values are comma-separated
        if (
          typeof dimensionValue === "string" &&
          dimensionValue.includes(",")
        ) {
          const splitValues = dimensionValue.split(",").map((v) => v.trim());
          splitValues.forEach((value) => {
            if (value && !uniqueValues.has(value)) {
              uniqueValues.add(value);
              filterOptions.push({
                label: value,
                value: value,
              });
            }
          });
        } else {
          const value = String(dimensionValue);
          if (!uniqueValues.has(value)) {
            uniqueValues.add(value);
            filterOptions.push({
              label: value,
              value: value,
            });
          }
        }
      }
    });

    // Sort by value for consistent ordering
    return filterOptions.sort((a, b) => a.value.localeCompare(b.value));
  }

  /**
   * Convert Cube.js measure names to human-readable labels
   * This transforms technical measure names like "INDENT_GRN.total_indent_quantity"
   * into readable labels like "Total Indent Quantity"
   */
  static processMeasureLabels(measures: string[]): Record<string, string> {
    const measureLabels: Record<string, string> = {};

    measures.forEach((measure: string) => {
      // Extract the last part of the measure name (after the last dot)
      const measureName = measure.split(".").pop() || measure;

      // Convert to human-readable format
      const humanReadable = measureName
        .split("_")
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

      measureLabels[measure] = humanReadable;
    });

    return measureLabels;
  }

  /**
   * Extract units from Cube.js measure names
   * This analyzes measure names to determine appropriate units
   */
  static extractUnitFromMeasure(measure: string): string {
    const measureName = measure.toLowerCase();
    
    // Check for common unit patterns in measure names
    if (measureName.includes('quantity') || measureName.includes('weight') || measureName.includes('amount')) {
      return 'kg';
    }
    if (measureName.includes('yield') || measureName.includes('percentage') || measureName.includes('rate')) {
      return '%';
    }
    if (measureName.includes('count') || measureName.includes('number')) {
      return '';
    }
    if (measureName.includes('time') || measureName.includes('duration')) {
      return 'h';
    }
    if (measureName.includes('price') || measureName.includes('cost')) {
      return '$';
    }
    if (measureName.includes('temperature')) {
      return '°C';
    }
    if (measureName.includes('volume')) {
      return 'L';
    }
    
    // Default unit
    return '';
  }

  /**
   * Utility function to validate Cube.js response format
   */
  static validateCubeResponse(response: any): response is CubeResponse {
    return (
      response &&
      typeof response === "object" &&
      response.query &&
      Array.isArray(response.data) &&
      response.annotation &&
      typeof response.lastRefreshTime === "string"
    );
  }
}

// Export convenience functions
export const morphData = DataMorphingLayer.morph.bind(DataMorphingLayer);
export const calculateTrend =
  DataMorphingLayer.calculateTrend.bind(DataMorphingLayer);
export const validateCubeResponse =
  DataMorphingLayer.validateCubeResponse.bind(DataMorphingLayer);
export const morphForFilter =
  DataMorphingLayer.morphForFilter.bind(DataMorphingLayer);
export const processMeasureLabels =
  DataMorphingLayer.processMeasureLabels.bind(DataMorphingLayer);
export const extractUnitFromMeasure =
  DataMorphingLayer.extractUnitFromMeasure.bind(DataMorphingLayer);
