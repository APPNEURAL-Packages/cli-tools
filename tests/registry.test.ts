import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Point to the source service (not built dist)
const servicesPath = path.resolve(__dirname, "../src/services/registry.service.ts");

describe("CLI registry service", () => {
  it("should resolve the correct tools root", async () => {
    const { getToolsRoot } = await import(servicesPath);
    const toolsRoot = getToolsRoot();
    assert.ok(toolsRoot.endsWith("/Tools") || toolsRoot.endsWith("\\Tools"));
    // Verify the path exists
    const fs = await import("fs/promises");
    const stat = await fs.stat(toolsRoot);
    assert.ok(stat.isDirectory());
  });

  it("should create a registry and scan tools", async () => {
    const { createToolsRegistry } = await import(servicesPath);
    const registry = await createToolsRegistry();
    await registry.scan();

    // There should be many tools (665 scaffolded)
    const ids = registry.ids();
    assert.ok(ids.length > 100, `Expected 100+ tools, got ${ids.length}`);
  });

  it("should find pdf-generator tool", async () => {
    const { createToolsRegistry } = await import(servicesPath);
    const registry = await createToolsRegistry();
    await registry.scan();

    const entry = registry.get("pdf-generator");
    assert.ok(entry, "pdf-generator should exist in registry");
    assert.equal(entry.manifest.id, "pdf-generator");
    assert.equal(entry.manifest.status, "development");
  });

  it("should search tools by query", async () => {
    const { createToolsRegistry } = await import(servicesPath);
    const registry = await createToolsRegistry();
    await registry.scan();

    const results = registry.search("pdf");
    assert.ok(results.length > 0, "Should find at least one tool matching 'pdf'");
    const ids = results.map((r) => r.manifest.id);
    assert.ok(ids.includes("pdf-generator"));
  });

  it("should produce stats", async () => {
    const { createToolsRegistry } = await import(servicesPath);
    const registry = await createToolsRegistry();
    await registry.scan();

    const stats = registry.stats();
    assert.ok(stats.total > 100);
    assert.ok(Object.keys(stats.byCategory).length > 10);
    assert.ok(Object.keys(stats.byStatus).length >= 1);
  });
});
