import { useEffect, useId, useState } from "react";
import { useSdk } from "@get-bb/plugin-sdk/app";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ProjectConfig, ResolvedConfig } from "../contract";
import { Mono, Spinner } from "../kit";
import { errorMessage, useWorktreesRpc } from "./data";
import { useProjectConfig } from "./fields";

type Draft = { baseRef: string; overlayDir: string; setupCommand: string; teardownCommand: string; tool: ProjectConfig["tool"] };

function toDraft(config: ResolvedConfig): Draft {
  return {
    baseRef: config.baseRef ?? "",
    overlayDir: config.overlayDir ?? "",
    setupCommand: config.setupCommand ?? "",
    teardownCommand: config.teardownCommand ?? "",
    tool: config.tool,
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

function fromDraft(draft: Draft): ProjectConfig {
  return {
    baseRef: orNull(draft.baseRef),
    overlayDir: orNull(draft.overlayDir),
    setupCommand: orNull(draft.setupCommand),
    teardownCommand: orNull(draft.teardownCommand),
    tool: draft.tool,
  };
}

function Field({
  label,
  hint,
  value,
  placeholder,
  onChange,
  mono = true,
  autoFocus = false,
}: {
  label: string;
  hint?: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  mono?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input
        id={id}
        value={value}
        autoFocus={autoFocus}
        spellCheck={false}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={cn("h-8 text-sm placeholder:text-subtle-foreground", mono && "font-mono")}
      />
      {hint ? <p className="text-xs text-subtle-foreground">{hint}</p> : null}
    </div>
  );
}

export function ProjectSettingsForm({ projectId, onSaved, autoFocus = false }: { projectId: string; onSaved?: () => void; autoFocus?: boolean }) {
  const rpc = useWorktreesRpc();
  const { config, error, setConfig } = useProjectConfig(projectId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const toolId = useId();

  useEffect(() => {
    if (config !== null) setDraft(toDraft(config));
  }, [config]);

  if (error !== null) return <p className="text-sm text-destructive-text">{error}</p>;
  if (config === null || draft === null) return <LoadingLine>Loading…</LoadingLine>;

  const update = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const dirty = JSON.stringify(fromDraft(draft)) !== JSON.stringify(fromDraft(toDraft(config)));

  const save = async () => {
    setSaving(true);
    try {
      const saved = await rpc.call("setConfig", { projectId, config: fromDraft(draft) });
      setConfig(saved);
      toast.success("Saved worktree settings");
      onSaved?.();
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Base ref"
          hint="New tasks branch from here."
          autoFocus={autoFocus}
          value={draft.baseRef}
          placeholder={config.effectiveBaseRef}
          onChange={(baseRef) => update({ baseRef })}
        />
        <Field
          label="Overlay directory"
          hint="AGENTS.md files and top-level files linked into each new worktree."
          value={draft.overlayDir}
          placeholder={config.effectiveOverlayDir ?? "none"}
          onChange={(overlayDir) => update({ overlayDir })}
        />
        <Field
          label="Setup command"
          hint="Runs in the new worktree."
          value={draft.setupCommand}
          placeholder="none"
          onChange={(setupCommand) => update({ setupCommand })}
        />
        <Field
          label="Teardown command"
          hint="Runs in the source checkout before removal."
          value={draft.teardownCommand}
          placeholder="none"
          onChange={(teardownCommand) => update({ teardownCommand })}
        />
        <div className="grid content-start gap-1.5">
          <Label htmlFor={toolId} className="text-xs">
            Worktree tool
          </Label>
          <div className="relative">
            <select
              id={toolId}
              value={draft.tool}
              onChange={(event) => update({ tool: event.target.value as ProjectConfig["tool"] })}
              className="h-8 w-full appearance-none rounded-md border border-input bg-transparent pl-3 pr-8 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="auto">Automatic (uses {config.effectiveTool === "gtr" ? "git gtr" : "git worktree"})</option>
              <option value="gtr">git gtr</option>
              <option value="git">git worktree</option>
            </select>
            <Icon
              name="ChevronDown"
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle-foreground"
            />
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setDraft(toDraft(config))}>
          Reset
        </Button>
        <Button type="submit" size="sm" disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}

export function ProjectSettingsDialog({
  projectId,
  projectName,
  onClose,
}: {
  projectId: string;
  projectName: string;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Worktree settings — {projectName}</DialogTitle>
          <DialogDescription>
            Used by New task, Remove worktree, and <Mono>bb task</Mono>.
          </DialogDescription>
        </DialogHeader>
        <ProjectSettingsForm projectId={projectId} onSaved={onClose} autoFocus />
      </DialogContent>
    </Dialog>
  );
}

export function SettingsSection() {
  const sdk = useSdk();
  const [projects, setProjects] = useState<{ id: string; name: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    sdk.projects.list().then(
      (result) => !cancelled && setProjects(result.map((project) => ({ id: project.id, name: project.name }))),
      (cause: unknown) => !cancelled && setError(errorMessage(cause)),
    );
    return () => {
      cancelled = true;
    };
  }, [sdk]);

  if (error !== null) return <p className="text-sm text-destructive-text">{error}</p>;
  if (projects === null) return <LoadingLine>Loading projects…</LoadingLine>;
  if (projects.length === 0) return <p className="text-sm text-muted-foreground">No projects yet.</p>;

  return (
    <div className="divide-y divide-border-hairline overflow-hidden rounded-lg border border-border">
      {projects.map((project) => (
        <details key={project.id} className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium hover:bg-state-hover [&::-webkit-details-marker]:hidden">
            <Icon name="ChevronRight" className="size-3.5 shrink-0 text-subtle-foreground group-open:rotate-90" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
            <span className="text-xs font-normal text-subtle-foreground group-open:hidden">Edit</span>
          </summary>
          <div className="border-t border-border-hairline px-4 py-4">
            <ProjectSettingsForm projectId={project.id} />
          </div>
        </details>
      ))}
    </div>
  );
}

function LoadingLine({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Spinner />
      {children}
    </p>
  );
}
