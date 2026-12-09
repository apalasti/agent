#!/usr/bin/env bash
# render.sh <slug> < answer.md   — save the answer as $TMPDIR/show-me/<slug>.md and render it
# render.sh path/to/<slug>.md      — re-render an edited source next to itself
# The page shows the markdown's prose, code and ```mermaid diagrams together; it is opened only on first render.
set -euo pipefail

arg="${1:?usage: render.sh <slug> < answer.md  |  render.sh <slug>.md}"
if [[ "$arg" == *.md && -f "$arg" ]]; then
  src="$arg"
else
  slug="${arg//[^a-zA-Z0-9._-]/-}"
  dir="${TMPDIR:-/tmp}/show-me"
  mkdir -p "$dir"
  src="$dir/$slug.md"
  cat > "$src"
fi
out="${src%.md}.html"
fresh=1
[[ -e "$out" ]] && fresh=0

{
cat <<'HEAD'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>show-me</title>
<link rel="stylesheet" media="(prefers-color-scheme: light)" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css">
<link rel="stylesheet" media="(prefers-color-scheme: dark)" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
<style>
  :root { --bg: #ffffff; --fg: #1f2328; --muted: #59636e; --border: #d1d9e0; --code-bg: #f6f8fa; --err: #cf222e; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0d1117; --fg: #e6edf3; --muted: #9198a1; --border: #3d444d; --code-bg: #151b23; --err: #ff7b72; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg);
         font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { max-width: 960px; margin: 0 auto; padding: 32px 16px 64px; }
  h1, h2, h3 { line-height: 1.25; margin: 1.6em 0 0.6em; }
  h1 { margin-top: 0; }
  a { color: inherit; }
  code { font: 0.9em ui-monospace, SFMono-Regular, Menlo, monospace; background: var(--code-bg);
         padding: 0.15em 0.35em; border-radius: 4px; }
  pre { background: var(--code-bg); border: 1px solid var(--border); border-radius: 8px;
        padding: 12px 16px; overflow-x: auto; }
  pre code { background: none; padding: 0; }
  pre code.hljs { padding: 0; background: none; }
  table { border-collapse: collapse; display: block; overflow-x: auto; }
  th, td { border: 1px solid var(--border); padding: 6px 12px; text-align: left; vertical-align: top; }
  .diagram { border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin: 1em 0;
             overflow: auto; cursor: zoom-in; }
  .diagram.fit { cursor: zoom-out; }
  .diagram.fit svg { max-width: 100% !important; height: auto; }
  .diagram .hint { color: var(--muted); font-size: 12px; margin-bottom: 8px; }
  .diagram-error { color: var(--err); white-space: pre-wrap; }
</style>
</head>
<body>
<main id="page"></main>
<script type="text/markdown" id="src">
HEAD
perl -pe 's#</(script)#<\\/$1#gi' "$src"
cat <<'TAIL'
</script>
<script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script>
(async () => {
  const md = document.getElementById("src").textContent.replace(/<\\\/(script)/gi, "</$1");
  const title = md.match(/^#\s+(.+)$/m);
  if (title) document.title = title[1];

  const page = document.getElementById("page");
  page.innerHTML = marked.parse(md);

  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: dark ? "dark" : "default",
    flowchart: { useMaxWidth: false },
    sequence: { useMaxWidth: false },
  });

  const diagrams = [];
  for (const code of page.querySelectorAll("pre > code")) {
    if (!code.classList.contains("language-mermaid")) {
      hljs.highlightElement(code);
      continue;
    }
    const text = code.textContent;
    const box = document.createElement("div");
    box.className = "diagram fit";
    try {
      await mermaid.parse(text);
      const hint = document.createElement("div");
      hint.className = "hint";
      hint.textContent = "Click to toggle fit / actual size";
      const node = document.createElement("pre");
      node.className = "mermaid";
      node.style.cssText = "background:none;border:0;padding:0;margin:0";
      node.textContent = text;
      box.append(hint, node);
      box.addEventListener("click", () => box.classList.toggle("fit"));
      diagrams.push(node);
    } catch (err) {
      const msg = document.createElement("pre");
      msg.className = "diagram-error";
      msg.textContent = "Mermaid error: " + (err && err.message ? err.message : err) + "\n\n" + text;
      box.append(msg);
    }
    code.parentElement.replaceWith(box);
  }
  if (diagrams.length) await mermaid.run({ nodes: diagrams });
})();
</script>
</body>
</html>
TAIL
} > "$out"

if (( fresh )); then
  if command -v open >/dev/null; then open "$out"; else xdg-open "$out" >/dev/null 2>&1 || true; fi
  echo "opened: $out"
else
  echo "updated: $out (refresh the open tab)"
fi
echo "source:  $src"
