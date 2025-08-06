import { Button } from "@workspace/ui/components/button"

export default function Page() {
  return (
    <div className="flex items-center justify-center min-h-svh">
      <div className="flex flex-col items-center justify-center gap-4 p-8 bg-card rounded-lg border">
        <h1 className="text-2xl font-bold">Web App - Custom Green Theme</h1>
        <p className="text-muted-foreground">This app overrides the shared theme with blue colors</p>
        <div className="flex gap-2">
          <Button size="sm">Primary Button</Button>
          <Button size="sm" variant="secondary">Secondary Button</Button>
          <Button size="sm" variant="outline">Outline Button</Button>
        </div>
      </div>
    </div>
  )
}
