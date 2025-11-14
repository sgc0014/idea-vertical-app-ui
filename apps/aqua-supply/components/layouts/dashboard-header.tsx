import {
  useAccountDetails,
  useSubmitSupportRequest,
  type SupportRequestAttachmentPayload,
} from "@/hooks/data-fetching/useAccount";
import { useToast } from "@/hooks/use-toast";
import { cn, getInitials } from "@/lib/utils";
import { decode_auth_token } from "@/utilities/decode_auth_token";
import { format } from "date-fns";
import {
  AlertTriangle,
  BarChart3,
  Brain,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  Ticket,
  ImagePlus,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import LogoSvg from "../../public/images/logoSvg";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Sheet, SheetContent, SheetTrigger } from "../ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Tooltip } from "../ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";

// Types
interface NavigationItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

// Configuration
const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    path: "/dashboard",
    label: "Dashboard",
    icon: BarChart3,
  },
  {
    path: "/alerts",
    label: "Alert Management",
    icon: AlertTriangle,
  },
  {
    path: "/agents",
    label: "AI Hub",
    icon: Brain,
  },
];

const MAX_ATTACHMENT_COUNT = 5;
const MAX_ATTACHMENT_SIZE_MB = 5;
const SUPPORTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
];

const buildSupportEmailTemplate = (
  applicationName: string,
  username: string,
  requestedDate: string,
  issueSummary?: string,
  issueDescription?: string
) => {
  const summary =
    issueSummary?.trim() || "[Please Enter a Short summary of the issue]";
  const description =
    issueDescription?.trim() ||
    "[Please Enter a Detailed description of the issue - e.g., steps to reproduce, expected vs actual behavior, screenshots, etc.]";

  const subject = `Support Request - ${applicationName} | ${
    issueSummary?.trim() || "[Issue Summary]"
  }`;

  const body = [
    "Issue Summary:",
    `\t${summary}`,
    "",
    "Description / Details:",
    `\t${description}`,
    "",
    `Username - ${username}`,
    `Requested Date - ${requestedDate}`,
  ].join("\n");

  return {
    subject,
    body,
    mailto: `mailto:support@ideaboxai.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
};

const NavigationButton: React.FC<{
  item: NavigationItem;
  isActive: boolean;
  onClick: () => void;
  layout?: "desktop" | "mobile";
  className?: string;
}> = ({ item, isActive, onClick, layout = "desktop", className }) => {
  const Icon = item.icon;
  const gradientId = React.useId();
  const gradientTextClass = "bg-gradient-ocean bg-clip-text text-transparent";
  const isMobileLayout = layout === "mobile";
  return (
    <Button
      variant={"ghost"}
      onClick={onClick}
      className={cn(
        "gap-2",
        isMobileLayout
          ? "w-full justify-start px-4 py-4 text-base font-medium rounded-none "
          : undefined,
        className
      )}
    >
      <Icon
        size={isMobileLayout ? 18 : 16}
        className={cn(
          "transition-colors",
          isActive ? undefined : "text-gray-400"
        )}
        color={isActive ? `url(#${gradientId})` : undefined}
      >
        {isActive && (
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="16"
              y2="16"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="hsl(236 84% 57%)" />
              <stop offset="88%" stopColor="hsl(193 99% 55%)" />
            </linearGradient>
          </defs>
        )}
      </Icon>
      <span
        className={cn(
          "transition-colors",
          isMobileLayout ? "text-base font-medium" : "text-sm font-medium",
          isActive ? gradientTextClass : "text-gray-400"
        )}
      >
        {item.label}
      </span>
    </Button>
  );
};

const BrandingSection: React.FC = () => (
  <div className="md:flex hidden items-center space-x-3">
    <Link href="/dashboard/">
      <div className="flex items-center gap-2">
        <LogoSvg />
      </div>
    </Link>
    <div className="hidden lg:block">
      <h1 className="text-text text-sm font-semibold ">Aqua AI</h1>
      <p className="text-xs text-gray-400">AI-Powered Operations</p>
    </div>
  </div>
);

const NavigationSection: React.FC<{
  activePath: string;
  onNavigate: (path: string) => void;
}> = ({ activePath, onNavigate }) => (
  <div className="flex items-center space-x-6">
    {NAVIGATION_ITEMS.map((item) => (
      <NavigationButton
        key={item.path}
        item={item}
        isActive={activePath.includes(item.path)}
        onClick={() => onNavigate(item.path)}
      />
    ))}
  </div>
);

const MobileNavigation: React.FC<{
  activePath: string;
  onNavigate: (path: string) => void;
}> = ({ activePath, onNavigate }) => {
  const [open, setOpen] = React.useState(false);

  const handleNavigate = (path: string) => {
    onNavigate(path);
    setOpen(false);
  };

  return (
    <div className="md:hidden flex items-center gap-2">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[280px] bg-background p-0"
        >
          <div className="flex items-center justify-between px-6 py-4 ">
            <Link href="/dashboard/">
              <div className="flex items-center gap-2">
                <LogoSvg />
                <div>
                  <h2 className="text-base font-semibold text-text">Aqua AI</h2>
                  <p className="text-xs text-muted-foreground">
                    AI-Powered Operations
                  </p>
                </div>
              </div>
            </Link>
          </div>
          <nav className="py-2">
            {NAVIGATION_ITEMS.map((item) => (
              <NavigationButton
                key={item.path}
                item={item}
                layout="mobile"
                isActive={activePath.includes(item.path)}
                onClick={() => handleNavigate(item.path)}
              />
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      <div>
        {/*Current Page */}
        <span
          className={cn(
            "transition-colors",
            "bg-gradient-ocean bg-clip-text text-transparent font-semibold text-md"
          )}
        >
          {NAVIGATION_ITEMS.find((el) => activePath.includes(el.path))?.label ||
            "Dashboard"}
        </span>
      </div>
    </div>
  );
};

const UserDropdown: React.FC = () => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: accountData } = useAccountDetails();
  const { toast } = useToast();
  const [isHelpDialogOpen, setIsHelpDialogOpen] = React.useState(false);
  const [issueSummary, setIssueSummary] = React.useState("");
  const [issueDescription, setIssueDescription] = React.useState("");
  const [userDetails, setUserDetails] = React.useState<{
    name: string;
    email: string;
    tenant: string;
  } | null>(null);
  type SupportAttachment = {
    id: string;
    file: File;
    preview: string;
  };
  const [attachments, setAttachments] = React.useState<SupportAttachment[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const user = decode_auth_token();
    setUserDetails(user);
  }, []);

  const handleAttachmentSelection = React.useCallback(
    (fileList: FileList | null) => {
      if (!fileList) {
        return;
      }

      const files = Array.from(fileList);
      if (!files.length) {
        return;
      }

      const remainingSlots = MAX_ATTACHMENT_COUNT - attachments.length;
      if (remainingSlots <= 0) {
        toast({
          title: "Too many images",
          description: `You can attach up to ${MAX_ATTACHMENT_COUNT} images.`,
        });
        return;
      }

      const validFiles: File[] = [];

      files.slice(0, remainingSlots).forEach((file) => {
        if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
          toast({
            title: "Unsupported file type",
            description: "Please upload PNG, JPG, JPEG, GIF, or WEBP images.",
            variant: "destructive",
          });
          return;
        }

        if (file.size > MAX_ATTACHMENT_SIZE_MB * 1024 * 1024) {
          toast({
            title: "Image too large",
            description: `Each image must be ${MAX_ATTACHMENT_SIZE_MB}MB or smaller.`,
            variant: "destructive",
          });
          return;
        }

        const isDuplicate = attachments.some(
          (attachment) =>
            attachment.file.name === file.name &&
            attachment.file.size === file.size &&
            attachment.file.lastModified === file.lastModified
        );

        if (isDuplicate) {
          toast({
            title: "Duplicate image",
            description: `${file.name} is already attached.`,
          });
          return;
        }

        validFiles.push(file);
      });

      if (!validFiles.length) {
        return;
      }

      Promise.all(
        validFiles.map(
          (file) =>
            new Promise<SupportAttachment>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                resolve({
                  id: `${file.name}-${file.lastModified}`,
                  file,
                  preview: reader.result as string,
                });
              };
              reader.onerror = () => {
                reject(reader.error);
              };
              reader.readAsDataURL(file);
            })
        )
      )
        .then((newAttachments) => {
          setAttachments((prev) => [...prev, ...newAttachments]);
        })
        .catch((error) => {
          console.error(error);
          toast({
            title: "Unable to attach image",
            description:
              "We couldn't read one of the selected files. Please try again.",
            variant: "destructive",
          });
        });
    },
    [attachments, toast]
  );

  const handleRemoveAttachment = React.useCallback((id: string) => {
    setAttachments((prev) => prev.filter((attachment) => attachment.id !== id));
  }, []);

  const requestedDate = React.useMemo(
    () => format(new Date(), "dd MMM yyyy HH:mm"),
    []
  );

  const applicationName = React.useMemo(() => {
    if (
      typeof window !== "undefined" &&
      window?.location?.hostname?.includes("demand")
    ) {
      return "Demand Forecasting";
    }
    return "Aqua Supply Chain";
  }, []);

  const username =
    accountData?.data?.username || accountData?.data?.email || "";

  const supportEmailTemplate = React.useMemo(
    () =>
      buildSupportEmailTemplate(
        applicationName,
        username,
        requestedDate,
        issueSummary,
        issueDescription
      ),
    [applicationName, username, requestedDate, issueSummary, issueDescription]
  );

  const resetSupportForm = React.useCallback(() => {
    setIssueSummary("");
    setIssueDescription("");
    setAttachments([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [fileInputRef]);

  const supportRequestMutation = useSubmitSupportRequest();
  const isSubmittingRequest = supportRequestMutation.isPending;

  const handleSupportSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const trimmedSummary = issueSummary.trim();
      const trimmedDescription = issueDescription.trim();

      if (!trimmedSummary || !trimmedDescription) {
        toast({
          title: "Add more detail",
          description:
            "Please include both a summary and a description so our support team can help quickly.",
        });
        return;
      }

      try {
        const attachmentPayload: SupportRequestAttachmentPayload[] =
          attachments.map(({ file, preview }) => ({
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: preview,
          }));
        await supportRequestMutation.mutateAsync({
          applicationName,
          username,
          requestedDate,
          issueSummary: trimmedSummary,
          issueDescription: trimmedDescription,
          subject: supportEmailTemplate.subject,
          body: supportEmailTemplate.body,
          attachments: attachmentPayload,
        });
        toast({
          title: "Request submitted",
          description: "Thanks! Our support team will reach out soon.",
        });
        setIsHelpDialogOpen(false);
        resetSupportForm();
      } catch (error: unknown) {
        console.error(error);
        toast({
          title: "Unable to submit request",
          description:
            error instanceof Error
              ? error.message
              : "Please try again. If this continues, contact us via email.",
          variant: "destructive",
        });
      }
    },
    [
      applicationName,
      issueDescription,
      issueSummary,
      requestedDate,
      resetSupportForm,
      supportEmailTemplate.body,
      supportEmailTemplate.subject,
      toast,
      username,
      attachments,
      supportRequestMutation,
    ]
  );

  return (
    <Dialog open={isHelpDialogOpen} onOpenChange={setIsHelpDialogOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="relative flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Avatar className="h-8 w-8 rounded-sm bg-primary border">
              <AvatarImage
                src={accountData?.data?.profile_image_url || undefined}
              />
              <AvatarFallback className="h-8 w-8 rounded-sm text-xs">
                {getInitials(
                  accountData?.data?.full_name || userDetails?.name || ""
                )}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="end" className="mb-2">
          {theme === "light" ? (
            <DropdownMenuItem
              className="flex justify-between w-56"
              onClick={() => setTheme("dark")}
            >
              <div className="flex items-center gap-2">
                <Sun width={16} height={16} />
                Light Mode
              </div>
              <Tooltip message={<p>Enable dark mode</p>}>
                <Button
                  size="icon_small"
                  variant="icon"
                  className="bg-transparent"
                >
                  <span className="sr-only">Toggle theme</span>
                  <Moon />
                </Button>
              </Tooltip>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="flex justify-between w-56"
              onClick={() => setTheme("light")}
            >
              <div className="flex items-center gap-2">
                <Moon width={16} height={16} />
                Dark Mode
              </div>
              <Tooltip message={<p>Enable light mode</p>}>
                <Button
                  size="icon_small"
                  variant="icon"
                  className="bg-transparent"
                >
                  <Sun />
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </Tooltip>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            className="flex justify-between w-56"
            onClick={() => {
              router.push("/settings/account");
            }}
          >
            <div className="flex items-center gap-2">
              <Settings width={16} height={16} />
              Settings
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="flex justify-between w-56 cursor-pointer"
            onSelect={() => setIsHelpDialogOpen(true)}
          >
            <div className="flex items-center gap-2">
              <Ticket width={16} height={16} />
              Help
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              // Clear all caches before logout
              const { clearCubeCache } = await import("@workspace/ui/lib/api/cubeApi");
              const { useDashboardStore } = await import("@workspace/ui/context/dashboard-context");
              const queryClient = (await import("@/lib/query-client")).default;
              
              clearCubeCache();
              useDashboardStore.getState().resetDashboardStore();
              queryClient.clear(); // Clear React Query cache
              
              // Clear auth and redirect
              document.cookie =
                "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
              router.push(`/auth/login`);
            }}
          >
            <LogOut width={16} height={16} />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogContent size="md" className="max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Contact Support</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s going on and we&apos;ll follow up shortly. You
            can also open your email client for a copy of this message.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-1 flex-col gap-4 overflow-y-auto"
          onSubmit={handleSupportSubmit}
        >
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="issue-summary">Issue summary</Label>
              <Input
                id="issue-summary"
                placeholder="Briefly describe the issue"
                value={issueSummary}
                onChange={(event) => setIssueSummary(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="issue-description">Description / details</Label>
              <Textarea
                id="issue-description"
                placeholder="Add steps to reproduce, expected vs actual behavior, screenshots, etc."
                value={issueDescription}
                onChange={(event) => setIssueDescription(event.target.value)}
                rows={6}
              />
            </div>
          </div>

          <div className="grid gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="support-attachments" className="mb-0">
                Screenshots / images{" "}
                <span className="text-xs text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <span className="text-xs text-muted-foreground">
                {attachments.length}/{MAX_ATTACHMENT_COUNT}
              </span>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {attachments.map(({ id, file, preview }) => (
                  <div
                    key={id}
                    className="relative h-20 w-20 overflow-hidden rounded-md border border-border bg-background-second"
                  >
                    <Image
                      src={preview}
                      alt={file.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-background/80"
                      onClick={() => handleRemoveAttachment(id)}
                    >
                      <X className="h-3 w-3" />
                      <span className="sr-only">Remove {file.name}</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <input
              id="support-attachments"
              ref={fileInputRef}
              type="file"
              accept={SUPPORTED_IMAGE_TYPES.join(",")}
              multiple
              className="hidden"
              onChange={(event) => {
                handleAttachmentSelection(event.target.files);
                if (event.target) {
                  event.target.value = "";
                }
              }}
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={attachments.length >= MAX_ATTACHMENT_COUNT}
                className="flex items-center gap-2"
              >
                <ImagePlus className="h-4 w-4" />
                <span>Upload images</span>
              </Button>
              <p className="text-xs text-muted-foreground">
                PNG, JPG, JPEG, GIF, WEBP up to {MAX_ATTACHMENT_SIZE_MB}MB each.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                resetSupportForm();
                setIsHelpDialogOpen(false);
              }}
              disabled={isSubmittingRequest}
            >
              Cancel
            </Button>

            <Button type="submit" isLoading={isSubmittingRequest}>
              Submit request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const UtilitiesSection: React.FC = () => (
  <div className="flex items-center space-x-4">
    <UserDropdown />
  </div>
);

// Main Component
export default function DashboardHeader() {
  const router = useRouter();
  const activePath = router.pathname;

  const handleNavigation = (path: string) => {
    router.push(path);
  };

  return (
    <header className="bg-background-second shadow-sm relative border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4 z-20">
      <div className="flex items-center justify-between w-[95%] max-w-[1584px] mx-auto gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <MobileNavigation
            activePath={activePath}
            onNavigate={handleNavigation}
          />
          <BrandingSection />
        </div>
        <div className="hidden md:flex flex-1 justify-center">
          <NavigationSection
            activePath={activePath}
            onNavigate={handleNavigation}
          />
        </div>
        <UtilitiesSection />
      </div>
    </header>
  );
}
