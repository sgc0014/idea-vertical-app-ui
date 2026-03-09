import AddConnectionProfileDialog, {
  ConnectionProfileFormData,
} from "@/components/connection-profiles/add-connection-profile-dialog";
import ConnectionProfilesTable from "@/components/connection-profiles/connection-profiles-table";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  ConnectionProfile,
  useConnectionProfiles,
  useCreateConnectionProfile,
  useDeleteConnectionProfile,
  useUpdateConnectionProfile,
} from "@/hooks/data-fetching/useConnectionProfiles";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import { ReactElement, useState } from "react";

export default function ConnectionProfilesPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProfile, setEditingProfile] =
    useState<ConnectionProfile | null>(null);

  // API hooks
  const { data: profilesData, isLoading, error } = useConnectionProfiles();
  const createMutation = useCreateConnectionProfile();
  const updateMutation = useUpdateConnectionProfile();
  const deleteMutation = useDeleteConnectionProfile();

  const profiles = profilesData?.data?.connectionProfiles || [];

  const handleAddProfile = async (formData: ConnectionProfileFormData) => {
    try {
      if (editingProfile) {
        // Update existing profile
        await updateMutation.mutateAsync({
          id: editingProfile.id,
          ...formData,
        });
        toast({
          title: "Success",
          description: "Connection profile updated successfully",
        });
      } else {
        // Create new profile
        await createMutation.mutateAsync(formData);
        toast({
          title: "Success",
          description: "Connection profile added successfully",
        });
      }

      setEditingProfile(null);
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save connection profile",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (profile: ConnectionProfile) => {
    setEditingProfile(profile);
    setIsDialogOpen(true);
  };

  const handleDelete = async (profileId: string) => {
    if (confirm("Are you sure you want to delete this connection profile?")) {
      try {
        await deleteMutation.mutateAsync(profileId);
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

  const handleOpenDialog = () => {
    setEditingProfile(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Section */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50 tracking-tight">
            Connection Profiles
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage database and API connection profiles for your data sources
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={true} onClick={handleOpenDialog} className="shadow-sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Connection Profile
          </Button>
        </div>
      </div>

      {/* Table Section */}
      {isLoading ? (
        <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <div className="dark:text-white text-gray-500">Loading connection profiles...</div>
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <div className="dark:text-white text-red-500">
            Error loading connection profiles. Please try again.
          </div>
        </div>
      ) : (
        <ConnectionProfilesTable
          profiles={profiles}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Dialog */}
      <AddConnectionProfileDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSubmit={handleAddProfile}
        initialData={editingProfile || undefined}
        isEditing={!!editingProfile}
      />
    </div>
  );
}

ConnectionProfilesPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
