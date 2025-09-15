import { useProjectContext } from "@/contexts/project-context";
import { MainResponse } from "@/hooks/data-fetching/types";
import {
  BulkUpdateSemanticOrRelationsPayload,
  BulkUpdateType,
  CreateKnowledgeBaseData,
  DBEnginePayload,
  DBEngineType,
  DBTablesList,
  DBTablesListPayload,
  GetSampleDataPayload,
  KnowledgeBaseDetail,
  KnowledgeBaseType,
  LimitedTableSemanticData,
  MageTriggerSectionType,
  SaveDBEnglineTablesPayload,
  SemanticAnalysisStatusUpdate,
  SemanticResponse,
  TableRelationshipData,
  TableSemanticData,
  TestDBConnectionPayload,
  UpdateDBCredentialsPayload,
  UpdateDBStructurePayload,
  useBulkUpdateSemanticsOrRelations,
  useCreateKnowledgeBase,
  useCreateStructuredKBResource,
  useExecuteMageTrigger,
  useGetDBEngines,
  useGetKnowledgeBase,
  useGetSampleData,
  useGetTableSemanticsAndRelationship,
  useGetTableSemanticsLimited,
  useListAllDBEngineTables,
  useSaveSelectedDBTables,
  useTestDBConnection,
  useUpdateDBCredentials,
  useUpdateDBStructures,
  useUpdateKnowledgeBase,
  useUpdateSemanticAnalysisStatus,
} from "@/hooks/data-fetching/useKnowledgebase";
import { useTableSelector } from "@/hooks/use-table-selector";
import { toast } from "@/hooks/use-toast";
import queryClient from "@/lib/query-client";
import { QueryObserverResult, RefetchOptions } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { Key } from "lucide-react";
import { useRouter } from "next/router";
import type { JSX } from "react";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export enum DatabaseColumnType {
  VARCHAR = "varchar",
  ENUM = "enum",
  INT = "int",
  DATETIME = "datetime",
  TIMESTAMP = "timestamp",
  UUID = "uuid",
  TINYINT = "tinyint",
  DECIMAL = "decimal",
  OTHER = "other",
}

export enum RelationshipType {
  ONE_TO_ONE = "ONE_TO_ONE",
  MANY_TO_ONE = "MANY_TO_ONE",
  MANY_TO_MANY = "MANY_TO_MANY",
  ONE_TO_MANY = "ONE_TO_MANY",
}
export enum EnhancementStatus {
  inComplete = "incomplete",
  inProgress = "inprogress",
  completed = "completed",
}
export enum columnNamePreferenceEnum {
  COLUMN_NAME = "COLUMN_NAME",
  ALIAS_NAME = "ALIAS_NAME",
}
export const BusinessContext = [
  {
    title: "Finance",
    context:
      "Customers open various types of accounts (savings, current, investment), and we track account balances, transaction history, interest accrual, and compliance flags. We generate monthly statements and monitor for fraudulent activity via transaction pattern analysis.",
  },
  {
    title: "Healthcare",
    context:
      "Patients schedule appointments, undergo diagnostics, and receive treatments. Each visit logs procedures, medications, billing codes, and follow-up tasks. Insurance claims are submitted and reconciled per provider agreements.",
  },
  {
    title: "Logistics",
    context:
      "Shipments are created from customer orders and routed via optimal paths. Packages are scanned at checkpoints, and real-time tracking updates are provided. We log delivery success/failure and compute SLA compliance per client.",
  },
];

export const relationshipTypeOptions = [
  {
    value: RelationshipType.ONE_TO_ONE,
    label: "One-to-one",
    connectionEdge: "DbConnectionOneToOneEdge",
  },
  {
    value: RelationshipType.MANY_TO_ONE,
    label: "Many-to-one",
    connectionEdge: "DbConnectionManyToOneEdge",
  },
  {
    value: RelationshipType.MANY_TO_MANY,
    label: "Many-to-many",
    connectionEdge: "DbConnectionManyToManyEdge",
  },
  {
    value: RelationshipType.ONE_TO_MANY,
    label: "One-to-many",
    connectionEdge: "DbConnectionOneToManyEdge",
  },
];

export const columnNamePreferenceList = [
  {
    value: columnNamePreferenceEnum.COLUMN_NAME,
    label: "Column name",
  },
  {
    value: columnNamePreferenceEnum.ALIAS_NAME,
    label: "Alias Name",
  },
  ,
];

