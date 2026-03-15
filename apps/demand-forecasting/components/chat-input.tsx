import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip } from "@/components/ui/tooltip";
import { AttachmentIcon } from "@/components/ui/attachment-icon";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useMutationState } from "@tanstack/react-query";
import {
  ArrowUp,
  MessageCircleQuestionIcon,
  Mic,
  Paperclip,
  Square,
  X,
} from "lucide-react";
import Image from "next/image";
import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  useGetPresignedUrl,
  useUploadToS3,
} from "@/hooks/data-fetching/useS3Upload";
import { useRouter } from "next/router";
import { useProcessSessionAttachment } from "@/hooks/data-fetching/useKnowledgebase";
import { useAttachmentIds } from "@/contexts/attachment-context";
import { useCreateSession } from "@/hooks/data-fetching/useSession";
import { generateSessionNameFromMessage } from "@/lib/session-utils";
import { SlashSkillsOverlay, type Skill } from "./slash-skills-overlay";

// SpeechRecognition type declaration
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  length: number;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

interface ChatInputProps {
  onSubmit: (message: string, attachments?: AttachmentMeta[]) => void;
  cancelRequest: () => void;
  defaultMessage?: string;
  isSending?: boolean;
  isDisabled?: boolean;
  inputDisabled?: boolean;
  isInitiateLoading?: boolean;
  setDefaultMessage?: (message: string) => void;
  setQuestionOpen?: Dispatch<SetStateAction<boolean>>;
  questionOpen?: boolean;
}

interface AttachmentPreview {
  file: File;
  preview: string | null;
  isImage: boolean;
  isUploading?: boolean;
  uploadProgress?: number;
  hasError?: boolean;
}

export interface AttachmentMeta {
  name: string;
  type: string;
  s3Path: string;
  url: string;
}

