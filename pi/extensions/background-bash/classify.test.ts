import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isDelegated, redirectTargets } from "./classify.ts";

describe("redirectTargets", () => {
  it("resolves targets against a cd earlier in the command", () => {
    assert.deepEqual(redirectTargets("cd /tmp/x && make > build.log"), ["/tmp/x/build.log"]);
    assert.deepEqual(redirectTargets("cd sub; cmd > a.log; cd /abs; cmd > b.log > /c.log"), ["sub/a.log", "/abs/b.log", "/c.log"]);
    assert.deepEqual(redirectTargets("cd ~/w && cmd > o.log"), [`${process.env.HOME}/w/o.log`]);
  });

  it("finds a plain stdout redirect", () => {
    assert.deepEqual(redirectTargets("uv run pytest -q > out.log"), ["out.log"]);
  });

  it("finds append and combined redirects, ignoring fd duplication", () => {
    assert.deepEqual(redirectTargets("make >> build.log 2>&1"), ["build.log"]);
    assert.deepEqual(redirectTargets("cargo test &> test.log"), ["test.log"]);
    assert.deepEqual(redirectTargets("cmd 2> err.txt 1>out.txt"), ["err.txt", "out.txt"]);
  });

  it("finds tee targets, skipping its flags", () => {
    assert.deepEqual(redirectTargets("npm test 2>&1 | tee -a run.log"), ["run.log"]);
    assert.deepEqual(redirectTargets("cmd | tee a.log b.log && echo done"), ["a.log", "b.log"]);
  });

  it("unquotes targets", () => {
    assert.deepEqual(redirectTargets(`cmd > "my out.log"`), ["my out.log"]);
  });

  it("ignores /dev/null and commands without redirects", () => {
    assert.deepEqual(redirectTargets("git grep foo > /dev/null"), []);
    assert.deepEqual(redirectTargets("git grep foo"), []);
    assert.deepEqual(redirectTargets("echo 'a -> b' && cat <<EOF"), []);
  });

  it("does not report a target twice", () => {
    assert.deepEqual(redirectTargets("a > x.log; b >> x.log"), ["x.log"]);
  });
});

describe("isDelegated", () => {
  it("recognises container and remote clients", () => {
    assert.equal(isDelegated("docker run --rm img pytest"), true);
    assert.equal(isDelegated("docker compose up"), true);
    assert.equal(isDelegated("cd app && docker exec -it web sh -c 'make'"), true);
    assert.equal(isDelegated("podman run img"), true);
    assert.equal(isDelegated("ssh host make"), true);
    assert.equal(isDelegated("kubectl exec pod -- ls"), true);
    assert.equal(isDelegated("sudo FOO=1 docker run img"), true);
  });

  it("leaves local commands alone", () => {
    assert.equal(isDelegated("docker build ."), false);
    assert.equal(isDelegated("docker ps"), false);
    assert.equal(isDelegated("kubectl get pods"), false);
    assert.equal(isDelegated("echo ssh"), false);
    assert.equal(isDelegated("uv run pytest"), false);
  });
});
