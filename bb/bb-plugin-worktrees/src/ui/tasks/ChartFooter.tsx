import { useState } from "react";
import { Hint, PanelInput, RowButton } from "../../kit";
import type { Modifiers } from "./useLaunch";

export function ChartFooter({ busy, onChart }: { busy: string | null; onChart: (idea: string, event: Modifiers) => void }) {
  const [idea, setIdea] = useState("");
  const submit = (event: Modifiers) => {
    const trimmed = idea.trim();
    if (trimmed !== "") onChart(trimmed, event);
  };
  return (
    <section className="flex items-center gap-1.5">
      <PanelInput
        value={idea}
        onChange={(event) => setIdea(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit(event);
        }}
        placeholder="Chart a new map: the idea in a line or two"
        aria-label="Idea for a new map"
      />
      <Hint label="⌘-click to start without leaving">
        <RowButton className="h-6.5" disabled={busy !== null || idea.trim() === ""} onClick={submit}>
          {busy === "chart" ? "Starting…" : "Chart"}
        </RowButton>
      </Hint>
    </section>
  );
}