export function ChatInput({
  onSubmit,
  cancelRequest,
  defaultMessage,
  isSending,
  isDisabled,
  inputDisabled = false,
  isInitiateLoading,
  questionOpen,
  setQuestionOpen,
}: ChatInputProps) {
  const { toast } = useToast();
  const [inputText, setInputText] = useState(defaultMessage || "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Slash skills
  const [skills, setSkills] = useState<Skill[]>([]);
  useEffect(() => {
    const backendUrl = process.env.NEXT_PUBLIC_COPILOT_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "https://clark-construction-ai-backend.onrender.com";
    fetch(`${backendUrl}/copilotagent/skills`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setSkills(data); })
      .catch(() => {});
  }, []);

  const handleSkillSelect = useCallback((skill: Skill) => {
    setInputText("");
    onSubmit(skill.command);
  }, [onSubmit]);

  useLayoutEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
  }, [inputText]);

  useEffect(() => {
    if (defaultMessage) {
      setInputText(defaultMessage);
    }
  }, [defaultMessage]);

  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [attachmentPreviews, setAttachmentPreviews] = useState<
    AttachmentPreview[]
  >([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  const recognitionRef = useRef<any | null>(null);
  const mutationState = useMutationState({
    filters: { mutationKey: ["stop-chat"] },
  });
  const status =
    mutationState && mutationState.length > 0
      ? mutationState[mutationState.length - 1]
      : null;

  const { mutateAsync: getPresignedUrl } = useGetPresignedUrl();
  const { mutateAsync: uploadToS3 } = useUploadToS3();

  const router = useRouter();
  const agentId = router.query.agent as string;
  const sessionId = router.query.chat_id as string;
  const [currentSessionId, setCurrentSessionId] = useState(sessionId);
  const { mutateAsync: processSessionAttachment } =
    useProcessSessionAttachment(currentSessionId);
  const {
    attachmentIds,
    attachmentDetails,
    setAttachmentIds,
    setAttachmentDetails,
  } = useAttachmentIds();
  const { mutateAsync: createSession } = useCreateSession(agentId);

  // Add refs to track latest state values
  const latestAttachmentIdsRef = useRef<string[]>(attachmentIds);
  const latestAttachmentDetailsRef =
    useRef<AttachmentMeta[]>(attachmentDetails);

  useEffect(() => {
    latestAttachmentIdsRef.current = attachmentIds;
    latestAttachmentDetailsRef.current = attachmentDetails;
  }, [attachmentIds, attachmentDetails]);

  // Add effect to reset attachments when there's no sessionId and no attachments query parameter
  useEffect(() => {
    const hasAttachments = router.query.attachments === "true";
    if (!sessionId && !hasAttachments) {
      setCurrentSessionId("");
      setAttachments([]);
      setAttachmentPreviews([]);
      setAttachmentIds([]);
      setAttachmentDetails([]);
    }
    // eslint-disable-next-line
  }, [sessionId, router.query.attachments]);

  // Add a derived state to check if any attachment is uploading or processing
  const isAnyUploading = attachmentPreviews.some((p) => p.isUploading);

  // Add a derived state for valid attachments (excluding errored ones)
  const validAttachments = attachments.filter((attachment) => {
    const preview = attachmentPreviews.find(
      (p) => p.file.name === attachment.name
    );
    const isValid = preview && !preview.hasError;
    return isValid;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window?.SpeechRecognition || window?.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "en-US"; // Set desired language

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = Array.from(event.results)
          .map((result: SpeechRecognitionResult) => result[0])
          .map((result) => result.transcript)
          .join("");
        setInputText(transcript);
      };

      recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        setRecognitionError(event.error);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setIsSpeechSupported(false);
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setRecognitionError(null);
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  function shortUUID() {
    return Math.random().toString(36).substring(2, 8);
  }

  const handleMultipleFileUpload = async (files: File[]) => {
    // Create session once at the beginning if needed
    let sessionIdToUse = currentSessionId;

    if (!sessionIdToUse && sessionIdToUse === "") {
      const newSessionName = generateSessionNameFromMessage(
        inputText,
        files.map((f) => f.name)
      );
      const sessionResponse = await createSession({
        session_name: newSessionName,
      });
      sessionIdToUse = sessionResponse.data.id;
      setCurrentSessionId(sessionIdToUse);

      // Update URL immediately after session creation
      router.replace(
        {
          pathname: router.pathname,
          query: {
            ...router.query,
            chat_id: sessionIdToUse,
            attachments: "true",
          },
        },
        undefined,
        { shallow: true }
      );
    }

    // Upload all files in parallel using Promise.all
    const uploadPromises = files.map((file) =>
      handleFileUpload(file, sessionIdToUse)
    );

    try {
      await Promise.all(uploadPromises);
    } catch (error) {
      // Individual file errors are handled within handleFileUpload
      // This catch block handles any unexpected errors during parallel execution
      console.error("Error during parallel file upload:", error);
    }
  };

  const handleFileUpload = async (file: File, existingSessionId?: string) => {
    // Check if we've reached the attachment limit (excluding errored attachments)
    const validAttachmentCount = attachments.filter((attachment) => {
      const preview = attachmentPreviews.find(
        (p) => p.file.name === attachment.name
      );
      return preview && !preview.hasError;
    }).length;
    if (validAttachmentCount >= 5) {
      toast({
        title: "Attachment limit reached",
        description: "You can only attach up to 5 files per message",
        variant: "destructive",
      });
      return;
    }

    try {
      setAttachmentPreviews((prev) => [
        ...prev,
        {
          file,
          preview: null,
          isImage: file.type.startsWith("image/"),
          isUploading: true,
          uploadProgress: 0,
        },
      ]);

      const sessionIdToUse = existingSessionId || currentSessionId;

      // Build custom file name: agent_id/session_id/uuid[:6]-file_name.ext
      const uuid = shortUUID();
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const customFileName = `${agentId}/${sessionIdToUse}/${uuid}-${safeFileName}`;

      const presignedUrlResponse = await getPresignedUrl({
        s3_folder_name: "session-attachments",
        files: [
          {
            content_type: file.type,
            file_name: customFileName,
          },
        ],
      });

      const presignedData = presignedUrlResponse.data?.[0];
      if (!presignedData) throw new Error("Failed to get presigned URL");

      setAttachmentPreviews((prev) =>
        prev.map((p) => (p.file === file ? { ...p, uploadProgress: 50 } : p))
      );

      await uploadToS3({
        presignedUrl: presignedData.presigned_url,
        file,
      });

      setAttachmentPreviews((prev) =>
        prev.map((p) => (p.file === file ? { ...p, uploadProgress: 75 } : p))
      );

      const key = presignedData.key;
      const url = `https://ideaboxai-test.s3.amazonaws.com/${key}`;
      const newAttachment = {
        name: file.name,
        type: file.type,
        s3Path: key,
        url,
      };

      setAttachments((prev) => {
        const updatedAttachments = [...prev, newAttachment];

        // Process only the new attachment with the actual API
        processSessionAttachment({
          attachment_details: [
            {
              s3_folder_path: newAttachment.s3Path,
              file_name: newAttachment.name,
              file_extension: `.${newAttachment.name.split(".").pop() || ""}`,
            },
          ],
        })
          .then((response) => {
            // Check if the response contains valid attachment IDs
            if (
              !response?.attachmentIds ||
              response.attachmentIds.length === 0
            ) {
              // Mark attachment as errored
              setAttachmentPreviews((prev) => {
                const updated = prev.map((p) =>
                  p.file === file
                    ? { ...p, isUploading: false, hasError: true }
                    : p
                );
                return updated;
              });
              toast({
                title: "Error processing attachment",
                description: "Failed to process the attachment",
                variant: "destructive",
              });
              return;
            }

            // Set attachment IDs and details from the response using latest ref values
            if (response?.attachmentIds) {
              setAttachmentIds([
                ...latestAttachmentIdsRef.current,
                ...response.attachmentIds,
              ]);
              setAttachmentDetails([
                ...latestAttachmentDetailsRef.current,
                newAttachment,
              ]);
            }

            setAttachmentPreviews((prev) =>
              prev.map((p) =>
                p.file === file
                  ? { ...p, isUploading: false, uploadProgress: 100 }
                  : p
              )
            );

            // Only update attachments flag if we already have a session and this isn't the first file
            if (sessionId && !existingSessionId) {
              router.replace(
                {
                  pathname: router.pathname,
                  query: {
                    ...router.query,
                    attachments: "true",
                  },
                },
                undefined,
                { shallow: true }
              );
            }
          })
          .catch((error) => {
            console.error("Error processing attachment:", error);
            // Update upload status to show error
            setAttachmentPreviews((prev) => {
              const updated = prev.map((p) =>
                p.file === file
                  ? { ...p, isUploading: false, hasError: true }
                  : p
              );
              return updated;
            });
            toast({
              title: "Error processing attachment",
              description: error?.message || "Failed to process the attachment",
              variant: "destructive",
            });
          });

        return updatedAttachments;
      });

      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachmentPreviews((prev) =>
            prev.map((p) =>
              p.file === file ? { ...p, preview: reader.result as string } : p
            )
          );
        };
        reader.readAsDataURL(file);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      toast({
        title: "Upload failed",
        description: "Failed to upload file",
        variant: "destructive",
      });
      setAttachmentPreviews((prev) => prev.filter((p) => p.file !== file));
    }
  };

  const handleSend = async () => {
    // Prevent sending if attachments are still uploading
    if (isAnyUploading) {
      return;
    }

    // Update URL with message if we have a session and attachments
    if (sessionId && validAttachments.length > 0) {
      router.replace(
        {
          pathname: router.pathname,
          query: {
            ...router.query,
            ...(inputText && { message: inputText }),
            attachments: "true",
          },
        },
        undefined,
        { shallow: true }
      );
    }

    // Call onSubmit with both the message and valid attachments only
    onSubmit(inputText, validAttachments);

    // Clear the input and attachments after sending
    setInputText("");
    setAttachments([]);
    setAttachmentPreviews([]);
  };

  return (
    <div className="rounded-xl border bg-gray-50 border-gray-300 p-3 space-y-4 w-full max-w-4xl mx-auto relative">
      {skills.length > 0 && (
        <SlashSkillsOverlay
          skills={skills}
          onSelect={handleSkillSelect}
          inputRef={textareaRef}
          inputValue={inputText}
        />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isSending || isDisabled || isAnyUploading) {
            return;
          }
          if (inputText.trim() || validAttachments.length > 0) {
            handleSend();
          }
        }}
        className="flex flex-col gap-2"
      >
        <div className="space-y-2">
          {attachmentPreviews.length > 0 && (
            <div className="flex flex-row gap-2">
              {attachmentPreviews.map(
                ({ file, preview, isImage, isUploading, hasError }) =>
                  hasError ? (
                    <Tooltip
                      key={file.name}
                      message={
                        <p className="text-white">
                          Failed to process attachment
                        </p>
                      }
                      className="bg-destructive border-destructive"
                      arrowClassName="fill-destructive"
                    >
                      <div className="relative flex items-center bg-background-first border rounded-lg h-12 w-28 px-2 py-1">
                        {isImage && preview ? (
                          <Image
                            src={preview}
                            alt={file.name}
                            className="h-8 w-8 object-cover rounded-md mr-2"
                            width={16}
                            height={16}
                          />
                        ) : (
                          <div className="flex items-center justify-center mr-2">
                            <AttachmentIcon file={file} />
                          </div>
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs text-gray-500 truncate max-w-[60px]">
                            {file.name}
                          </span>
                          <span className="text-[10px] text-text leading-tight">
                            {(file.name.split(".").pop() || "").toUpperCase()}
                          </span>
                        </div>
                        {isUploading && (
                          <div className="absolute inset-0 bg-black/10 rounded-lg flex items-center justify-center">
                            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}
                        {hasError && (
                          <div className="absolute inset-0 bg-destructive/20 border-2 border-destructive rounded-lg flex items-center justify-center"></div>
                        )}
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-white dark:bg-[#0d0d0d]"
                          disabled={isUploading}
                          onClick={() => {
                            // Remove from local state
                            const updatedAttachments = attachments.filter(
                              (f) => f.name !== file.name
                            );
                            setAttachments(updatedAttachments);
                            setAttachmentPreviews(
                              attachmentPreviews.filter((a) => a.file !== file)
                            );

                            // Remove from context
                            const attachmentIndex = attachments.findIndex(
                              (f) => f.name === file.name
                            );
                            if (attachmentIndex !== -1) {
                              const updatedAttachmentDetails =
                                attachmentDetails.filter(
                                  (f: AttachmentMeta) => f.name !== file.name
                                );
                              const updatedAttachmentIds = attachmentIds.filter(
                                (_: string, index: number) =>
                                  index !== attachmentIndex
                              );
                              setAttachmentDetails(updatedAttachmentDetails);
                              setAttachmentIds(updatedAttachmentIds);
                            }
                          }}
                        >
                          <X size={10} />
                        </Button>
                      </div>
                    </Tooltip>
                  ) : (
                    <div
                      key={file.name}
                      className="relative flex items-center bg-background-first border rounded-lg h-12 w-28 px-2 py-1"
                    >
                      {isImage && preview ? (
                        <Image
                          src={preview}
                          alt={file.name}
                          className="h-8 w-8 object-cover rounded-md mr-2"
                          width={16}
                          height={16}
                        />
                      ) : (
                        <div className="flex items-center justify-center mr-2">
                          <AttachmentIcon file={file} />
                        </div>
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs text-gray-500 truncate max-w-[60px]">
                          {file.name}
                        </span>
                        <span className="text-[10px] text-text leading-tight">
                          {(file.name.split(".").pop() || "").toUpperCase()}
                        </span>
                      </div>
                      {isUploading && (
                        <div className="absolute inset-0 bg-black/10 rounded-lg flex items-center justify-center">
                          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-white dark:bg-[#0d0d0d]"
                        disabled={isUploading}
                        onClick={() => {
                          // Remove from local state
                          const updatedAttachments = attachments.filter(
                            (f) => f.name !== file.name
                          );
                          setAttachments(updatedAttachments);
                          setAttachmentPreviews(
                            attachmentPreviews.filter((a) => a.file !== file)
                          );

                          // Remove from context
                          const attachmentIndex = attachments.findIndex(
                            (f) => f.name === file.name
                          );
                          if (attachmentIndex !== -1) {
                            const updatedAttachmentDetails =
                              attachmentDetails.filter(
                                (f: AttachmentMeta) => f.name !== file.name
                              );
                            const updatedAttachmentIds = attachmentIds.filter(
                              (_: string, index: number) =>
                                index !== attachmentIndex
                            );
                            setAttachmentDetails(updatedAttachmentDetails);
                            setAttachmentIds(updatedAttachmentIds);
                          }
                        }}
                      >
                        <X size={10} />
                      </Button>
                    </div>
                  )
              )}
            </div>
          )}
          <Textarea
            placeholder="Ask anything..."
            className="w-full bg-gray-50 sm:text-base resize-none min-h-[24px] max-h-[100px] border-none focus-visible:ring-0 focus-visible:ring-offset-0"
            value={inputText}
            disabled={inputDisabled}
            ref={textareaRef}
            onChange={(e) => {
              setInputText(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (
                  !isSending &&
                  !isDisabled &&
                  (inputText.trim() || validAttachments.length > 0)
                ) {
                  handleSend();
                }
              }
            }}
            rows={1}
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="file"
            accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.jpg,.jpeg,.png,.mp4"
            className="hidden"
            multiple
            ref={fileInputRef}
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) {
                // Check if adding these files would exceed the limit (excluding errored attachments)
                const validAttachmentCount = attachments.filter(
                  (attachment) => {
                    const preview = attachmentPreviews.find(
                      (p) => p.file.name === attachment.name
                    );
                    return preview && !preview.hasError;
                  }
                ).length;
                if (validAttachmentCount + files.length > 5) {
                  toast({
                    title: "Too many files",
                    description: `You can only attach up to 5 files.`,
                    variant: "destructive",
                  });
                  return;
                }

                const validFiles = files.filter((file) => {
                  const maxSize = 100 * 1024 * 1024; // 100MB
                  if (file.size > maxSize) {
                    toast({
                      title: "File too large",
                      description: "Maximum file size is 100MB",
                      variant: "destructive",
                    });
                    return false;
                  }
                  return true;
                });

                // Handle each file upload sequentially
                handleMultipleFileUpload(validFiles);
              }
            }}
          />
          <div className="flex items-center gap-3">
            <Tooltip
              message={
                <p>
                  Attach files (PDF, Word, Excel, Text, JPG, JPEG, PNG, MP4
                  files, Images, Videos, etc.) - Max 5 files
                </p>
              }
            >
              <Button
                type="button"
                size="icon"
                variant="icon_rounded"
                onClick={() => fileInputRef.current?.click()}
                disabled={inputDisabled || isAnyUploading}
              >
                <Paperclip />
              </Button>
            </Tooltip>

            {sessionId && (
              <Tooltip message={<p>Sample questions for Agent</p>}>
                <Button
                  type="button"
                  size="icon"
                  variant="icon_rounded"
                  onClick={() => setQuestionOpen?.((prev) => !prev)}
                  disabled={inputDisabled}
                >
                  <MessageCircleQuestionIcon
                    className={questionOpen ? "text-primary" : ""}
                  />
                </Button>
              </Tooltip>
            )}
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <Tooltip
              message={
                recognitionError ? (
                  <p className="text-error">{recognitionError}</p>
                ) : !isSpeechSupported ? (
                  <p>Speech recognition not supported</p>
                ) : (
                  <p>Audio</p>
                )
              }
            >
              <Button
                type="button"
                size="icon"
                variant="icon_rounded"
                className={cn(
                  isListening && "border-error text-error",
                  !isSpeechSupported && "opacity-50 cursor-not-allowed"
                )}
                onClick={toggleListening}
                disabled={!isSpeechSupported || inputDisabled || isAnyUploading}
              >
                <Mic />
              </Button>
            </Tooltip>
            {isSending ? (
              <Tooltip message={<p>Stop</p>}>
                <Button
                  type="button"
                  size="icon"
                  variant="icon_rounded"
                  className="hover:text-error"
                  onClick={cancelRequest}
                  isLoading={status?.status === "pending"}
                  disabled={isInitiateLoading}
                >
                  {status?.status !== "pending" && <Square />}
                </Button>
              </Tooltip>
            ) : (
              <Tooltip message={<p>Send</p>}>
                <Button
                  size="icon"
                  type="submit"
                  disabled={
                    (!inputText.trim() && validAttachments.length === 0) ||
                    isSending ||
                    isDisabled ||
                    isAnyUploading
                  }
                  variant="icon_rounded"
                  className="bg-primary text-background-second hover:text-background-second hover:bg-primary hover:opacity-90
                  disabled:bg-gray-300 disabled:text-background-second"
                >
                  <ArrowUp />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
