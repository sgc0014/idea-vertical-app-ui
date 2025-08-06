import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export function StepsCollapsible() {
  const [isOpen, setIsOpen] = useState(false);
  const completedSteps = 2;
  const totalSteps = 4;

  const steps = [
    { id: 1, label: "Retrieve Overdue Invoices", completed: true },
    { id: 2, label: "Prepare Reminders", completed: true },
    { id: 3, label: "Send Reminders", completed: false },
    { id: 4, label: "Log Actions", completed: false }
  ];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-[350px] space-y-2 border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold">
          Steps ({completedSteps}/{totalSteps})
        </h4>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="w-9 p-0">
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            <span className="sr-only">Toggle</span>
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="space-y-2">
        <div className="space-y-2 pt-2">
          {steps.map((step) => (
            <div key={step.id} className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span>{step.completed ? "☑" : "☐"}</span>
              <span>{step.label}</span>
            </div>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