export interface IKnowledgeBaseContext {
  knowledgebaseData: Partial<KnowledgeBaseDetail>;
  setKnowledgebaseData: Dispatch<SetStateAction<Partial<KnowledgeBaseDetail>>>;
  dbTables: DBTablesList[];
  limitedSemanticData: LimitedTableSemanticData[];
  setDbTables: Dispatch<SetStateAction<DBTablesList[]>>;
  resetKnowledgebaseData: () => void;
  isKnowledgeBaseLoading: boolean;
  isCreateKnowledgeBase: boolean;
  isKnowledgeBaseCreating: boolean;
  isKnowledgeBaseUpdating: boolean;
  isEngineListLoading: boolean;
  isTesting: boolean;
  connectionTestSuccess: boolean;
  isDBEngineSaving: boolean;
  isDBTablesLoading: boolean;
  isDBTablesSaving: boolean;
  isSelecedDBTablesLoading: boolean;
  isRefetchingSelectedDBTables: boolean;
  isDbStructuresUpdating: boolean;
  isSemanticAnalysisStatusUpdating: boolean;
  isBulkUpdatingSemanticsOrRelations: boolean;
  isMageTriggerExecuting: boolean;
  openRelationshipDrawer: boolean;
  setOpenRelationshipDrawer: Dispatch<SetStateAction<boolean>>;
  setConfigValue: Dispatch<SetStateAction<Record<string, string>>>;
  selectedSchemaNode: NodeData | null;
  dbStructureId: string | null;
  setDbStructureId: Dispatch<SetStateAction<string | null>>;
  selectedSemanticData: TableSemanticData | undefined;
  setSelectedSemanticData: Dispatch<
    SetStateAction<TableSemanticData | undefined>
  >;
  handleBulkUpdateSemanticsOrRelations: ({
    data,
    entity_type,
    cb,
  }: {
    data: BulkUpdateSemanticOrRelationsPayload["body"];
    entity_type: BulkUpdateType;
    cb?: () => void;
  }) => Promise<void>;
  setSelectedSchemaNode: Dispatch<SetStateAction<NodeData | null>>;
  relationshipsAndSemanticsData: SemanticResponse["results"] | undefined;
  handleExecuteMageTrigger: (
    section_type: MageTriggerSectionType
  ) => Promise<void>;
  handleUpdateDBCredentials: ({
    cb,
  }: {
    cb?: (id: string) => void;
  }) => Promise<void>;
  isDBCredentialsUpdating: boolean;
  setConnectionTestSuccess: Dispatch<SetStateAction<boolean>>;
  handleSaveSelectedSemantics: (cb?: () => void) => void;
  handleUpdateDBStructures: ({
    db_structure_id,
    business_context,
    cb,
  }: {
    db_structure_id: string;
    business_context: string;
    cb?: () => void;
  }) => Promise<void>;
  setIsEditColumn: Dispatch<SetStateAction<boolean>>;
  isEditColumn: boolean;
  handleFetchSelectedDBTables: () => void;
  tableState: ReturnType<typeof useTableSelector>;
  handleSaveSelectedDBTables: (cb?: () => void) => Promise<void>;
  handleListDBEngineTables: (id: string) => Promise<void>;
  handleTestConnection: () => Promise<void>;
  handleSaveDBCredentials: (cb: (id: string) => void) => Promise<void>;
  handleDBEngineChange: (engine_id: string) => void;
  refetchKnowledgeBase: (
    options?: RefetchOptions
  ) => Promise<QueryObserverResult<MainResponse<KnowledgeBaseDetail>, Error>>;
  handleSave: () => Promise<void>;
  dataSource: DBEngineType | undefined;
  setDataSource: Dispatch<SetStateAction<DBEngineType | undefined>>;
  engneList: Array<DBEngineType>;
  onConfigChange: (configId: string, value: string) => void;
  configValue: Record<string, string>;
  nodes: any[];
  setNodes: Dispatch<SetStateAction<any>>;
  edges: any[];
  setEdges: Dispatch<SetStateAction<any>>;
  isSemanticAndRelationLoading: boolean;
  refetchSemanticAndRelation: (
    options?: RefetchOptions
  ) => Promise<QueryObserverResult<MainResponse<SemanticResponse>, Error>>;
  refetchSemanticAndRelationData: (options?: RefetchOptions) => Promise<void>;
  setSelectedEdgeId: (edgeId: string | null) => void;
  selectedEdgeId: string | null;
  setRelationshipsAndSemanticsData: Dispatch<
    SetStateAction<
      | {
          db_table_semantic_data: TableSemanticData[];
          db_table_relationship_data: TableRelationshipData[];
        }
      | undefined
    >
  >;
  openColumnDrawer: boolean;
  setOpenColumnDrawer: Dispatch<SetStateAction<boolean>>;
  dontChangeZoomLevel: boolean;
  setDontChangeZoomLevel: Dispatch<SetStateAction<boolean>>;
  showAddModelDialog: boolean;
  setShowAddModelDialog: Dispatch<SetStateAction<boolean>>;
  relationToBeEdited: TableRelationshipData | null;
  setRelationToBeEdited: Dispatch<SetStateAction<TableRelationshipData | null>>;
  openSchemaDrawer: boolean;
  setOpenSchemaDrawer: Dispatch<SetStateAction<boolean>>;
  allTableState: ReturnType<typeof useTableSelector>;
  allDbTables: DBTablesList[];
  setAllDbTables: Dispatch<SetStateAction<DBTablesList[]>>;
  refetchSelectedDBTables: () => Promise<any | void>;
  refetchSelectedDBTablesInternal: () => Promise<any | void>;
  relationShipEnhancementButtonStatus: EnhancementStatus;
  setRelationshipEnhancementButtonStatus: Dispatch<
    SetStateAction<EnhancementStatus>
  >;
  semanticEnhancementButtonStatus: EnhancementStatus;
  setSemanticEnhancementButtonStatus: Dispatch<
    SetStateAction<EnhancementStatus>
  >;
  setIsCreateKnowledgeBase: Dispatch<SetStateAction<boolean>>;
  transformTableToNode: (
    allTables: TableSemanticData[],
    allRelationships: TableRelationshipData[]
  ) => any[];
  setLimitedSemanticData: Dispatch<any>;
  setInitialConfigValue?: (val: Record<string, string>) => void;
  columnNamePreference: columnNamePreferenceEnum;
  setColumnNamePreference: Dispatch<SetStateAction<columnNamePreferenceEnum>>;
  focusOnNodes: (nodeIds: string[]) => void;
  setNodesToFocusAfterLayout: Dispatch<SetStateAction<string[]>>;
  nodesToFocusAfterLayout: string[];
  sampleData: any;
  setSampleData: Dispatch<SetStateAction<any>>;
  handleGetSampleData: (payload: GetSampleDataPayload) => Promise<void>;
  isSampleDataLoading: boolean;
  setIsSampleDataLoading: Dispatch<SetStateAction<boolean>>;
}

