import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const root = mkdtempSync(join(tmpdir(), "cp2-guards-"));
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function keep(dir: string) {
  dirs.push(dir);
  return dir;
}

const repo = process.cwd();

function run(args: string[], cwd: string, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [join(repo, args[0]), ...args.slice(1)], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

function expectFail(result: ReturnType<typeof run>, needle: string) {
  expect(result.status, `${result.stdout}\n${result.stderr}`).not.toBe(0);
  expect(result.stderr, result.stdout).toContain(needle);
}

function expectPass(result: ReturnType<typeof run>) {
  expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
}

const frameworkChunk = [
  "nf-lang",
  "--fs-micro: 0.8125rem",
  "this.fs.readFile",
  's=r(process.cwd(),(null==(a=t.request.requestMeta)?void 0:a.relativeProjectDir)||"")',
  'e.replace(process.cwd()+"/","").replace(process.cwd()+"\\\\","")',
].join("\n");

function writeSource(dir: string, document = 'export const html = "nf-lang";\n') {
  mkdirSync(join(dir, "lib/v52"), { recursive: true });
  writeFileSync(join(dir, "proxy.ts"), "export function proxy() { return 404; }\n");
  writeFileSync(join(dir, "lib/v52/not-found-document.ts"), document);
}

function writeBundle(dir: string, chunk = frameworkChunk, extra: { nft?: boolean; chunkFile?: boolean; nftFiles?: string[] } = {}) {
  const server = join(dir, ".next/server/chunks");
  mkdirSync(server, { recursive: true });
  mkdirSync(join(dir, ".next/server/app"), { recursive: true });
  writeFileSync(join(dir, ".next/server/middleware.js"), 'R.c("server/chunks/app.js")\n');
  if (extra.chunkFile !== false) writeFileSync(join(server, "app.js"), chunk);
  if (extra.nft !== false) {
    writeFileSync(join(dir, ".next/server/middleware.js.nft.json"), JSON.stringify({ files: extra.nftFiles ?? ["./chunks/app.js"] }));
    writeFileSync(join(dir, ".next/server/app/page.js.nft.json"), JSON.stringify({ files: ["../../../../content/v52/catalog.json"] }));
    writeFileSync(join(dir, ".next/server/app/page.js"), "content/v52/catalog.json lib/v52/catalog.ts");
  }
}

describe("404 probe exit guard", () => {
  function sampleFile() {
    const dir = keep(mkdtempSync(join(root, "probe-")));
    const good = join(dir, "good.json");
    const printed = run(["scripts/v52/assert-404-probe.mjs", "--print-sample"], process.cwd());
    expectPass(printed);
    writeFileSync(good, printed.stdout);
    return { dir, good, report: JSON.parse(printed.stdout) };
  }

  function restorePasses(good: string) {
    expectPass(run(["scripts/v52/assert-404-probe.mjs", good], process.cwd()));
  }

  it("fails a bad status, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[0].status = 200;
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "status 200 expected 404");
    restorePasses(good);
  });

  it("fails a bad lang, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[1].lang = "xx";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "lang xx");
    restorePasses(good);
  });

  it("fails a bad nav count, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[2].navCount = 0;
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "nav 0 expected 3");
    restorePasses(good);
  });

  it("fails a bad h1, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[3].h1Text = "missing";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "h1 mismatch");
    restorePasses(good);
  });

  it("fails a missing font variable, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[4].variable = "";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "font variable");
    restorePasses(good);
  });

  it("fails a serif h1 font, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[5].h1 = "Times New Roman";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "h1 font");
    restorePasses(good);
  });

  it("fails a serif nav font, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.fonts[6].nav = "Times New Roman";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "nav font");
    restorePasses(good);
  });

  it("fails a click that lands on the wrong path, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.clicks[0].landed = "/wrong";
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "landed /wrong");
    restorePasses(good);
  });

  it("fails an ordinary page that is not 200, then the restored report passes", () => {
    const { dir, good, report } = sampleFile();
    report.ordinary[0].status = 500;
    const bad = join(dir, "bad.json");
    writeFileSync(bad, JSON.stringify(report));
    expectFail(run(["scripts/v52/assert-404-probe.mjs", bad], process.cwd()), "ordinary /en status 500 expected 200");
    restorePasses(good);
  });
});

