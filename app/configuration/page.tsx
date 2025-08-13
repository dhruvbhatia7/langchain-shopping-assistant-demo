import { Button } from "@/components/ui/button";

export default function ConfigurationPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Configuration</h1>
      <div className="space-y-3">
        <h2 className="text-lg font-medium">Bot basics</h2>
        <div className="rounded-md border p-4 text-sm text-muted-foreground">
          Fields for bot name, description, model, etc. to be added here.
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Docs upload</h2>
        <div className="rounded-md border p-4">
          <div className="flex items-center gap-2">
            <Button variant="outline">Choose files</Button>
            <Button>Upload</Button>
          </div>
        </div>
      </div>
    </div>
  );
}