const defaultKnowledgebaseData: Partial<KnowledgeBaseDetail> = {
  name: "",
  description: "",
  db_engine_id: null,
  db_structure_id: null,
  display_mode: columnNamePreferenceEnum.COLUMN_NAME,
  tags: [],
};

const KnowledgeBaseContext = createContext<IKnowledgeBaseContext | undefined>(
  undefined
);

export interface NodeData extends Record<string, unknown> {
  label: string;
  schema: Array<{
    title: string;
    alias: string;
    type: string;
    icon?: JSX.Element;
  }>;
  relationships: TableRelationshipData[];
  semanticData: TableSemanticData;
}

export type DatabaseNode = Node<NodeData>;

export function KnowledgeBaseProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { currentProjectId } = useProjectContext();
  const [knowledgebaseData, setKnowledgebaseData] = useState<
    Partial<KnowledgeBaseDetail>
  >(defaultKnowledgebaseData);
  const [isCreateKnowledgeBase, setIsCreateKnowledgeBase] = useState(false);
  const [nodes, setNodes] = useState<DatabaseNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [dataSource, setDataSource] = useState<DBEngineType | undefined>(
    undefined
  );
  const [configValue, setConfigValue] = useState<Record<string, string>>({});
  const [connectionTestSuccess, setConnectionTestSuccess] = useState(false);
  const [allDbTables, setAllDbTables] = useState<DBTablesList[]>([]);
  const [dbTables, setDbTables] = useState<DBTablesList[]>([]);
  const [isRefetchingSelectedDBTables, setIsRefetchingSelectedDBTables] =
    useState(false);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [openSchemaDrawer, setOpenSchemaDrawer] = useState<boolean>(false);
  const [openColumnDrawer, setOpenColumnDrawer] = useState<boolean>(false);
  const [dontChangeZoomLevel, setDontChangeZoomLevel] = useState<boolean>(true);
  const [openRelationshipDrawer, setOpenRelationshipDrawer] =
    useState<boolean>(false);
  const [limitedSemanticData, setLimitedSemanticData] = useState<
    LimitedTableSemanticData[]
  >([]);
  const [selectedSchemaNode, setSelectedSchemaNode] = useState<NodeData | null>(
    null
  );
  const [dbStructureId, setDbStructureId] = useState<string | null>(null);
  const [relationshipsAndSemanticsData, setRelationshipsAndSemanticsData] =
    useState<SemanticResponse["results"] | undefined>(undefined);
  const [showAddModelDialog, setShowAddModelDialog] = useState<boolean>(false);
  const [relationToBeEdited, setRelationToBeEdited] =
    useState<TableRelationshipData | null>(null);
  const [selectedSemanticData, setSelectedSemanticData] = useState<
    TableSemanticData | undefined
  >(undefined);
  const [isSampleDataLoading, setIsSampleDataLoading] =
    useState<boolean>(false);
  const [isEditColumn, setIsEditColumn] = useState<boolean>(false);
  const [
    relationShipEnhancementButtonStatus,
    setRelationshipEnhancementButtonStatus,
  ] = useState<EnhancementStatus>(EnhancementStatus.inComplete);
  const [semanticEnhancementButtonStatus, setSemanticEnhancementButtonStatus] =
    useState<EnhancementStatus>(EnhancementStatus.inComplete);
  const initialConfigValueRef = useRef<Record<string, string> | null>(null);
  const [columnNamePreference, setColumnNamePreference] =
    useState<columnNamePreferenceEnum>(columnNamePreferenceEnum.COLUMN_NAME);
  const [nodesToFocusAfterLayout, setNodesToFocusAfterLayout] = useState<
    string[]
  >([]);
  const [sampleData, setSampleData] = useState<
    Record<string, Record<any, any>> | undefined
  >({});

  const {
    data: kbResponse,
    isLoading,
    refetch,
  } = useGetKnowledgeBase(router.query.knowledge_base as string);

  const {
    data: semanticAndRelationResponse,
    isLoading: isSemanticAndRelationLoading,
    refetch: refetchSemanticAndRelation,
  } = useGetTableSemanticsAndRelationship(dbStructureId);

  const { isPending: isUpdating, mutate: updateKnowledgeBaseMutate } =
    useUpdateKnowledgeBase();
  const { isPending: isCreating, mutate: createKnowledgeBaseMutate } =
    useCreateKnowledgeBase();
  const { mutateAsync: testConnection, isPending: isTesting } =
    useTestDBConnection();
  const { data: engineList, isPending: isEngineListLoading } = useGetDBEngines(
    Boolean(
      knowledgebaseData?.id && !knowledgebaseData?.db_engine_credential_id
    )
  );

  const { mutateAsync: createDBEngine, isPending: isDBEngineSaving } =
    useCreateStructuredKBResource();
  const { mutateAsync: listDBTables, isPending: isDBTablesLoading } =
    useListAllDBEngineTables();
  const { mutateAsync: saveSelectedDBTables, isPending: isDBTablesSaving } =
    useSaveSelectedDBTables();
  const { mutateAsync: updateDBStructures, isPending: isDbStructuresUpdating } =
    useUpdateDBStructures();
  const {
    mutateAsync: updateSemanticAnalysisStatus,
    isPending: isSemanticAnalysisStatusUpdating,
  } = useUpdateSemanticAnalysisStatus();
  const { mutateAsync: executeMageTrigger, isPending: isMageTriggerExecuting } =
    useExecuteMageTrigger();
  const {
    mutateAsync: bulkUpdateSemanticsOrRelations,
    isPending: isBulkUpdatingSemanticsOrRelations,
  } = useBulkUpdateSemanticsOrRelations();

  const {
    mutateAsync: updateDBCredentials,
    isPending: isDBCredentialsUpdating,
  } = useUpdateDBCredentials();

  const { mutateAsync: getSampleData } = useGetSampleData();

  const {
    data: dbSelectedTables,
    isPending: isSelecedDBTablesLoading,
    refetch: refetchSelectedDBTablesInternal,
  } = useGetTableSemanticsLimited(dbStructureId, !!dbStructureId);

  const refetchSelectedDBTables = useCallback(async () => {
    if (dbStructureId) {
      return refetchSelectedDBTablesInternal();
    }
    return Promise.resolve({
      data: undefined,
      error: new Error("No valid db_structure_id"),
    });
  }, [dbStructureId, refetchSelectedDBTablesInternal]);

  const tableState = useTableSelector(dbTables);
  const allTableState = useTableSelector(allDbTables);

  useEffect(() => {
    if (kbResponse?.data) {
      const kbData = { ...kbResponse.data };
      setKnowledgebaseData(kbData);
      setDbStructureId(kbData.db_structure_id || null);
      setIsCreateKnowledgeBase(false);
    }
  }, [kbResponse]);

  useEffect(() => {
    if (!semanticAndRelationResponse?.data?.results) {
      return;
    }

    const newData = semanticAndRelationResponse.data.results;

    if (
      relationshipsAndSemanticsData &&
      JSON.stringify(relationshipsAndSemanticsData) === JSON.stringify(newData)
    ) {
      return;
    }

    //Check if user has already analyzed relationship data
    const isRelationAnalyzed = newData.db_table_semantic_data?.find(
      (rel) => rel.is_relation_analyzed === true
    );
    //Check if user has already analyzed semantic data
    const isSemanticAnalyzed = newData.db_table_semantic_data?.find(
      (rel) => rel.is_semantic_analyzed === true
    );

    if (isRelationAnalyzed) {
      setRelationshipEnhancementButtonStatus(EnhancementStatus.completed);
    }
    if (isSemanticAnalyzed) {
      setSemanticEnhancementButtonStatus(EnhancementStatus.completed);
    }
    // Helper function to find table by identifier
    const findTableByIdentifier = (identifier: string) =>
      newData.db_table_semantic_data.find(
        (table) => table.table_identifier === identifier
      );

    // Helper function to find table by semantic ID
    const findTableBySemanticId = (semanticId: string) =>
      newData.db_table_semantic_data.find(
        (table) => table.db_table_semantic.id === semanticId
      );

    // Helper function to get column alias
    const getColumnAlias = (
      table: TableSemanticData | undefined,
      columnName: string
    ) =>
      table?.db_table_semantic.columns.find(
        (column) => column.name === columnName
      )?.properties.alias || "";

    // Process relationship data with aliases
    const updatedRelationshipDataWithAlias =
      newData.db_table_relationship_data.length > 0
        ? newData.db_table_relationship_data.map((rel) => {
            const sourceTable = findTableByIdentifier(
              rel.source_table_identifier
            );
            const destinationTable = findTableBySemanticId(
              rel.destination_table_identifier
            );

            return {
              ...rel,

              db_table_relationship: {
                ...rel.db_table_relationship,
                source_column_alias: getColumnAlias(
                  sourceTable,
                  rel.db_table_relationship.source_column
                ),
                destination_column_alias: getColumnAlias(
                  destinationTable,
                  rel.db_table_relationship.target_column
                ),
                destination_alias:
                  destinationTable?.db_table_semantic.properties.alias || "",
                source_alias:
                  sourceTable?.db_table_semantic.properties.alias || "",
              },
            };
          })
        : [];

    newData.db_table_relationship_data = updatedRelationshipDataWithAlias;
    setRelationshipsAndSemanticsData({
      ...newData,
    });

    if (newData?.db_table_semantic_data) {
      const responseData = newData;

      const allEdges =
        responseData.db_table_relationship_data?.map((rel) => ({
          id: rel?.id,
          source: rel.db_table_relationship.source_id,
          target: rel.db_table_relationship.destination_id,
          sourcePosition: "right",
          targetPosition: "left",
          type:
            relationshipTypeOptions.find(
              (option) => option.value === rel.db_table_relationship.joinType
            )?.connectionEdge || "DbConnectionOneToManyEdge",
        })) || [];

      const transformedNodes = transformTableToNode(
        responseData.db_table_semantic_data,
        responseData.db_table_relationship_data || []
      );

      setEdges([]);
      setTimeout(() => {
        setNodes(transformedNodes);
        setEdges(allEdges);
      }, 0);
    }
  }, [
    semanticAndRelationResponse,
    setNodes,
    setEdges,
    relationshipsAndSemanticsData,
  ]);
  console.log(
    "relationshipsAndSemanticsData==>",
    relationshipsAndSemanticsData
  );
  const transformTableToNode = (
    allTables: TableSemanticData[],
    allRelationships: TableRelationshipData[]
  ) => {
    const allTableSet = new Set(
      allTables.map((table) => table.db_table_semantic.id)
    );

    return allTables.map((table: TableSemanticData, index: number) => {
      // Find relationships for this table
      const relationships =
        allRelationships?.filter(
          (rel: TableRelationshipData) =>
            allTableSet.has(rel.db_table_relationship.source_id) &&
            allTableSet.has(rel.db_table_relationship.destination_id) &&
            (rel.db_table_relationship.source_id ===
              table?.db_table_semantic?.id ||
              rel.db_table_relationship.destination_id ===
                table?.db_table_semantic?.id)
        ) || [];
      return {
        id: table.db_table_semantic.id,
        position: {
          x: index * 350,
          y: index % 2 === 0 ? -100 : 200,
        },
        type: "databaseSchema",
        data: {
          label: table.db_table_semantic.name,
          schema: table.db_table_semantic.columns.map((column) => ({
            title: column.name,
            alias: column.properties.alias || "",
            type: column.type.toLowerCase(),
            icon:
              column.name === table.db_table_semantic.primaryKey ? (
                <Key className="text-gray-500" size={"14px"} />
              ) : undefined,
          })),
          relationships,
          semanticData: table,
        },
      };
    });
  };

  const resetKnowledgebaseData = useCallback(() => {
    setKnowledgebaseData(defaultKnowledgebaseData);
  }, []);

  const refetchSemanticAndRelationData = useCallback(
    async (options?: RefetchOptions) => {
      if (!knowledgebaseData?.db_structure_id || !knowledgebaseData?.id) {
        return;
      }
      refetchSemanticAndRelation(options).then((response) => {
        if (response?.data?.data?.results) {
          const data = response.data.data.results;
          setRelationshipsAndSemanticsData(data);
        }
      });
    },
    [
      knowledgebaseData?.db_structure_id,
      knowledgebaseData?.id,
      refetchSemanticAndRelation,
    ]
  );

  const handleBulkUpdateSemanticsOrRelations = async ({
    data,
    entity_type,
    cb,
  }: {
    data: BulkUpdateSemanticOrRelationsPayload["body"];
    entity_type: BulkUpdateType;
    cb?: () => void;
  }) => {
    try {
      if (
        !knowledgebaseData?.db_structure_id ||
        !knowledgebaseData?.db_engine_credential_id ||
        !knowledgebaseData?.id
      ) {
        return;
      }

      const updateData: BulkUpdateSemanticOrRelationsPayload = {
        body: data,
        db_engine_credential_id: knowledgebaseData?.db_engine_credential_id,
        db_structure_id: knowledgebaseData?.db_structure_id,
        knowledge_base_id: knowledgebaseData?.id,
        entity_type: entity_type,
      };
      await bulkUpdateSemanticsOrRelations(updateData);
      if (cb) {
        cb();
      }
    } catch {
      toast({
        title: "Failed to update semantics or relations",
        variant: "destructive",
      });
    }
  };

  const validateKnowledgebaseData = (data: Partial<KnowledgeBaseDetail>) => {
    const errors: Record<string, string> = {};
    if (!data.name) {
      errors.name = "Name is required";
    }
    if (!data.knowledge_base_type) {
      errors.knowledge_base_type = "Knowledge base type is required";
    }
    return errors;
  };

  const handleDBEngineChange = (engine_id: string) => {
    const engine = engineList?.data?.results.find(
      (engine: DBEngineType) => engine.id === engine_id
    );
    setDataSource(engine);
    setConfigValue({});
  };

  const onConfigChange = (configId: string, value: string) => {
    setConfigValue((prev) => ({
      ...prev,
      [configId]: value,
    }));
    setConnectionTestSuccess(false);
  };

  const handleTestConnection = async () => {
    const missingRequiredFields = dataSource?.manifest.db_connection_config
      .filter((config) => config.is_required === "true")
      .filter((config) => {
        const cfgValue = configValue[config.id];
        return (
          !cfgValue || (typeof cfgValue === "string" && cfgValue.trim() === "")
        );
      });

    if (missingRequiredFields && missingRequiredFields.length > 0) {
      toast({
        title: "Required fields missing",
        description: `Please fill in all required fields: ${missingRequiredFields
          .map((f) => f.label)
          .join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    const data = {
      db_engine_id: dataSource?.id,
      db_engine_name: dataSource?.db_engine_name,
      db_credentials: {
        ...configValue,
        ...(knowledgebaseData?.db_engine_credential_id && {
          display_name: undefined,
        }),
      },
    } as TestDBConnectionPayload;

    const response = await testConnection(data);
    if (response.data?.success === true) {
      setConnectionTestSuccess(true);
      toast({
        title: response.message,
      });
    } else {
      setConnectionTestSuccess(false);
      toast({
        title: "Connection test failed",
        variant: "destructive",
      });
    }
  };

  const handleSaveDBCredentials = async (cb?: (id: string) => void) => {
    if (!dataSource) {
      toast({
        title: "Please select a database engine",
        variant: "destructive",
      });
      return;
    }
    if (!connectionTestSuccess) {
      toast({
        title: "Please test the connection before saving",
        variant: "destructive",
      });
      return;
    }
    if (knowledgebaseData.db_engine_id) {
      if (cb) {
        cb(knowledgebaseData.db_engine_id);
      }
      return;
    }

    const data = {
      db_engine_id: dataSource.id,
      knowledge_base_id: knowledgebaseData.id,
      display_name: configValue.display_name || dataSource.db_engine_name,
      db_engine_name: dataSource.db_engine_name,
      db_credentials: {
        ...configValue,
        display_name: undefined,
      },
    } as DBEnginePayload;

    const response = await createDBEngine(data, {
      onSuccess: (data) => {
        if (cb) {
          cb(data.data.results.id);
          setKnowledgebaseData((prev) => ({
            ...prev,
            db_engine_credential_id: data.data.results.id,
            db_engine_name: dataSource.db_engine_name,
          }));
        }
      },
    });

    setKnowledgebaseData((prev) => ({
      ...prev,
      db_engine_id: response.data.results.id ?? null,
    }));
  };

  const handleUpdateDBStructures = useCallback(
    async ({
      db_structure_id,
      business_context,
      cb,
    }: {
      db_structure_id: string;
      business_context: string;
      cb?: () => void;
    }) => {
      const data = {
        db_structure_id,
        business_context,
        // selected_semantics: tableState.selectedTables,
      } as UpdateDBStructurePayload;

      updateDBStructures(data).then(() => {
        if (cb) {
          cb();
        }
      });
    },
    [updateDBStructures]
  );

  const handleListDBEngineTables = useCallback(
    async (id: string) => {
      if (!id) {
        toast({
          title: "Please save the datsabase credentials first",
          variant: "destructive",
        });
        return;
      }

      const data = {
        db_engine_credential_id: id,
      } as DBTablesListPayload;

      const response = await listDBTables(data);
      setAllDbTables(response.data?.results || []);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleSaveSelectedDBTables = async (cb?: () => void) => {
    if (!knowledgebaseData.db_engine_credential_id) {
      toast({
        title: "Please save the database credentials first",
        variant: "destructive",
      });
      return;
    }

    const data = {
      db_engine_credential_id: knowledgebaseData.db_engine_credential_id,
      db_engine_name: knowledgebaseData.db_engine_name,
      selected_tables: allTableState.selectedTables,
    } as SaveDBEnglineTablesPayload;

    try {
      await saveSelectedDBTables(data, {
        onSuccess: (data) => {
          if (cb) {
            cb();
          }
          queryClient.invalidateQueries({
            queryKey: ["knowledgeBase", data?.data?.results?.id],
          });
        },
      }).then(() =>
        toast({
          title: "Database tables saved successfully",
        })
      );
    } catch (error) {
      console.error("Error saving database tables:", error);
      toast({
        title: "Failed to save database tables",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!dbSelectedTables) {
      return;
    }
    const response = dbSelectedTables.data.results || [];

    const convertedData = convertToDBTablesList(response);
    if (convertedData) {
      setDbTables(convertedData);
    }
    setLimitedSemanticData(response);
  }, [dbSelectedTables]);

  const handleFetchSelectedDBTables = useCallback(() => {
    if (!dbStructureId) {
      return;
    }

    setIsRefetchingSelectedDBTables(true);

    refetchSelectedDBTables()
      .then((response) => {
        if (response?.data?.data?.results) {
          const data = response.data.data.results || [];

          const convertedData = convertToDBTablesList(data);
          if (convertedData) {
            setDbTables(convertedData);
          }
          setLimitedSemanticData(data);
        }
      })
      .catch((error) => {
        console.error("Error fetching selected DB tables:", error);
      })
      .finally(() => {
        setIsRefetchingSelectedDBTables(false);
      });
  }, [refetchSelectedDBTables, dbStructureId]);

  const handleSaveSelectedSemantics = async (cb?: () => void) => {
    const selectedSemanticsIds = getSelectedSemanticIds({
      limitedSemanticData: limitedSemanticData,
      selectedTables: tableState.selectedTableIdentifiers,
    });
    if (selectedSemanticsIds.length === 0) {
      toast({
        title: "Please select at least one table",
        variant: "destructive",
      });
      return;
    }
    await updateSemanticAnalysisStatus({
      db_table_semantic_ids: selectedSemanticsIds,
      update_type: SemanticAnalysisStatusUpdate.is_for_semantic_analysis,
      update_value: true,
    }).then(() => {
      if (cb) {
        cb();
      }
    });
  };

  const handleExecuteMageTrigger = async (
    section_type: MageTriggerSectionType
  ): Promise<void> => {
    const data = {
      kb_id: knowledgebaseData.id as string,
      db_structure_id: knowledgebaseData.db_structure_id as string,
      db_engine_credential_id:
        knowledgebaseData?.db_engine_credential_id as string,
      section_type: section_type,
    };

    try {
      await executeMageTrigger(data);

      // if (knowledgebaseData.db_structure_id) {
      //   setTimeout(() => {
      //     queryClient.invalidateQueries({
      //       queryKey: ['db_structure_id', knowledgebaseData.db_structure_id],
      //     });

      //     refetchSemanticAndRelation();
      //   }, 500);
      // }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to execute database analysis. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleGetSampleData = useCallback(
    async (payload: GetSampleDataPayload) => {
      try {
        setIsSampleDataLoading(true);
        const response = await getSampleData(payload);
        if (response.data?.results) {
          if (response.data?.results.length === 0) {
            toast({
              title: "No sample data found for the selected table",
              variant: "destructive",
            });
          }
          setSampleData((prev) => {
            return {
              ...prev,
              [payload.db_table_semantic_id]: response.data.results,
            };
          });
        } else {
          toast({
            title: "Failed to get sample data",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error getting sample data:", error);
        toast({
          title: "Failed to get sample data",
          variant: "destructive",
        });
      } finally {
        setIsSampleDataLoading(false);
      }
    },
    [getSampleData]
  );

  const handleSave = async () => {
    const errors = validateKnowledgebaseData(knowledgebaseData);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      toast({
        title: firstError,
        variant: "destructive",
      });
      return;
    }

    try {
      const data = {
        name: knowledgebaseData.name,
        description: knowledgebaseData.description,
        knowledge_base_type: knowledgebaseData.knowledge_base_type,
        tags: knowledgebaseData.tags,
        project_id: currentProjectId || undefined,
        display_mode:
          knowledgebaseData.knowledge_base_type ===
            KnowledgeBaseType?.STRUCTURED && dbStructureId
            ? knowledgebaseData.display_mode ||
              columnNamePreferenceEnum.COLUMN_NAME
            : undefined,
      } as CreateKnowledgeBaseData;
      if (dbStructureId) {
        data["db_structure_id"] = dbStructureId;
      }

      if (isCreateKnowledgeBase) {
        createKnowledgeBaseMutate(data, {
          onSuccess: (response) => {
            if (response?.status_code === 200) {
              if (!response.data?.id) {
                toast({
                  title: response.message || "Failed to create knowledge base",
                  variant: "destructive",
                });
                return;
              }

              router
                .push(`/dashboard/knowledge-base/${response.data.id}`)
                .then(() => {
                  setIsCreateKnowledgeBase(false);

                  toast({
                    title: "Knowledge Base basic info saved",
                  });
                });
            } else {
              toast({
                title: response?.message || "Failed to create knowledge base",
                variant: "destructive",
              });
            }
          },
          onError: (error) => {
            console.error("Error creating knowledge base:", error);
            toast({
              title: "Failed to create knowledge base",
              variant: "destructive",
            });
          },
        });
      } else {
        updateKnowledgeBaseMutate(
          {
            id: router.query.knowledge_base as string,
            data,
          },
          {
            onSuccess: (response) => {
              if (response?.status_code === 200) {
                toast({
                  title: "Knowledge Base basic info saved",
                });
              } else {
                toast({
                  title: response?.message || "Failed to update knowledge base",
                  variant: "destructive",
                });
              }
            },
            onError: (error) => {
              console.error("Error updating knowledge base:", error);
              toast({
                title: "Failed to update knowledge base",
                variant: "destructive",
              });
            },
          }
        );
      }
    } catch (error) {
      console.error("Error saving knowledge base:", error);
    }
  };

  const handleUpdateDBCredentials = async ({
    cb,
  }: {
    cb?: (id: string) => void;
  }) => {
    if (!knowledgebaseData?.db_engine_credential_id) {
      toast({
        title: "Please select a database engine",
        variant: "destructive",
      });
      return;
    }

    const updatePayload = {
      db_engine_credential_id: knowledgebaseData?.db_engine_credential_id,
      payload: {
        db_engine_name: knowledgebaseData?.db_engine_name,
        display_name: configValue?.display_name,
        db_credentials: {
          ...configValue,
          display_name: undefined,
        },
      },
    } as UpdateDBCredentialsPayload;

    try {
      const response = await updateDBCredentials(updatePayload);
      setKnowledgebaseData((prev) => ({
        ...prev,
        db_engine_id: response.data.results.id ?? null,
      }));
      if (cb) {
        cb(response.data.results.id);
      }
      toast({
        title: "Database credentials updated successfully",
      });
    } catch (error) {
      console.error("Error updating database credentials:", error);
      toast({
        title: "Failed to update database credentials",
        variant: "destructive",
      });
    }
  };

  const setInitialConfigValue = (val: Record<string, string>) => {
    initialConfigValueRef.current = JSON.parse(JSON.stringify(val));
  };

  const focusOnNodes = useCallback((nodeIds: string[]) => {
    // This will be implemented in the canvas component
    // We'll use a custom event to communicate with the canvas
    const event = new CustomEvent("focusOnNodes", { detail: { nodeIds } });
    window.dispatchEvent(event);
  }, []);

  return (
    <KnowledgeBaseContext.Provider
      value={{
        knowledgebaseData,
        setKnowledgebaseData,
        resetKnowledgebaseData,
        isKnowledgeBaseLoading: isLoading,
        isCreateKnowledgeBase,
        refetchKnowledgeBase: refetch,
        handleSave,
        isKnowledgeBaseUpdating: isUpdating || isCreating,
        isKnowledgeBaseCreating: isCreating,

        dataSource,
        setDataSource,
        isEngineListLoading,
        engneList: engineList?.data?.results || [],
        handleDBEngineChange,
        onConfigChange,
        configValue,
        handleTestConnection,
        isTesting,
        connectionTestSuccess,
        handleSaveDBCredentials,
        isDBEngineSaving,
        handleListDBEngineTables,
        isDBTablesLoading,
        dbTables,
        setDbTables,
        isDBTablesSaving,
        handleSaveSelectedDBTables,
        tableState,
        nodes,
        setNodes,
        edges,
        setEdges,
        isSemanticAndRelationLoading,
        refetchSemanticAndRelation,
        handleFetchSelectedDBTables,
        isSelecedDBTablesLoading:
          isSelecedDBTablesLoading || isRefetchingSelectedDBTables,
        isRefetchingSelectedDBTables,
        setSelectedEdgeId,
        selectedEdgeId,
        openColumnDrawer,
        setOpenColumnDrawer,
        openRelationshipDrawer,
        setOpenRelationshipDrawer,
        selectedSchemaNode,
        dbStructureId,
        setDbStructureId,
        setSelectedSchemaNode,
        handleUpdateDBStructures,
        isDbStructuresUpdating,
        setConnectionTestSuccess,
        handleSaveSelectedSemantics,
        isSemanticAnalysisStatusUpdating,
        handleExecuteMageTrigger,
        limitedSemanticData,
        isMageTriggerExecuting,
        relationshipsAndSemanticsData,
        showAddModelDialog,
        setShowAddModelDialog,
        relationToBeEdited,
        setRelationToBeEdited,
        handleBulkUpdateSemanticsOrRelations,
        isBulkUpdatingSemanticsOrRelations,
        openSchemaDrawer,
        setOpenSchemaDrawer,
        handleUpdateDBCredentials,
        isDBCredentialsUpdating,
        setConfigValue,
        selectedSemanticData,
        setSelectedSemanticData,
        allTableState,
        allDbTables,
        setAllDbTables,
        refetchSemanticAndRelationData,
        setRelationshipsAndSemanticsData,
        setIsEditColumn,
        isEditColumn,
        refetchSelectedDBTables,
        relationShipEnhancementButtonStatus,
        setRelationshipEnhancementButtonStatus,
        semanticEnhancementButtonStatus,
        setSemanticEnhancementButtonStatus,
        setIsCreateKnowledgeBase,
        transformTableToNode,
        setLimitedSemanticData,
        setInitialConfigValue,
        columnNamePreference,
        setColumnNamePreference,
        refetchSelectedDBTablesInternal,
        dontChangeZoomLevel,
        setDontChangeZoomLevel,
        focusOnNodes,
        setNodesToFocusAfterLayout,
        nodesToFocusAfterLayout,
        sampleData,
        setSampleData,
        handleGetSampleData,
        isSampleDataLoading,
        setIsSampleDataLoading,
      }}
    >
      {children}
    </KnowledgeBaseContext.Provider>
  );
}

// Custom hook to use the context
export function useKnowledgeBase() {
  const context = useContext(KnowledgeBaseContext);
  if (context === undefined) {
    throw new Error(
      "useKnowledgeBase must be used within a KnowledgeBaseProvider"
    );
  }
  return context;
}

export function convertToDBTablesList(
  data: Array<LimitedTableSemanticData>
): Array<DBTablesList> {
  if (!data.length) {
    return [];
  }

  const dbSchemaMap: Map<
    string,
    { db_name: string; db_schema: string | null; tables: Set<string> }
  > = new Map();

  data.forEach((item) => {
    const { db_name, db_schema, db_table_name } = item;

    const key = db_schema ? `${db_name}#${db_schema}` : db_name;

    if (!dbSchemaMap.has(key)) {
      dbSchemaMap.set(key, {
        db_name: db_name,
        db_schema: db_schema,
        tables: new Set<string>(),
      });
    }

    dbSchemaMap.get(key)!.tables.add(db_table_name);
  });

  const dataItems: Array<DBTablesList> = Array.from(dbSchemaMap.values()).map(
    (group) => {
      const base = {
        database: group.db_name,
        tables: Array.from(group.tables).sort(),
      };

      if (group.db_schema) {
        return { ...base, schema: group.db_schema };
      }

      return base;
    }
  );

  return dataItems;
}

export function getSelectedSemanticIds({
  selectedTables,
  limitedSemanticData,
}: {
  selectedTables: string[];
  limitedSemanticData: LimitedTableSemanticData[];
}): string[] {
  const selectedSemanticIds: string[] = [];
  selectedTables.forEach((table) => {
    const found = limitedSemanticData.find(
      (item) => item.table_identifier === table
    );
    if (found) {
      selectedSemanticIds.push(found.id);
    }
  });
  return selectedSemanticIds;
}
