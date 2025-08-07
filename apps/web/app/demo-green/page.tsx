import { Button } from "@workspace/ui/components/button";

export default function GreenThemePage() {
  return (
    <div className="flex items-center justify-center min-h-svh">
      <div className="flex flex-col items-center justify-center gap-4 p-8 bg-card rounded-lg border">
        <h1 className="text-2xl font-bold">Green Theme App</h1>
        <p className="text-muted-foreground">
          This would be a separate app with green theme overrides
        </p>
        <div className="flex gap-2">
          <Button size="sm">Green Primary</Button>
          <Button size="sm" variant="secondary">
            Green Secondary
          </Button>
          <Button size="sm" variant="outline">
            Green Outline
          </Button>
        </div>
      </div>
    </div>
  );
}
