import chalk from "chalk";
import { scaffoldToolPackage } from "@appneurox/toolos";
import { getToolsRoot } from "../services/registry.service.js";

interface GenerateOptions {
  name?: string;
  category?: string;
  description?: string;
  output?: string;
}

function toTitleCase(str: string): string {
  return str
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export async function generateToolCommand(id: string, opts: GenerateOptions): Promise<void> {
  const name = opts.name ?? toTitleCase(id);
  const category = opts.category ?? "general-tools";
  const description = opts.description ?? `${name} tool`;
  const toolsRoot = getToolsRoot();

  const outputDir = opts.output ?? `${toolsRoot}/${category}/${name.replace(/\s+/g, "-")}`;

  console.log(chalk.dim(`Scaffolding tool: ${id}...`));

  try {
    const result = await scaffoldToolPackage({
      id,
      name,
      category,
      description,
      outputDir,
    });

    console.log(chalk.green(`\n  Tool "${id}" scaffolded successfully!`));
    console.log(chalk.dim(`  Location: ${result.path}`));
    console.log(chalk.dim(`  Files created: ${result.files.length}`));
    console.log();
    console.log("  Next steps:");
    console.log(`    1. cd ${result.path}`);
    console.log("    2. npm install");
    console.log("    3. Edit src/schema.ts to define inputs/outputs");
    console.log("    4. Implement tool logic in src/tool.ts");
    console.log("    5. Run tests: npm test");
    console.log();
  } catch (err) {
    console.error(chalk.red(`Failed to scaffold tool: ${err instanceof Error ? err.message : String(err)}`));
    process.exitCode = 1;
  }
}
