import { cn } from "@/lib/utils";
import { useObservability } from "@/contexts/observability-context";
import Agents from "./agents-observability/agents-observability";
import Models from "./models-observability/models-observability";
import { APIKeySetup, APIKeySetupHandle } from "./apikeys-setup/apikeys-setup";

const tabs = [
  { name: "Agents", value: "agents" },
  { name: "Models", value: "models" },
  { name: "API Keys", value: "api_keys" },
] as const;

export default function ObservabilityContainer({
  cRef,
}: {
  cRef: React.RefObject<APIKeySetupHandle | null>;
}) {
  const { currentTab, setCurrentTab } = useObservability();

  return (
    <div className="flex-1 w-full">
      <div className="border-b">
        <nav className="flex gap-8" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setCurrentTab(tab.value)}
              className={cn(
                "py-2 text-sm font-medium border-b-2 -mb-px",
                currentTab === tab.value
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-muted-foreground/30"
              )}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>
      <div className="w-full">
        {currentTab === "agents" && <Agents />}
        {currentTab === "models" && <Models />}
        {currentTab === "api_keys" && <APIKeySetup ref={cRef} />}
      </div>
    </div>
  );
}
