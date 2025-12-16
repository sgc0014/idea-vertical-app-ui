import React from "react";
import { format } from "date-fns";
import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";

const MAX_ATTACHMENT_COUNT = 5;
const MAX_ATTACHMENT_SIZE_MB = 5;
const SUPPORTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
];

export interface SupportAttachment {
  id: string;
  file: File;
  preview: string;
}

export interface SupportRequestAttachmentPayload {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface SupportRequestPayload {
  applicationName: string;
  username: string;
  requestedDate: string;
  issueSummary: string;
  issueDescription: string;
  subject: string;
  body: string;
  attachments: SupportRequestAttachmentPayload[];
  mode: "development" | "production";
}

interface SupportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  applicationName: string;
  username: string;
  onSubmit: (payload: SupportRequestPayload) => Promise<unknown>;
  onToast: (toast: {
    title: string;
    description?: string;
    variant?: "default" | "destructive";
  }) => void;
}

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

export const SupportDialog: React.FC<SupportDialogProps> = ({
  isOpen,
  onOpenChange,
  applicationName,
  username,
  onSubmit,
  onToast,
}) => {
  const [issueSummary, setIssueSummary] = React.useState("");
  const [issueDescription, setIssueDescription] = React.useState("");
  const [attachments, setAttachments] = React.useState<SupportAttachment[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const requestedDate = React.useMemo(
    () => format(new Date(), "dd MMM yyyy HH:mm"),
    []
  );

  const mode = React.useMemo(() => {
    if (typeof window !== "undefined") {
      const hostname = window.location.hostname;
      return hostname.includes("dev.") ? "development" : "production";
    }
    return "production";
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
        onToast({
          title: "Too many images",
          description: `You can attach up to ${MAX_ATTACHMENT_COUNT} images.`,
        });
        return;
      }

      const validFiles: File[] = [];

      files.slice(0, remainingSlots).forEach((file) => {
        if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
          onToast({
            title: "Unsupported file type",
            description: "Please upload PNG, JPG, JPEG, GIF, or WEBP images.",
            variant: "destructive",
          });
          return;
        }

        if (file.size > MAX_ATTACHMENT_SIZE_MB * 1024 * 1024) {
          onToast({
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
          onToast({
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
          onToast({
            title: "Unable to attach image",
            description:
              "We couldn't read one of the selected files. Please try again.",
            variant: "destructive",
          });
        });
    },
    [attachments, onToast]
  );

  const handleRemoveAttachment = React.useCallback((id: string) => {
    setAttachments((prev) => prev.filter((attachment) => attachment.id !== id));
  }, []);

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
  }, []);

  const handleSupportSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const trimmedSummary = issueSummary.trim();
      const trimmedDescription = issueDescription.trim();

      if (!trimmedSummary || !trimmedDescription) {
        onToast({
          title: "Add more detail",
          description:
            "Please include both a summary and a description so our support team can help quickly.",
        });
        return;
      }

      try {
        setIsSubmitting(true);
        const attachmentPayload: SupportRequestAttachmentPayload[] =
          attachments.map(({ file, preview }) => ({
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: preview,
          }));
        await onSubmit({
          applicationName,
          username,
          requestedDate,
          issueSummary: trimmedSummary,
          issueDescription: trimmedDescription,
          subject: supportEmailTemplate.subject,
          body: supportEmailTemplate.body,
          attachments: attachmentPayload,
          mode,
        });
        onToast({
          title: "Request submitted",
          description: "Thanks! Our support team will reach out soon.",
        });
        onOpenChange(false);
        resetSupportForm();
      } catch (error: unknown) {
        console.error(error);
        onToast({
          title: "Unable to submit request",
          description:
            error instanceof Error
              ? error.message
              : "Please try again. If this continues, contact us via email.",
          variant: "destructive",
        });
      } finally {
        setIsSubmitting(false);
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
      onToast,
      username,
      attachments,
      onSubmit,
      onOpenChange,
      mode,
    ]
  );

  const handleClose = React.useCallback(() => {
    resetSupportForm();
    onOpenChange(false);
  }, [resetSupportForm, onOpenChange]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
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
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>

            <Button type="submit" isLoading={isSubmitting}>
              Submit request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