describe("404 bundle and source closure guards", () => {
  function fixture() {
    const dir = keep(mkdtempSync(join(root, "bundle-")));
    writeSource(dir);
    writeBundle(dir);
    return dir;
  }

  it("accepts framework cwd and css fs tokens, and counts nft and js carriers separately", () => {
    const dir = fixture();
    const result = run(["scripts/v52/prove-404-closure.mjs"], dir);
    expectPass(result);
    expect(result.stdout).toContain("catalog carriers 1 nft + 1 js");
    expect(result.stdout).toContain("framework process.cwd 3");
    expect(result.stdout).toContain("custom process.cwd 0");
    expect(result.stdout).toContain("this is not a claim that those calls are absent");
    expect(result.stdout).not.toContain("no process.cwd");
  });

  it("fails a missing nft trace, then passes once the trace is restored", () => {
    const dir = fixture();
    rmSync(join(dir, ".next/server/middleware.js.nft.json"));
    rmSync(join(dir, ".next/server/app/page.js.nft.json"));
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "missing required");
    writeFileSync(join(dir, ".next/server/middleware.js.nft.json"), JSON.stringify({ files: ["./chunks/app.js"] }));
    writeFileSync(join(dir, ".next/server/app/page.js.nft.json"), JSON.stringify({ files: ["../../../../content/v52/catalog.json"] }));
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a missing server directory, then passes once the bundle is restored", () => {
    const dir = fixture();
    rmSync(join(dir, ".next"), { recursive: true });
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "missing required .next/server");
    writeBundle(dir);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a chunk that names the catalog file, then passes once that text is removed", () => {
    const dir = fixture();
    writeFileSync(join(dir, ".next/server/chunks/app.js"), `${frameworkChunk}\ncontent/v52/catalog.json\n`);
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "catalog path or catalog module");
    writeFileSync(join(dir, ".next/server/chunks/app.js"), frameworkChunk);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a chunk that contains readFileSync, then passes once that text is removed", () => {
    const dir = fixture();
    writeFileSync(join(dir, ".next/server/chunks/app.js"), `${frameworkChunk}\nreadFileSync\n`);
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "contains readFileSync");
    writeFileSync(join(dir, ".next/server/chunks/app.js"), frameworkChunk);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a chunk that imports node:fs, then passes once that text is removed", () => {
    const dir = fixture();
    writeFileSync(join(dir, ".next/server/chunks/app.js"), `${frameworkChunk}\nfrom "node:fs"\n`);
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "node fs import");
    writeFileSync(join(dir, ".next/server/chunks/app.js"), frameworkChunk);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a custom process.cwd, then passes once only the framework calls remain", () => {
    const dir = fixture();
    writeFileSync(join(dir, ".next/server/chunks/app.js"), `${frameworkChunk}\nconst dir = process.cwd()\n`);
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "custom process.cwd");
    writeFileSync(join(dir, ".next/server/chunks/app.js"), frameworkChunk);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails a middleware trace that lists the catalog, then passes once that entry is removed", () => {
    const dir = fixture();
    writeFileSync(join(dir, ".next/server/middleware.js.nft.json"), JSON.stringify({ files: ["../../../../content/v52/catalog.json"] }));
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir), "middleware.js.nft.json lists catalog.json");
    writeFileSync(join(dir, ".next/server/middleware.js.nft.json"), JSON.stringify({ files: ["./chunks/app.js"] }));
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir));
  });

  it("fails source that imports the catalog loader, then passes once the import is gone", () => {
    const dir = keep(mkdtempSync(join(root, "source-")));
    writeSource(dir, 'import { v52Chrome } from "@/lib/v52/catalog";\nexport const html = v52Chrome;\n');
    mkdirSync(join(dir, "lib/v52"), { recursive: true });
    writeFileSync(join(dir, "lib/v52/catalog.ts"), 'import { readFileSync } from "node:fs";\nexport const v52Chrome = readFileSync("content/v52/catalog.json");\n');
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir, { CLOSURE_SOURCE_ONLY: "1" }), "catalog");
    writeSource(dir);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir, { CLOSURE_SOURCE_ONLY: "1" }));
  });

  it("fails source that calls readFileSync, then passes once that call is gone", () => {
    const dir = keep(mkdtempSync(join(root, "source-")));
    writeSource(dir, 'export const html = readFileSync("app/styles/tokens.css", "utf8");\n');
    expectFail(run(["scripts/v52/prove-404-closure.mjs"], dir, { CLOSURE_SOURCE_ONLY: "1" }), "readFileSync");
    writeSource(dir);
    expectPass(run(["scripts/v52/prove-404-closure.mjs"], dir, { CLOSURE_SOURCE_ONLY: "1" }));
  });
});

describe("real 404 source closure", () => {
  it("still excludes the catalog loader", () => {
    const result = run(["scripts/v52/prove-404-closure.mjs"], process.cwd(), { CLOSURE_SOURCE_ONLY: "1" });
    expectPass(result);
    expect(result.stdout.split("\n")).not.toContain("  lib/v52/catalog.ts");
  });
});
