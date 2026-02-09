import React, { ReactElement, useState, useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import AddSourceDialog from "@/components/configure-sources/add-source-dialog";
import SourcesTable from "@/components/configure-sources/sources-table";
import DataSourcesTable from "@/components/configure-data-sources/data-sources-table";
import ConnectionProfilesTable from "@/components/connection-profiles/connection-profiles-table";
import AddDataSourceDialog from "@/components/configure-data-sources/add-data-source-dialog";
import AddConnectionProfileDialog, {
  ConnectionProfileFormData,
} from "@/components/connection-profiles/add-connection-profile-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  useDemandSources,
  useCreateDemandSource,
  useUpdateDemandSource,
  useDeleteDemandSource,
  useGetDemandSource,
  DemandSource,
} from "@/hooks/data-fetching/useDemandSources";
import {
  useDataSources,
  useCreateDataSource,
  useUpdateDataSource,
  useDeleteDataSource,
  useGetDataSource,
  DataSource,
} from "@/hooks/data-fetching/useDataSources";
import {
  ConnectionProfile,
  useConnectionProfiles,
  useCreateConnectionProfile,
  useDeleteConnectionProfile,
  useUpdateConnectionProfile,
} from "@/hooks/data-fetching/useConnectionProfiles";
import { transformFormDataToPayload } from "@/utilities/transform-demand-source-payload";
import { ManifestSection } from "@/components/configure-sources/add-source-dialog";

