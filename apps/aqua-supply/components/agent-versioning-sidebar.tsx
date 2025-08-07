import React, { Dispatch, SetStateAction, useState } from "react";
import CustomDrawer from "./ui/custom-drawer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "./ui/button";
import { X, History, Check } from "lucide-react";
import { Separator } from "./ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import PencilSvg from "../public/images/pencilSvg";
import {
  AgentVersion,
  useGetAgentVersion,
  useRenameAgentVersion,
} from "@/hooks/data-fetching/useAgent";
import { useRouter } from "next/router";
import { cn } from "@/lib/utils";
import Loader from "./ui/loader";

const LATEST_ITEM_COUNT = 5;

interface AgentVersionInterface {
  isOpen: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  setVersionId: Dispatch<SetStateAction<string>>;
  versionId: string;
}

interface AgentVersionListProps {
  item: AgentVersion;
  editId: string;

  setEditId: (value: React.SetStateAction<string>) => void;
  openItems: string[];
}

const AgentVersionUser = ({
  date,
  user,
}: {
  date: string;
  user: { name: string; profile: string };
}) => {
  const dateString = new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return (
    <div className="text-xs text-black flex justify-end gap-4 items-center pt-1 dark:text-white">
      <span>{dateString}</span>
      <div className="flex items-center gap-2 dark:text-white">
        <Avatar className="w-5 h-5">
          <AvatarImage
            src={user.profile}
            alt={user.name}
            className="object-cover"
          />
          <AvatarFallback>{user.name}</AvatarFallback>
        </Avatar>
        <span>{user.name}</span>
      </div>
    </div>
  );
};

