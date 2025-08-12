import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { ExtraSmall, Small } from "@/components/ui/typography";
import { useGetAgent } from "@/hooks/data-fetching/useAgent";
import {
  useCreateSession,
  useDeleteSession,
  useUpdateSession,
  useInfiniteSessions,
} from "@/hooks/data-fetching/useSession";
import { cn } from "@/lib/utils";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  MessageCirclePlus,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { Inter } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import ChatSvg from "../public/images/chatSvg";
import scrollStyles from "../styles/components/ui/scrollbar.module.css";
import { Skeleton } from "./ui/skeleton";
import { Tooltip } from "./ui/tooltip";
import DeleteDialog from "./ui/deleteDialog";
import {
  groupSessionsByDate,
  Chat as ChatType,
} from "@/utilities/date_grouping";

const inter = Inter({ subsets: ["latin"] });

export type Chat = ChatType;

export function ChatSidebar() {
  return (
    <SidebarProvider className="w-fit" defaultOpen={false}>
      <SidebarComponent />
    </SidebarProvider>
  );
}

function SidebarComponent({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { state, isMobile } = useSidebar();
  const [renameDialogOpen, setRenameDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [selectedChat, setSelectedChat] = React.useState<Chat | null>(null);
  const [newTitle, setNewTitle] = React.useState("");
  const [tempChat, setTempChat] = React.useState<Chat | null>(null);
  const [searchDialogOpen, setSearchDialogOpen] = React.useState(false);

  const router = useRouter();

  const { agent: agentId } = router.query;

  // Fetch agent details
  const { data: agentResponse } = useGetAgent(agentId as string);
  const agent = agentResponse?.data;

  // Use single hook for both main list and search
  const {
    options: sessionsOptions,
    hasMore,
    isLoading: chatsLoading,
    isLoadingMore,
    loadMore,
    refresh: refreshMainList,
  } = useInfiniteSessions((agentId as string) || "");

  // Create a separate search hook instance for search dialog
  const {
    options: searchOptions,
    hasMore: searchHasMore,
    isLoading: searchLoading,
    isLoadingMore: searchIsLoadingMore,
    loadMore: searchLoadMore,
    searchTerm,
    setSearchTerm,
    refresh: refreshSearch,
  } = useInfiniteSessions((agentId as string) || "");

  const handleRename = (chat: Chat) => {
    setSelectedChat(chat);
    setNewTitle(chat.title);
    setRenameDialogOpen(true);
  };

  const handleDelete = (chat: Chat) => {
    setSelectedChat(chat);
    setDeleteDialogOpen(true);
  };

  const addNewChat = (e: any) => {
    e.preventDefault();
    if (agent?.id) {
      const tempChatSession = {
        id: "temp-" + Date.now().toString(),
        title: "New Chat",
        group: "Today",
      };
      setTempChat(tempChatSession);
      router.push(`/dashboard/agents/${agent.id}/chat`);
    }
  };

  const { isPending: isCreatingSession } = useCreateSession(agent?.id || "");
  const { mutate: updateSession, isPending: isRenamingSession } =
    useUpdateSession(agent?.id || "");
  const { mutate: deleteSession, isPending: isDeletingSession } =
    useDeleteSession(agent?.id || "");

  const confirmRename = () => {
    if (selectedChat && newTitle.trim()) {
      updateSession(
        { id: selectedChat.id, data: { new_session_name: newTitle.trim() } },
        {
          onSuccess: () => {
            setRenameDialogOpen(false);
            // Refresh both main list and search results
            refreshMainList();
            if (searchTerm) {
              refreshSearch();
            }
          },
        }
      );
    }
  };

  const confirmDelete = () => {
    if (selectedChat) {
      deleteSession(selectedChat.id, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          // Refresh both main list and search results
          refreshMainList();
          if (searchTerm) {
            refreshSearch();
          }
        },
      });
    }
  };

  //   Example of how dates are categorized:

  // Today: Any time from midnight today until now

  // Yesterday: Full previous day (midnight to midnight)

  // This week: Monday to Sunday of current week (excluding today/yesterday)

  // Last week: Previous full week (Monday to Sunday)

  // Older: Anything older than last week

  const groupedChats = React.useMemo(() => {
    if (!sessionsOptions || sessionsOptions.length === 0) return {};

    return groupSessionsByDate(sessionsOptions as any[], tempChat);
  }, [sessionsOptions, tempChat]);

  // Create grouped chats for search results - using separate search hook data
  const searchGroupedChats = React.useMemo(() => {
    if (!searchOptions || searchOptions.length === 0) return {};

    return groupSessionsByDate(searchOptions as any[]);
  }, [searchOptions]);

  React.useEffect(() => {
    // Only clear tempChat when navigating to a specific chat, not when creating a new one
    if (
      router.query.chat_id &&
      !router.query.chat_id.toString().startsWith("temp-")
    ) {
      setTempChat(null);
    }
  }, [router.query.chat_id]);

  const isCollapsed = !isMobile && state === "collapsed";

  return (
    <>
      <Sidebar collapsible="icon" {...props} className="left-auto z-0">
        <SidebarHeader className={cn("mt-12", isCollapsed && "pt-4")}>
          <SidebarMenu>
            <SidebarMenuItem
              className={cn(isCollapsed && "flex items-center justify-center")}
            >
              {isCollapsed && (
                <Tooltip side="right" message={<p>Expand</p>}>
                  <SidebarTrigger className="mt-0.5" />
                </Tooltip>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarMenu>
            <SidebarMenuItem
              className={cn(isCollapsed && "flex items-center justify-center")}
            >
              <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:hidden group-data-[state=collapsed]:px-5">
                <ExtraSmall>Chats</ExtraSmall>
                <div className="flex items-center gap-6">
                  <Dialog
                    open={searchDialogOpen}
                    onOpenChange={setSearchDialogOpen}
                  >
                    <Tooltip message={<p>Search</p>}>
                      <DialogTrigger asChild>
                        <Button size="icon_small" variant="icon_ghost">
                          <Search />
                        </Button>
                      </DialogTrigger>
                    </Tooltip>

                    <DialogContent
                      className={`${inter.className} max-w-full p-0 h-96 overflow-hidden`}
                      style={{ width: "715px" }}
                    >
                      <VisuallyHidden>
                        <DialogTitle />
                      </VisuallyHidden>
                      <Input
                        placeholder="Search history..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="max-w-full min-h-14 p-2 px-4 border-0 border-b border-b-input rounded-none bg-transparent
                         focus-visible:border-0 focus-visible:border-b focus-visible:border-b-input"
                      />
                      <div
                        className={cn(
                          "px-2 overflow-y-auto",
                          scrollStyles.scrollbarStyle
                        )}
                      >
                        <SearchList
                          searchQuery={searchTerm}
                          groupedChats={searchGroupedChats}
                          agent={agent}
                          hasMore={searchHasMore}
                          isLoadingMore={searchIsLoadingMore}
                          onLoadMore={searchLoadMore}
                          isLoading={searchLoading}
                        />
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Link href={`/dashboard/agents/${agent?.id}/chat`}>
                    <Tooltip side="bottom" message={<p>New Chat</p>}>
                      <Button
                        size="icon_small"
                        variant="icon_ghost"
                        disabled={isCreatingSession}
                        onClick={addNewChat}
                      >
                        {isCreatingSession ? (
                          <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                        ) : (
                          <MessageCirclePlus className="h-4 w-4" />
                        )}
                      </Button>
                    </Tooltip>
                  </Link>
                  <Tooltip side="bottom" message={<p>Minimize</p>}>
                    <SidebarTrigger />
                  </Tooltip>
                </div>
              </div>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="p-2">
          <SidebarMenu>
            <SidebarMenuItem
              className={cn(isCollapsed && "flex items-center justify-center ")}
            >
              {isCollapsed && (
                <Link href={`/dashboard/agents/${agent?.id}/chat`}>
                  <Tooltip message="New Chat" side="right">
                    <Button
                      variant="icon_ghost"
                      size="icon_small"
                      onClick={addNewChat}
                      disabled={isCreatingSession}
                    >
                      <MessageCirclePlus />
                    </Button>
                  </Tooltip>
                </Link>
              )}
            </SidebarMenuItem>
          </SidebarMenu>

          <ChatList
            groupedChats={groupedChats}
            agent={agent}
            onRename={handleRename}
            onDelete={handleDelete}
            chatsLoading={chatsLoading}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            onLoadMore={loadMore}
          />
        </SidebarContent>
      </Sidebar>
      {isMobile && <SidebarTrigger className="mt-5 ml-3" />}

      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Chat</DialogTitle>
          </DialogHeader>
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Enter new title"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRenameDialogOpen(false)}
              disabled={isRenamingSession}
            >
              Cancel
            </Button>
            <Button onClick={confirmRename} disabled={isRenamingSession}>
              {isRenamingSession ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin h-4 w-4 border-2 border-background border-t-transparent rounded-full" />
                  Saving...
                </div>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DeleteDialog
        tableContentName="Chat"
        customMessage=" This will permanently delete the chat and cannot be recovered."
        isDeleteDialogOpen={deleteDialogOpen}
        setIsDeleteDialogOpen={setDeleteDialogOpen}
        isDeleting={isDeletingSession}
        handleDelete={confirmDelete}
      />
    </>
  );
}

function ChatList({
  groupedChats,
  agent,
  onRename,
  onDelete,
  chatsLoading,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: {
  groupedChats: Record<string, Array<Chat>>;
  agent: any;
  onRename: (chat: Chat) => void;
  onDelete: (chat: Chat) => void;
  chatsLoading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => Promise<void>;
}) {
  const [hoveredChatId, setHoveredChatId] = React.useState<string | null>(null);
  const { state } = useSidebar();

  const router = useRouter();

  const { chat_id: sessionId } = router.query;

  if (chatsLoading && state === "expanded") {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full bg-gray-300" />
        <Skeleton className="h-8 w-full bg-gray-300" />
      </div>
    );
  }

  if (!Object.keys(groupedChats).length && state === "expanded") {
    return (
      <ExtraSmall className="text-center">
        Let&apos;s start a new chat!
      </ExtraSmall>
    );
  }

  return (
    <div className="space-y-6 group-data-[collapsible=icon]:hidden">
      {Object.entries(groupedChats).map(([group, groupChats]) => (
        <div key={group} className="px-3">
          <div className="mb-2">
            <ExtraSmall>{group}</ExtraSmall>
          </div>
          <div className="relative pl-2">
            <div className="absolute left-1 top-0 bottom-0 w-[1px] bg-border" />
            <div className="space-y-1 ml-1">
              {groupChats.map((chat) => (
                <Link
                  href={`/dashboard/agents/${agent?.id}/chat/${chat.id}`}
                  key={chat.id}
                >
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className={cn(
                      "w-full justify-between rounded-lg py-1 mb-1 gap-0",
                      (sessionId === chat.id || chat.id.startsWith("temp-")) &&
                        "bg-background-active"
                    )}
                    onMouseEnter={() => setHoveredChatId(chat.id)}
                    onMouseLeave={() => setHoveredChatId(null)}
                  >
                    <Box className="w-full justify-between flex items-center">
                      <Small className="truncate">{chat.title}</Small>

                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 rounded-full flex-shrink-0 hover:text-primary"
                            style={{
                              visibility:
                                hoveredChatId === chat.id
                                  ? "visible"
                                  : "hidden",
                            }}
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => onRename(chat)}>
                            <Pencil />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDelete(chat)}
                            className="text-error"
                          >
                            <Trash2 />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </Box>
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </div>
      ))}

      {hasMore && (
        <div className="px-3 pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                Loading...
              </div>
            ) : (
              "Load More"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function SearchList({
  groupedChats,
  agent,
  searchQuery,
  hasMore,
  isLoadingMore,
  onLoadMore,
  isLoading,
}: {
  groupedChats: Record<string, Array<Chat>>;
  agent: any;
  searchQuery: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => Promise<void>;
  isLoading: boolean;
}) {
  const [hoveredChatId, setHoveredChatId] = React.useState<string | null>(null);

  // Show loading state when initially loading or when searching
  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full bg-gray-300" />
        <Skeleton className="h-8 w-full bg-gray-300" />
        <Skeleton className="h-8 w-full bg-gray-300" />
      </div>
    );
  }

  const hasResults = Object.keys(groupedChats).length > 0;

  return (
    <div className="group-data-[collapsible=icon]:hidden">
      {!hasResults && searchQuery && !isLoading && (
        <div className="text-center py-4 text-gray-500">
          <Small>{`No chats found matching ${searchQuery}`}</Small>
        </div>
      )}

      {!hasResults && !searchQuery && !isLoading && (
        <div className="text-center py-4 text-gray-500">
          <Small>No chats available</Small>
        </div>
      )}

      {Object.entries(groupedChats).map(([group, groupChats]) => (
        <div key={group} className="mb-2">
          <div className="">
            <ExtraSmall className="pl-3">{group}</ExtraSmall>
          </div>
          <div className="relative">
            <div className="space-y-1">
              {(groupChats as Chat[]).map((chat) => (
                <DialogClose asChild key={chat.id}>
                  <Link href={`/dashboard/agents/${agent?.id}/chat/${chat.id}`}>
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="w-full justify-between rounded-lg py-1"
                      onMouseEnter={() => setHoveredChatId(chat.id)}
                      onMouseLeave={() => setHoveredChatId(null)}
                    >
                      <Box>
                        <div className="flex gap-2">
                          <ChatSvg hover={hoveredChatId === chat.id} />
                          <Small>{chat.title}</Small>
                        </div>
                      </Box>
                    </Button>
                  </Link>
                </DialogClose>
              ))}
            </div>
          </div>
        </div>
      ))}

      {hasMore && hasResults && (
        <div className="pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={onLoadMore}
            disabled={isLoadingMore || isLoading}
          >
            {isLoadingMore ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                Loading...
              </div>
            ) : (
              "Load More"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
