import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { AgentConfig, useGetAgentConfig, useUpdateAgentConfig } from "@/hooks/data-fetching/useAgent";
import { ChevronRight, Settings2 } from "lucide-react";
import { Inter } from "next/font/google";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AgentSvg from "../../../public/images/agentSvg";
import { Small } from "../ui/typography";
import AgentProfile from "./agent-profile";
import KnowledgeBase from "./knowledge-base";

const inter = Inter({ subsets: ["latin"] });

export function EditAgentDialog() {
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<"profile" | "knowledge">("profile");
  const [editedAgentConfig, setEditedAgentConfig] = useState<Partial<AgentConfig> | undefined>();

  const router = useRouter();

  const { data: agentConfigResponse, isLoading: configLoading } = useGetAgentConfig(router.query.agent as string);

  const agentConfig = agentConfigResponse?.data;

  const { mutateAsync: updateAgentConfig, isPending: isUpdating } = useUpdateAgentConfig();

  useEffect(() => {
    if (agentConfig) {
      setEditedAgentConfig(agentConfig);
    }
  }, [agentConfig]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-background-first">
          <Settings2 size={20} />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className={`${inter.className} max-w-4xl p-0 gap-0 overflow-hidden`}>
        <div className="grid grid-cols-[170px,1fr]">
          {/* Sidebar */}
          <div className="p-3 pt-6 space-y-1 h-[586px] flex flex-col gap-12 bg-background-first">
            <div className="flex items-center gap-2 mb-8">
              <AgentSvg />
              <span className="font-semibold text-text">Agent</span>
            </div>
            <div>
              <button
                onClick={() => setActiveSection("profile")}
                className={`w-full text-gray-500 text-left py-2 rounded-md flex items-center gap-1 ${activeSection === "profile" && "text-text"}`}
              >
                <ChevronRight className={`h-4 w-4 ${activeSection !== "profile" && "opacity-0"}`} />
                <Small>Agent Profile</Small>
              </button>
              <button
                disabled={!editedAgentConfig?.config?.is_knowledge_base_enabled}
                onClick={() => setActiveSection("knowledge")}
                className={`w-full text-gray-500 text-left py-2 rounded-md flex items-center gap-1 ${
                  !editedAgentConfig?.config?.is_knowledge_base_enabled && "cursor-not-allowed"
                } ${activeSection === "knowledge" && "text-text"}`}
              >
                <ChevronRight className={`h-4 w-4 ${activeSection !== "knowledge" && "opacity-0"}`} />
                {/* {activeSection === "knowledge" && <ChevronRight className="h-4 w-4" />} */}
                <Small className="text-gray-500">Knowledge Base</Small>
              </button>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex flex-col h-[586px] bg-background-second">
            <div className="flex items-center justify-between p-4 shrink-0">
              <h2 className="text-xl font-semibold">Edit Agent</h2>
              {/* <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </Button> */}
            </div>

            <div className="flex-1 overflow-auto min-h-0">
              {activeSection === "profile" ? (
                <AgentProfile agentConfig={editedAgentConfig} onConfigChange={setEditedAgentConfig} isLoading={configLoading} />
              ) : (
                <KnowledgeBase />
              )}
            </div>

            <div className="p-4 flex justify-end gap-2 mt-auto shrink-0">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                isLoading={isUpdating}
                onClick={async () => {
                  if (editedAgentConfig?.id) {
                    await updateAgentConfig({
                      description: editedAgentConfig.description,
                      agent_instruction: editedAgentConfig.config?.agent_instruction,
                      id: editedAgentConfig.id
                    });
                    setOpen(false);
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
