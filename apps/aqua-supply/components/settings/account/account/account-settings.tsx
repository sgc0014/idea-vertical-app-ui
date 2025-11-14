import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Lock,
  Trash2,
  Camera,
  X,
  Upload,
  Eye,
  EyeOff,
  Check,
  Loader2,
} from "lucide-react";
import Image from "next/image";
import { useState, useRef, useEffect } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useAccountDetails,
  useChangePassword,
  useDeleteAccount,
  useDeleteProfileImage,
  useUpdateProfile,
  useUploadProfileImage,
} from "@/hooks/data-fetching/useAccount";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/router";
import { Skeleton } from "@/components/ui/skeleton";

function AccountSettingsSkeleton() {
  return (
    <div className="py-6">
      <div className="max-w-5xl space-y-6">
        <div className="bg-gray-50 rounded-lg py-3 px-3">
          <div className="space-y-6">
            <div>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-64 mt-1" />
            </div>

            <div className="space-y-4">
              <div>
                <Skeleton className="h-4 w-16 mb-1" />
                <Skeleton className="h-4 w-48" />
              </div>

              <div>
                <Skeleton className="h-4 w-24 mb-1" />
                <div className="flex items-center gap-4">
                  <Skeleton className="h-16 w-16 rounded-lg" />
                </div>
              </div>

              <div>
                <Skeleton className="h-4 w-20 mb-1" />
                <div className="flex gap-4 items-start max-w-md">
                  <Skeleton className="h-10 flex-1" />
                  <Skeleton className="h-10 w-20" />
                </div>
                <Skeleton className="h-4 w-72 mt-1" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg py-3 px-3">
          <div className="flex justify-between items-center">
            <div>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-64 mt-1" />
            </div>
            <Skeleton className="h-10 w-36" />
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg py-3 px-3">
          <div className="flex justify-between items-center">
            <div>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-96 mt-1" />
            </div>
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountSettings() {
  const { data: accountData, isLoading: isLoadingAccount } =
    useAccountDetails();
  const { mutate: updateProfile, isPending: isUpdatingProfile } =
    useUpdateProfile(accountData?.data?.id || "");
  const { mutateAsync: uploadImage, isPending: isUploadingImage } =
    useUploadProfileImage(accountData?.data?.id || "");
  const { mutateAsync: deleteImage, isPending: isDeletingImage } =
    useDeleteProfileImage(accountData?.data?.id || "");
  const { mutateAsync: changePassword } = useChangePassword(
    accountData?.data?.id || ""
  );
  const { mutateAsync: deleteAccount } = useDeleteAccount(
    accountData?.data?.id || ""
  );

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isNewPasswordFocused, setIsNewPasswordFocused] = useState(false);
  const [isConfirmPasswordFocused, setIsConfirmPasswordFocused] =
    useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const [passwordConditions, setPasswordConditions] = useState({
    hasEightChars: false,
    hasUpperCase: false,
    hasNumber: false,
    passwordsMatch: false,
  });

  // Check if we have the required user ID
  const userId = accountData?.data?.id;
  const hasUserId = !!userId;

  useEffect(() => {
    if (accountData?.data) {
      const [first, ...lastParts] = accountData.data.full_name?.split(" ") || [
        "",
      ];
      setFirstName(first || "");
      setLastName(lastParts.join(" ") || "");
      setProfileImage(accountData.data.profile_image_url);
    }
  }, [accountData]);

  useEffect(() => {
    setPasswordConditions({
      hasEightChars: newPassword.length >= 8,
      hasUpperCase: /[A-Z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      passwordsMatch: newPassword === confirmPassword && newPassword !== "",
    });
  }, [newPassword, confirmPassword]);

  const isFormValid = () => {
    return (
      currentPassword &&
      Object.values(passwordConditions).every((condition) => condition)
    );
  };

  const handleFileSelect = async (file: File) => {
    if (!hasUserId) {
      toast({
        title: "Error",
        description: "User ID not available",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size should not exceed 2MB",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("image_file", file);

    try {
      await uploadImage(formData);
      toast({
        title: "Success",
        description: "Profile image updated successfully",
      });
      setIsUploadOpen(false);
    } catch (error) {
      console.error("Error uploading profile image", error);
      toast({
        title: "Error",
        description: "Failed to upload profile image",
        variant: "destructive",
      });
    }
  };

  const handleDeleteImage = async () => {
    if (!hasUserId) {
      toast({
        title: "Error",
        description: "User ID not available",
        variant: "destructive",
      });
      return;
    }

    try {
      await deleteImage();
      setProfileImage(null);
      toast({
        title: "Success",
        description: "Profile image deleted successfully",
      });
      setIsUploadOpen(false);
    } catch (error) {
      console.error("Error deleting profile image", error);
      toast({
        title: "Error",
        description: "Failed to delete profile image",
        variant: "destructive",
      });
    }
  };

  const handleUpdateProfile = async () => {
    if (!hasUserId) {
      toast({
        title: "Error",
        description: "User ID not available",
        variant: "destructive",
      });
      return;
    }

    try {
      await updateProfile({ first_name: firstName, last_name: lastName });
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      console.error("Error updating profile", error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    }
  };

  const handleChangePassword = async () => {
    if (!hasUserId) {
      toast({
        title: "Error",
        description: "User ID not available",
        variant: "destructive",
      });
      return;
    }
    try {
      await changePassword({ password: newPassword });
      toast({
        title: "Success",
        description: "Password changed successfully",
      });
      setIsPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Error changing password", error);
      toast({
        title: "Error",
        description: "Failed to change password",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (!hasUserId) {
      toast({
        title: "Error",
        description: "User ID not available",
        variant: "destructive",
      });
      return;
    }

    try {
      await deleteAccount();
      
      // Clear all caches before logout
      const { clearCubeCache } = await import("@workspace/ui/lib/api/cubeApi");
      const { useDashboardStore } = await import("@workspace/ui/context/dashboard-context");
      const queryClient = (await import("@/lib/query-client")).default;
      
      clearCubeCache();
      useDashboardStore.getState().resetDashboardStore();
      queryClient.clear(); // Clear React Query cache
      
      toast({
        title: "Success",
        description: "Account deleted successfully",
      });
      document.cookie =
        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      router.push(`/auth/login`);
    } catch (error) {
      console.error("Error deleting account", error);
      toast({
        title: "Error",
        description: "Failed to delete account",
        variant: "destructive",
      });
    }
  };

  if (isLoadingAccount) {
    return <AccountSettingsSkeleton />;
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleFileSelect(file);
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  return (
    <div className="py-6">
      <div className="max-w-5xl space-y-6">
        {/* Manage Profile Section */}
        <div className="bg-gray-50 rounded-lg py-3 px-3 border">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm text-text font-medium">Manage Profile</h3>
              <p className="text-sm text-muted-foreground">
                Manage your profile picture and basic profile details
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col">
                <Label>Email</Label>
                <Label className="text-sm text-text hover:underline cursor-pointer">
                  {accountData?.data.email}
                </Label>
              </div>
              <div>
                <Label>Profile Image</Label>
                <div className="mt-1">
                  <Popover open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                    <PopoverTrigger asChild>
                      <div className="relative w-16 h-16 rounded-lg bg-gray-200 dark:bg-gray-800 cursor-pointer group overflow-hidden">
                        {isUploadingImage ? (
                          <div className="w-full h-full flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
                          </div>
                        ) : profileImage ? (
                          <Image
                            src={profileImage}
                            alt="Profile"
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Camera className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="w-6 h-6 text-white" />
                        </div>
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-80 p-3"
                      side="right"
                      align="start"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium">Upload</h3>
                        <Button
                          variant="ghost"
                          className="h-auto p-0"
                          onClick={() => setIsUploadOpen(false)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center space-x-2 justify-center">
                        {profileImage && (
                          <div className="relative w-24 h-24 rounded-lg overflow-hidden">
                            <Image
                              src={profileImage}
                              alt="Preview"
                              fill
                              className="object-cover"
                            />
                            <div className="absolute inset-0 bg-black/50 flex flex-col justify-end">
                              <button
                                onClick={handleDeleteImage}
                                disabled={isDeletingImage}
                                className="w-full py-2 px-2 text-black bg-background-first/50 hover:bg-background-first/70 transition-colors flex items-center justify-center gap-2 font-inter text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isDeletingImage ? (
                                  <Loader2 className="w-4 h-4 text-text dark:text-white animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4 text-text dark:text-white" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`mt-4 border-2 border-dashed rounded-lg p-6 text-center font-inter ${
                          isDragging
                            ? "border-primary bg-primary/10"
                            : "border-gray-300"
                        }`}
                      >
                        {isUploadingImage ? (
                          <div className="flex flex-col items-center">
                            <Loader2 className="mx-auto h-8 w-8 text-gray-400 animate-spin" />
                            <div className="mt-2">
                              <span className="text-sm text-gray-500">
                                Uploading...
                              </span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <Upload className="mx-auto h-8 w-8 text-gray-400" />
                            <div className="mt-2">
                              <span className="text-sm text-gray-500">
                                Drop files here or{" "}
                              </span>
                              <label
                                htmlFor="file-upload"
                                className="text-sm text-primary hover:underline cursor-pointer"
                              >
                                browse files
                              </label>
                              <input
                                id="file-upload"
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageChange}
                                accept=".jpg,.jpeg,.png"
                                className="hidden"
                              />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              JPG, JPEG, PNG files only. Max 2 MB
                            </p>
                          </>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div>
                <div className="flex items-end max-w-md gap-2">
                  <div className="flex flex-col flex-1">
                    <Label className="mb-2">First Name</Label>
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="bg-background-second"
                    />
                  </div>
                  <div className="flex flex-col flex-1">
                    <Label className="mb-2">Last Name</Label>
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="bg-background-second"
                    />
                  </div>
                  <Button
                    onClick={handleUpdateProfile}
                    disabled={isUpdatingProfile || !hasUserId}
                    className="ml-2 h-10"
                  >
                    {isUpdatingProfile ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Save"
                    )}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Enter your first name and last name that will appear on your
                  profile.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Section */}
        <div className="bg-gray-50 rounded-lg py-3 px-3 border">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm text-text font-medium">Change Password</h3>
              <p className="text-sm text-muted-foreground">
                You can change your current password for your account.
              </p>
            </div>
            <Button
              variant="outline"
              className="bg-background-second hover:bg-gray-100 transition-colors"
              onClick={() => setIsPasswordDialogOpen(true)}
              disabled={!hasUserId}
            >
              <Lock className="w-3 h-3 mr-2" />
              Change Password
            </Button>
          </div>
        </div>

        <Dialog
          open={isPasswordDialogOpen}
          onOpenChange={setIsPasswordDialogOpen}
        >
          <DialogContent className="sm:max-w-md font-inter">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                Change Your Password
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Current Password</Label>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? "text" : "password"}
                    placeholder="Please enter your current password"
                    className="pr-10"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>New Password</Label>
                <div className="relative">
                  <Input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Please enter your new password"
                    className="pr-10"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    onFocus={() => setIsNewPasswordFocused(true)}
                    onBlur={() => setIsNewPasswordFocused(false)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {isNewPasswordFocused && (
                  <div className="text-sm space-y-1">
                    <div
                      className={`flex items-center gap-2 ${
                        passwordConditions.hasEightChars
                          ? "text-green-500"
                          : "text-gray-500"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>Use at least 8 characters</span>
                    </div>
                    <div
                      className={`flex items-center gap-2 ${
                        passwordConditions.hasUpperCase
                          ? "text-green-500"
                          : "text-gray-500"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>Include at least one uppercase letter</span>
                    </div>
                    <div
                      className={`flex items-center gap-2 ${
                        passwordConditions.hasNumber
                          ? "text-green-500"
                          : "text-gray-500"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>Include at least one number</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Please confirm your new password"
                    className="pr-10"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onFocus={() => setIsConfirmPasswordFocused(true)}
                    onBlur={() => setIsConfirmPasswordFocused(false)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {isConfirmPasswordFocused && (
                  <div
                    className={`flex items-center gap-2 text-sm ${
                      passwordConditions.passwordsMatch
                        ? "text-green-500"
                        : "text-gray-500"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>Passwords match</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPasswordDialogOpen(false);
                  setNewPassword("");
                  setConfirmPassword("");
                  setCurrentPassword("");
                }}
              >
                Cancel
              </Button>
              <Button
                disabled={!isFormValid() || !hasUserId}
                onClick={handleChangePassword}
              >
                Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Account Section */}
        <div className="bg-gray-50 rounded-lg py-3 px-3 border">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm text-text font-medium">Delete Account</h3>
              <p className="text-sm text-muted-foreground">
                This action is irreversible, and all information associated with
                your account will be permanently deleted.
              </p>
            </div>
            <Button
              variant="outline"
              className="text-destructive dark:text-destructive hover:text-destructive bg-background-second transition-colors"
              onClick={() => setIsDeleteDialogOpen(true)}
              disabled={!hasUserId}
            >
              <Trash2 className="w-3 h-3 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md font-inter">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-center">
                Delete Account?
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-gray-500 text-center text-sm">
                {`Make sure to confirm that you want to delete the account as this action is irreversible.`}
              </p>
              <p className="text-sm text-text text-center">
                {`To confirm, type "delete my account" in the input below.`}
              </p>
              <Input
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                className="text-center"
              />
            </div>
            <div className="flex justify-center gap-4 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setDeleteConfirmation("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={
                  deleteConfirmation !== "delete my account" || !hasUserId
                }
                onClick={handleDeleteAccount}
              >
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
