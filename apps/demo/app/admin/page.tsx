import { Button } from "@workspace/ui/components/button"

export default function AdminPage() {
  return (
    <div className="flex items-center justify-center min-h-svh">
      <div className="flex flex-col items-center justify-center gap-4 p-8 bg-card rounded-lg border">
        <h1 className="text-2xl font-bold">Admin Section</h1>
        <p className="text-muted-foreground">This section uses the default shared theme</p>
        <div className="flex gap-2">
          <Button size="sm">Admin Action</Button>
          <Button size="sm" variant="secondary">Settings</Button>
          <Button size="sm" variant="outline">Reports</Button>
        </div>
      </div>
    </div>
  )
} 