export default function ConfigureSourcesPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("demand-source");

  // Valid tab values
  const validTabs = [
    "demand-source",
    "data-source",
    "connection-profile",
  ] as const;
  type TabValue = (typeof validTabs)[number];

  // Read tab from URL query parameter on mount and when URL changes
  useEffect(() => {
    if (router.isReady) {
      const tabFromUrl = router.query.tab as TabValue;
      if (tabFromUrl && validTabs.includes(tabFromUrl)) {
        setActiveTab(tabFromUrl);
      } else if (!tabFromUrl) {
        // If no tab parameter, default to demand-source and update URL
        router.push(
          {
            pathname: router.pathname,
            query: { ...router.query, tab: "demand-source" },
          },
          undefined,
          { shallow: true }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.tab]);

  // Update URL when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    router.push(
      {
        pathname: router.pathname,
        query: { ...router.query, tab },
      },
      undefined,
      { shallow: true }
    );
  };

  // Search state
  const [demandSourceSearch, setDemandSourceSearch] = useState("");
  const [dataSourceSearch, setDataSourceSearch] = useState("");
  const [connectionProfileSearch, setConnectionProfileSearch] = useState("");

  // Demand Source state
  const [isDemandSourceDialogOpen, setIsDemandSourceDialogOpen] =
    useState(false);
  const [editingSource, setEditingSource] = useState<DemandSource | null>(null);
  const [isDeleteConfirmDialogOpen, setIsDeleteConfirmDialogOpen] =
    useState(false);
  const [sourceToDelete, setSourceToDelete] = useState<string | null>(null);

  // Data Source state
  const [isDataSourceDialogOpen, setIsDataSourceDialogOpen] = useState(false);
  const [editingDataSource, setEditingDataSource] = useState<DataSource | null>(
    null
  );

  // Connection Profile state
  const [isConnectionProfileDialogOpen, setIsConnectionProfileDialogOpen] =
    useState(false);
  const [editingProfile, setEditingProfile] =
    useState<ConnectionProfile | null>(null);

  // Demand Source API hooks
  const {
    data: sourcesData,
    isLoading: isLoadingDemandSources,
    error: demandSourcesError,
  } = useDemandSources();
  const createDemandSourceMutation = useCreateDemandSource();
  const updateDemandSourceMutation = useUpdateDemandSource();
  const deleteDemandSourceMutation = useDeleteDemandSource();
  const { data: sourceByIdData, refetch: refetchSourceById } =
    useGetDemandSource(editingSource?.id || null);

  // Data Source API hooks
  const {
    data: dataSourcesData,
    isLoading: isLoadingDataSources,
    error: dataSourcesError,
  } = useDataSources();
  const createDataSourceMutation = useCreateDataSource();
  const updateDataSourceMutation = useUpdateDataSource();
  const deleteDataSourceMutation = useDeleteDataSource();
  const { data: dataSourceByIdData } = useGetDataSource(
    editingDataSource?.id || null
  );

  // Connection Profile API hooks
  const {
    data: profilesData,
    isLoading: isLoadingProfiles,
    error: profilesError,
  } = useConnectionProfiles();
  const createConnectionProfileMutation = useCreateConnectionProfile();
  const updateConnectionProfileMutation = useUpdateConnectionProfile();
  const deleteConnectionProfileMutation = useDeleteConnectionProfile();

  // Filtered data based on search
  const filteredDemandSources = useMemo(() => {
    const sources = sourcesData?.data || [];
    if (!demandSourceSearch.trim()) return sources;
    const query = demandSourceSearch.toLowerCase();
    return sources.filter((source) =>
      source.name?.toLowerCase().includes(query)
    );
  }, [sourcesData?.data, demandSourceSearch]);

  const filteredDataSources = useMemo(() => {
    const dataSources = dataSourcesData?.data || [];
    if (!dataSourceSearch.trim()) return dataSources;
    const query = dataSourceSearch.toLowerCase();
    return dataSources.filter((dataSource) =>
      dataSource.name?.toLowerCase().includes(query)
    );
  }, [dataSourcesData?.data, dataSourceSearch]);

  const filteredConnectionProfiles = useMemo(() => {
    const profiles = profilesData?.data?.connectionProfiles || [];
    if (!connectionProfileSearch.trim()) return profiles;
    const query = connectionProfileSearch.toLowerCase();
    return profiles.filter((profile) =>
      profile.name?.toLowerCase().includes(query)
    );
  }, [profilesData?.data?.connectionProfiles, connectionProfileSearch]);
  // Demand Source handlers
  const handleAddDemandSource = async (
    formData: any,
    manifestSections?: ManifestSection[]
  ) => {
    try {
      if (editingSource && sourceByIdData?.data) {
        // Update existing source - transform form data to API payload
        // Pass original demand source data for comparison
        const payload = transformFormDataToPayload(formData, manifestSections, {
          forecasting_models: sourceByIdData.data.forecasting_models || [],
        });
        await updateDemandSourceMutation.mutateAsync({
          id: editingSource.id,
          ...payload,
        });
        toast({
          title: "Success",
          description: "Demand source updated successfully",
        });
      } else {
        // Create new source - transform form data to API payload
        const payload = transformFormDataToPayload(formData, manifestSections);
        await createDemandSourceMutation.mutateAsync(payload);
        toast({
          title: "Success",
          description: "Demand source added successfully",
        });
      }

      // Clear editing state and close dialog - form will be reset in dialog component
      setEditingSource(null);
      setIsDemandSourceDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save demand source",
        variant: "destructive",
      });
    }
  };

  const handleEditDemandSource = (source: DemandSource) => {
    setEditingSource(source);
    setIsDemandSourceDialogOpen(true);
  };

  // Refetch demand source data when editing a source to ensure fresh data
  useEffect(() => {
    if (editingSource?.id && isDemandSourceDialogOpen) {
      refetchSourceById();
    }
  }, [editingSource?.id, isDemandSourceDialogOpen, refetchSourceById]);

  const handleDeleteDemandSource = async (sourceId: string) => {
    setSourceToDelete(sourceId);
    setIsDeleteConfirmDialogOpen(true);
  };

  const confirmDeleteDemandSource = async () => {
    if (!sourceToDelete || deleteDemandSourceMutation.isPending) return;

    try {
      await deleteDemandSourceMutation.mutateAsync(sourceToDelete);
      toast({
        title: "Success",
        description: "Demand source deleted successfully",
      });
      setIsDeleteConfirmDialogOpen(false);
      setSourceToDelete(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete demand source",
        variant: "destructive",
      });
    }
  };

  const handleOpenDemandSourceDialog = () => {
    setEditingSource(null);
    setIsDemandSourceDialogOpen(true);
  };

  // Data Source handlers
  const handleAddDataSource = async (payload: any) => {
    try {
      // Payload is already transformed by the dialog component based on manifest
      // Use it directly
      if (editingDataSource) {
        await updateDataSourceMutation.mutateAsync({
          id: editingDataSource.id,
          data: payload,
        });
        toast({
          title: "Success",
          description: "Data source updated successfully",
        });
      } else {
        await createDataSourceMutation.mutateAsync(payload);
        toast({
          title: "Success",
          description: "Data source added successfully",
        });
      }

      setEditingDataSource(null);
      setIsDataSourceDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save data source",
        variant: "destructive",
      });
    }
  };

  const handleEditDataSource = (dataSource: DataSource) => {
    setEditingDataSource(dataSource);
    setIsDataSourceDialogOpen(true);
  };

  const handleDeleteDataSource = async (dataSourceId: string) => {
    if (confirm("Are you sure you want to delete this data source?")) {
      try {
        await deleteDataSourceMutation.mutateAsync(dataSourceId);
        toast({
          title: "Success",
          description: "Data source deleted successfully",
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error?.message || "Failed to delete data source",
          variant: "destructive",
        });
      }
    }
  };

  const handleOpenDataSourceDialog = () => {
    setEditingDataSource(null);
    setIsDataSourceDialogOpen(true);
  };

  const handleViewDataSource = () => {
    toast({
      title: "Info",
      description: "View functionality coming soon",
    });
  };

  const handleDeleteDataSourceFromDialog = () => {
    if (editingDataSource) {
      handleDeleteDataSource(editingDataSource.id);
      setIsDataSourceDialogOpen(false);
    }
  };

  // Connection Profile handlers
  const handleAddConnectionProfile = async (
    formData: ConnectionProfileFormData
  ) => {
    try {
      if (editingProfile) {
        await updateConnectionProfileMutation.mutateAsync({
          id: editingProfile.id,
          ...formData,
        });
        toast({
          title: "Success",
          description: "Connection profile updated successfully",
        });
      } else {
        await createConnectionProfileMutation.mutateAsync(formData);
        toast({
          title: "Success",
          description: "Connection profile added successfully",
        });
      }

      setEditingProfile(null);
      setIsConnectionProfileDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save connection profile",
        variant: "destructive",
      });
    }
  };

  const handleEditConnectionProfile = (profile: ConnectionProfile) => {
    setEditingProfile(profile);
    setIsConnectionProfileDialogOpen(true);
  };

  const handleDeleteConnectionProfile = async (profileId: string) => {
    if (confirm("Are you sure you want to delete this connection profile?")) {
      try {
        await deleteConnectionProfileMutation.mutateAsync(profileId);
        toast({
          title: "Success",
          description: "Connection profile deleted successfully",
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error?.message || "Failed to delete connection profile",
          variant: "destructive",
        });
      }
    }
  };

  const handleOpenConnectionProfileDialog = () => {
    setEditingProfile(null);
    setIsConnectionProfileDialogOpen(true);
  };

  const getDemandSourceInitialData = () => {
    if (sourceByIdData?.data) {
      const source = sourceByIdData.data;
      const planningFlags = source.additional_config?.planning_flags || {};
      const forecastingParams =
        source.additional_config?.forecasting_parameters || {};
      const adjustmentSettings =
        source.additional_config?.adjustment_settings || {};

      // Return form data from the source
      const initialData: any = {
        name: source.name,
        type: source.type,
        description: source.description,
        ...source.additional_config,
        ...forecastingParams,
        ...adjustmentSettings,
        ...planningFlags,
      };
      if (source.data_sources && source.data_sources.length > 0) {
        initialData.data_source_ids = source.data_sources.map((ds) => ds.id);
      }
      if (source.publish_target) {
        initialData.publish_target_id = source.publish_target.id || "";
      }
      if (source.forecasting_models && source.forecasting_models.length > 0) {
        // Extract algorithm names for forecasting_models array
        initialData.forecasting_models = source.forecasting_models.map(
          (model: any) => model.algorithm
        );

        // Build model_configurations object from saved parameters
        const modelConfigurations: Record<string, any> = {};
        source.forecasting_models.forEach((model: any) => {
          if (model.algorithm) {
            modelConfigurations[model.algorithm] = {
              modelId: model.id,
              modelName: model.algorithm,
              category: "",
              ...(model.parameters || {}),
            };
          }
        });
        initialData.model_configurations = modelConfigurations;

        // Extract accuracy_metrics from evaluation_metrics
        const allMetrics = new Set<string>();
        source.forecasting_models.forEach((model: any) => {
          if (model.evaluation_metrics) {
            Object.keys(model.evaluation_metrics).forEach((metric) => {
              if (model.evaluation_metrics[metric] === true) {
                allMetrics.add(metric);
              }
            });
          }
        });
        initialData.accuracy_metrics = Array.from(allMetrics);
      }
      return initialData;
    }
    return undefined;
  };

  const getDataSourceInitialData = () => {
    // Return the API data directly - the dialog will transform it
    if (dataSourceByIdData?.data) {
      return dataSourceByIdData.data;
    }
    if (editingDataSource) {
      return editingDataSource;
    }
    return undefined;
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Section */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50 tracking-tight">
            Source /
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View forecasts, analyze SKUs, and make adjustments.
          </p>
        </div>
      </div>
      <div className="w-full bg-white p-3 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        {/* Tabs Section */}
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <div className="w-full flex justify-between items-center">
            <TabsList className="h-[36px] w-auto bg-graySecondary p-1 gap-1 rounded-sm justify-start dark:bg-gray-50">
              <TabsTrigger
                value="demand-source"
                className="h-7  text-sm rounded-sm data-[state=active]:bg-white dark:data-[state=active]:bg-gray-100 data-[state=active]:text-text   data-[state=inactive]:text-text/40 after:content-none"
              >
                Demand Source
              </TabsTrigger>
              <TabsTrigger
                value="data-source"
                className="h-7  text-sm rounded-sm data-[state=active]:bg-white dark:data-[state=active]:bg-gray-100 data-[state=active]:text-text   data-[state=inactive]:text-text/40 after:content-none"
              >
                Data Source
              </TabsTrigger>
              <TabsTrigger
                value="connection-profile"
                className="h-7  text-sm rounded-sm data-[state=active]:bg-white dark:data-[state=active]:bg-gray-100 data-[state=active]:text-text   data-[state=inactive]:text-text/40 after:content-none"
              >
                Connection Profile
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-3">
              {activeTab === "demand-source" && (
                <Button
                  onClick={handleOpenDemandSourceDialog}
                  className="shadow-sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Demand Source
                </Button>
              )}
              {activeTab === "data-source" && (
                <Button
                  onClick={handleOpenDataSourceDialog}
                  className="shadow-sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Data Source
                </Button>
              )}
              {activeTab === "connection-profile" && (
                <Button
                  disabled={true}
                  onClick={handleOpenConnectionProfileDialog}
                  className="shadow-sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Connection Profile
                </Button>
              )}
            </div>
          </div>

          {/* Demand Source Tab */}
          <TabsContent value="demand-source">
            {isLoadingDemandSources ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-gray-500">Loading demand sources...</div>
              </div>
            ) : demandSourcesError ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-red-500">
                  Error loading demand sources. Please try again.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by name..."
                    value={demandSourceSearch}
                    onChange={(e) => setDemandSourceSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <SourcesTable
                  sources={filteredDemandSources as DemandSource[]}
                  onEdit={handleEditDemandSource}
                  onDelete={handleDeleteDemandSource}
                />
              </div>
            )}
          </TabsContent>

          {/* Data Source Tab */}
          <TabsContent value="data-source">
            {isLoadingDataSources ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-gray-500">Loading data sources...</div>
              </div>
            ) : dataSourcesError ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-red-500">
                  Error loading data sources. Please try again.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by name..."
                    value={dataSourceSearch}
                    onChange={(e) => setDataSourceSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <DataSourcesTable
                  dataSources={filteredDataSources as DataSource[]}
                  onEdit={handleEditDataSource}
                  onDelete={handleDeleteDataSource}
                />
              </div>
            )}
          </TabsContent>

          {/* Connection Profile Tab */}
          <TabsContent value="connection-profile">
            {isLoadingProfiles ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-gray-500">
                  Loading connection profiles...
                </div>
              </div>
            ) : profilesError ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
                <div className="text-red-500">
                  Error loading connection profiles. Please try again.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search by name..."
                    value={connectionProfileSearch}
                    onChange={(e) => setConnectionProfileSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <ConnectionProfilesTable
                  profiles={filteredConnectionProfiles}
                  onEdit={handleEditConnectionProfile}
                  onDelete={handleDeleteConnectionProfile}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddSourceDialog
        open={isDemandSourceDialogOpen}
        onOpenChange={setIsDemandSourceDialogOpen}
        onSubmit={handleAddDemandSource}
        initialData={getDemandSourceInitialData()}
        isEditing={!!editingSource}
      />

      <AddDataSourceDialog
        open={isDataSourceDialogOpen}
        onOpenChange={setIsDataSourceDialogOpen}
        onSubmit={handleAddDataSource}
        initialData={getDataSourceInitialData()}
        isEditing={!!editingDataSource}
        onView={editingDataSource ? handleViewDataSource : undefined}
        onDelete={
          editingDataSource ? handleDeleteDataSourceFromDialog : undefined
        }
      />

      <AddConnectionProfileDialog
        open={isConnectionProfileDialogOpen}
        onOpenChange={setIsConnectionProfileDialogOpen}
        onSubmit={handleAddConnectionProfile}
        initialData={editingProfile || undefined}
        isEditing={!!editingProfile}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={isDeleteConfirmDialogOpen}
        onOpenChange={(open) => {
          if (!deleteDemandSourceMutation.isPending) {
            setIsDeleteConfirmDialogOpen(open);
            if (!open) {
              setSourceToDelete(null);
            }
          }
        }}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Delete Demand Source?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this demand source? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (!deleteDemandSourceMutation.isPending) {
                  setIsDeleteConfirmDialogOpen(false);
                  setSourceToDelete(null);
                }
              }}
              disabled={deleteDemandSourceMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteDemandSource}
              disabled={deleteDemandSourceMutation.isPending}
              isLoading={deleteDemandSourceMutation.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

ConfigureSourcesPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
