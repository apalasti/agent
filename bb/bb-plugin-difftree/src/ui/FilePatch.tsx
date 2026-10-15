import { useEffect, useState, type ReactNode } from "react";
import { experimental_Diff as Diff, useRpc } from "@get-bb/plugin-sdk/app";
import type { ChangedFile, PatchResult, rpcContract, Scope } from "../contract";
import { InlineNote, LinkButton, Spinner } from "../kit";
import { errorMessage } from "./useDiffTree";

type PatchState =
  | { status: "loading"; previous: PatchResult | null }
  | { status: "done"; result: PatchResult }
  | { status: "error"; message: string };

/** Why bb will not show a patch for this file, or null when it will. */
export function noPatchReason(file: ChangedFile): string | null {
  if (file.binary) return "Binary file.";
  if (file.tooLarge) return "Too large to show.";
  return null;
}

interface FilePatchProps {
  threadId: string;
  scope: Scope;
  mergeBaseRef: string | null;
  file: ChangedFile;
  wrap: boolean;
  split: boolean;
  onOpenFile: (() => void) | null;
}

function OpenableNote({ children, onOpenFile }: { children: ReactNode; onOpenFile: (() => void) | null }) {
  return (
    <InlineNote className="flex flex-wrap items-center gap-x-1.5">
      {children}
      {onOpenFile ? <LinkButton onClick={onOpenFile}>Open file</LinkButton> : null}
    </InlineNote>
  );
}

function PatchBody({ threadId, scope, mergeBaseRef, file, wrap, split, onOpenFile }: FilePatchProps) {
  const rpc = useRpc<typeof rpcContract>();
  const [state, setState] = useState<PatchState>({ status: "loading", previous: null });
  const [attempt, setAttempt] = useState(0);
  const scopeKey = JSON.stringify(scope);

  useEffect(() => {
    let cancelled = false;
    setState((current) => ({ status: "loading", previous: current.status === "done" ? current.result : null }));
    const { path, previousPath, changeKind } = file;
    rpc.call("patch", { threadId, scope, path, previousPath, changeKind, mergeBaseRef }).then(
      (result) => {
        if (!cancelled) setState({ status: "done", result });
      },
      (cause: unknown) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(cause) });
      },
    );
    return () => {
      cancelled = true;
    };
    // scope by value via scopeKey; the counts refetch the patch when the file changes underneath it.
  }, [rpc, threadId, scopeKey, mergeBaseRef, file.path, file.previousPath, file.changeKind, file.additions, file.deletions, attempt]);

  if (state.status === "error") {
    return (
      <InlineNote role="alert" className="flex flex-wrap items-center gap-x-1.5">
        <span className="text-destructive-text">Couldn't load the patch: {state.message}</span>
        <LinkButton onClick={() => setAttempt((n) => n + 1)}>Retry</LinkButton>
      </InlineNote>
    );
  }
  const shown = state.status === "done" ? state.result : state.previous;
  if (shown === null) {
    return (
      <InlineNote className="flex items-center gap-1.5">
        <Spinner />
        Loading patch…
      </InlineNote>
    );
  }
  if (shown.outcome === "unavailable") return <InlineNote>{shown.message}</InlineNote>;
  if (shown.patch.trim() === "") return <InlineNote>No text changes.</InlineNote>;
  return (
    <>
      <Diff
        patch={shown.patch}
        path={file.path}
        view={split ? "split" : "unified"}
        overflow={wrap ? "wrap" : "scroll"}
        experimental_fullFileContents={shown.contents ?? undefined}
        className="text-xs"
      />
      {shown.truncated ? <OpenableNote onOpenFile={onOpenFile}>Patch truncated.</OpenableNote> : null}
    </>
  );
}

export function FilePatch(props: FilePatchProps) {
  const { file } = props;
  const reason = noPatchReason(file);
  return (
    <div role="group" aria-label={`Patch for ${file.path}`} className="border-b border-border-hairline bg-background">
      {reason === null ? <PatchBody {...props} /> : <OpenableNote onOpenFile={props.onOpenFile}>{reason}</OpenableNote>}
    </div>
  );
}
