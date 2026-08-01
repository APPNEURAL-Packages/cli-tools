import path from "path";
import { fileURLToPath } from "url";
import { createRegistry, type ToolRegistry } from "@appneurox/toolos";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolve the Tools root directory.
 * Walks up from this package to find the workspace root containing "Tools/".
 */
export function getToolsRoot(): string {
  // From Packages/cli-tools/src/services/ -> workspace root
  const workspaceRoot = path.resolve(__dirname, "..", "..", "..", "..");
  return path.join(workspaceRoot, "Tools");
}

/**
 * Create a ToolOS registry instance pre-configured for this workspace.
 */
export async function createToolsRegistry(): Promise<ToolRegistry> {
  const toolsRoot = getToolsRoot();
  return createRegistry({ toolsRoot });
}