const AgentVersionList = ({
  item,
  editId,

  setEditId,
  openItems,
}: AgentVersionListProps) => {
  const router = useRouter();
  const { mutate, isPending } = useRenameAgentVersion();

  const [editState, setEditState] = useState("");

  const handleChangeVersionNumber = () => {
    mutate(
      {
        agentId: router.query.agent as string,
        version_number: editState,
        versionId: editId,
      },
      {
        onSuccess: () => {
          setEditId("");
        },
      }
    );
  };

  return (
    <div className="flex items-start" key={item?.id}>
      <RadioGroupItem
        value={item?.id}
        id="r2"
        className="mt-2 mr-2 bg-white dark:bg-gray-800"
      />
      <AccordionItem
        value={item?.id}
        className="border-none bg-[#F9FAFB] dark:bg-gray-800 rounded-md w-full"
      >
        <div className="flex items-center justify-between px-4 pt-2">
          <div className="text-sm font-medium flex items-center gap-2 text-text">
            {editId === item.id ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  className="text-sm text-text font-semibold px-2 py-1 bg-transparent rounded-md border border-border focus:outline-none focus:ring-1 focus:ring-primary"
                  onChange={(e) => setEditState(e.target.value)}
                  value={editState}
                />
                {isPending ? (
                  <div className="ml-2">
                    <Loader size={12} />
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      className="hover:bg-background-hover p-1.5 rounded-md"
                      onClick={handleChangeVersionNumber}
                    >
                      <Check className="w-4 h-4 text-primary" />
                    </button>

                    <button
                      className="hover:bg-background-hover p-1.5 rounded-md"
                      onClick={() => setEditId("")}
                    >
                      <X className="w-4 h-4 text-primary" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span>v{item?.version_number}</span>

                <button
                  className="hover:bg-background-hover rounded-md p-1"
                  onClick={() => {
                    setEditId(item.id);
                    setEditState(item.version_number);
                  }}
                >
                  <PencilSvg className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <AccordionTrigger className="p-0 hover:no-underline" />
        </div>
        <Separator orientation="horizontal" className="my-2" />

        <div
          className={cn(
            `px-4 pb-2 text-sm space-y-1 text-muted-foreground ${
              openItems.includes(item.id) && "hidden"
            }`
          )}
        >
          <ul className="list-disc pl-5 space-y-1">
            {item.changes.fields_changed
              .slice(0, 2)
              .map((field, index, arr) => {
                const isLast = index === arr.length - 1;

                return (
                  <li key={field} className="">
                    <span
                      className={`block ${isLast ? "truncate max-w-96" : ""}`}
                    >
                      {field}
                    </span>
                  </li>
                );
              })}
          </ul>
          <AgentVersionUser
            date={item.updated_on}
            user={{
              name: item.user_display_name,
              profile: "https://github.com/shadcn.png",
            }}
          />
        </div>

        <AccordionContent
          className={cn(
            `px-4 pb-4 pt-2 text-sm space-y-2 ${!openItems.includes(item.id) && "hidden"}`
          )}
        >
          <ul className="list-disc pl-5 space-y-1 ">
            {item.changes.fields_changed.map((field) => (
              <li key={field}>{field}</li>
            ))}
          </ul>
          <AgentVersionUser
            date={item.updated_on}
            user={{
              name: item.user_display_name,
              profile: "https://github.com/shadcn.png",
            }}
          />
        </AccordionContent>
      </AccordionItem>
    </div>
  );
};

export const AgentVersioningSidebar = ({
  isOpen,
  setOpen,
  setVersionId,
}: // versionId,
AgentVersionInterface) => {
  const router = useRouter();
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [editId, setEditId] = useState("");

  const { data: agentVersion } = useGetAgentVersion(
    router.query.agent as string
  );
  const latest = agentVersion
    ? agentVersion?.data?.versions?.slice(0, LATEST_ITEM_COUNT)
    : [];
  const older = agentVersion
    ? agentVersion?.data?.versions?.slice(LATEST_ITEM_COUNT - 1)
    : [];
  const currentVersion = agentVersion?.data.versions?.find(
    (item) => item?.is_active
  );

  return (
    <CustomDrawer
      className="[top:3.5rem] [height:calc(100%-3.5rem)]"
      isOpen={isOpen}
      onClose={() => setOpen(!isOpen)}
      width="540px"
    >
      <div className="flex flex-col h-full p-4 gap-4 text-text">
        <div className="flex justify-between">
          <div className="flex gap-3">
            <History />
            <strong className="break-words overflow-hidden">
              Version History
            </strong>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setOpen(false)}
            className="h-2 w-2 p-2 opacity-70 hover:opacity-100 rounded-sm hover:bg-transparent mt-1 focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            <X />
          </Button>
        </div>

        <div className="h-screen overflow-y-auto">
          <div className="relative">
            <div
              className="absolute left-[7px] top-5 bottom-[21px] w-[2px] bg-gray-200 -z-10"
              aria-hidden="true"
            />

            <RadioGroup
              defaultValue={currentVersion?.id}
              onValueChange={setVersionId}
            >
              <Accordion type="single" collapsible={true} defaultValue="Latest">
                <AccordionItem value={"Latest"} className="border-b-0 mb-4">
                  <div className="flex gap-3 items-center">
                    <AccordionTrigger className="border p-0 rounded-full mr-1" />
                    Latest versions
                  </div>
                  <AccordionContent className="mt-3">
                    <Accordion
                      type="multiple"
                      className="w-full flex flex-col gap-4"
                      onValueChange={setOpenItems}
                    >
                      {latest?.map((item) => (
                        <AgentVersionList
                          key={item?.id}
                          editId={editId}
                          item={item}
                          openItems={openItems}
                          setEditId={setEditId}
                        />
                      ))}
                    </Accordion>
                  </AccordionContent>
                </AccordionItem>

                {agentVersion &&
                  agentVersion?.data?.versions?.length > LATEST_ITEM_COUNT && (
                    <AccordionItem value={"Older"} className="border-b-0">
                      <div className="flex gap-3 items-center">
                        <AccordionTrigger className="border p-0 rounded-full bg-white dark:bg-background-first mr-1" />
                        Show older versions
                      </div>
                      <AccordionContent className="mt-3">
                        <Accordion
                          type="multiple"
                          className="w-full flex flex-col gap-4"
                          onValueChange={setOpenItems}
                        >
                          {older?.map((item) => (
                            <AgentVersionList
                              key={item?.id}
                              editId={editId}
                              item={item}
                              openItems={openItems}
                              setEditId={setEditId}
                            />
                          ))}
                        </Accordion>
                      </AccordionContent>
                    </AccordionItem>
                  )}
              </Accordion>
            </RadioGroup>
          </div>
        </div>
      </div>
    </CustomDrawer>
  );
};
