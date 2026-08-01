import * as fs from "fs/promises";
import chalk from "chalk";
import { createToolsRegistry } from "../services/registry.service.js";
import { runTool, createContext } from "@appneurox/toolos";

interface RunOptions {
  input?: string;
  file?: string;
  permissions?: string;
  timeout?: string;
}

export async function runToolCommand(command: string, opts: RunOptions): Promise<void> {
  const registry = await createToolsRegistry();
  await registry.scan();

  // Resolve the command to a tool entry
  const entry = registry.resolve(command);
  if (!entry) {
    console.error(chalk.red(`Could not resolve "${command}" to any tool.`));
    console.error(chalk.dim("Try: anx tools search <query>"));
    process.exitCode = 1;
    return;
  }

  // Parse input
  let input: unknown = {};
  if (opts.file) {
    try {
      const raw = await fs.readFile(opts.file, "utf-8");
      input = JSON.parse(raw);
    } catch {
      console.error(chalk.red(`Failed to read input file: ${opts.file}`));
      process.exitCode = 1;
      return;
    }
  } else if (opts.input) {
    try {
      input = JSON.parse(opts.input);
    } catch {
      console.error(chalk.red("Invalid JSON input. Use -i '{\"key\":\"value\"}'"));
      process.exitCode = 1;
      return;
    }
  }

  // Build context
  const permissions = opts.permissions
    ? opts.permissions.split(",").map((p) => p.trim())
    : ["*"];

  const timeout = parseInt(opts.timeout ?? "30000", 10);

  const context = createContext({
    caller: "anx-cli",
    permissions,
    timeout,
  });

  console.log(chalk.dim(`Executing ${entry.manifest.id}...`));

  const result = await runTool({
    entry,
    input,
    context,
  });

  if (result.success) {
    console.log(chalk.green("\n  Tool executed successfully."));
    console.log(chalk.dim(`  Duration: ${result.metadata.durationMs}ms\n`));
    if (result.output !== undefined) {
      if (typeof result.output === "object" && result.output !== null) {
        console.log(JSON.stringify(result.output, null, 2));
      } else {
        console.log(String(result.output));
      }
    }
  } else {
    console.error(chalk.red("\n  Tool execution failed."));
    if (result.error) {
      console.error(chalk.red(`  Error: ${result.error}`));
    }
    process.exitCode = 1;
  }
}
