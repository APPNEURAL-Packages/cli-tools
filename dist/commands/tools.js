import chalk from "chalk";
import { createToolsRegistry } from "../services/registry.service.js";
export function registerToolsCommands(program) {
    const tools = program
        .command("tools")
        .description("Manage, discover and run ToolOS tools");
    // anx tools list
    tools
        .command("list")
        .description("List all registered tools")
        .option("-c, --category <category>", "Filter by category")
        .option("-s, --status <status>", "Filter by status (planned|development|alpha|beta|stable|deprecated)")
        .option("--json", "Output as JSON")
        .action(async (opts) => {
        const registry = await createToolsRegistry();
        await registry.scan();
        const filter = {};
        if (opts.category)
            filter.category = opts.category;
        if (opts.status)
            filter.status = opts.status;
        const entries = registry.list(filter);
        if (opts.json) {
            const out = entries.map((e) => ({
                id: e.manifest.id,
                name: e.manifest.name,
                category: e.manifest.category,
                status: e.manifest.status,
                version: e.manifest.version,
            }));
            console.log(JSON.stringify(out, null, 2));
            return;
        }
        if (entries.length === 0) {
            console.log(chalk.yellow("No tools found matching the given filters."));
            return;
        }
        console.log(chalk.bold(`\n  Tools (${entries.length} found)\n`));
        const maxIdLen = Math.min(30, Math.max(...entries.map((e) => e.manifest.id.length)));
        for (const entry of entries) {
            const id = entry.manifest.id.padEnd(maxIdLen);
            const status = formatStatus(entry.manifest.status);
            const cat = chalk.dim(entry.manifest.category);
            console.log(`  ${chalk.cyan(id)}  ${status}  ${cat}`);
        }
        console.log();
    });
    // anx tools info <id>
    tools
        .command("info <id>")
        .description("Show detailed information about a tool")
        .option("--json", "Output as JSON")
        .action(async (id, opts) => {
        const registry = await createToolsRegistry();
        await registry.scan();
        const entry = registry.get(id);
        if (!entry) {
            console.error(chalk.red(`Tool "${id}" not found.`));
            process.exitCode = 1;
            return;
        }
        if (opts.json) {
            console.log(JSON.stringify(entry.manifest, null, 2));
            return;
        }
        const m = entry.manifest;
        console.log(chalk.bold(`\n  ${m.name}`));
        console.log(chalk.dim(`  ${m.package}@${m.version}\n`));
        console.log(`  ${chalk.bold("ID:")}          ${m.id}`);
        console.log(`  ${chalk.bold("Category:")}    ${m.category}`);
        console.log(`  ${chalk.bold("Status:")}      ${formatStatus(m.status)}`);
        console.log(`  ${chalk.bold("Owner:")}       ${m.owner}`);
        if (m.description) {
            console.log(`  ${chalk.bold("Description:")} ${m.description}`);
        }
        if (m.commands.length > 0) {
            console.log(`  ${chalk.bold("Commands:")}    ${m.commands.join(", ")}`);
        }
        if (m.permissions.length > 0) {
            console.log(`  ${chalk.bold("Permissions:")} ${m.permissions.join(", ")}`);
        }
        if (m.topics && m.topics.length > 0) {
            console.log(`  ${chalk.bold("Topics:")}      ${m.topics.join(", ")}`);
        }
        console.log(`  ${chalk.bold("Path:")}        ${entry.path}`);
        console.log();
    });
    // anx tools run <command> [input]
    tools
        .command("run <command>")
        .description("Execute a tool by command or ID")
        .option("-i, --input <json>", "JSON input string")
        .option("-f, --file <path>", "Read input from JSON file")
        .option("-p, --permissions <perms>", "Comma-separated permissions", "")
        .option("--timeout <ms>", "Execution timeout in ms", "30000")
        .action(async (command, opts) => {
        const { runToolCommand } = await import("./run.js");
        await runToolCommand(command, opts);
    });
    // anx tools search <query>
    tools
        .command("search <query>")
        .description("Search tools by name, description, or topics")
        .option("--json", "Output as JSON")
        .option("-l, --limit <n>", "Max results", "20")
        .action(async (query, opts) => {
        const registry = await createToolsRegistry();
        await registry.scan();
        const results = registry.search(query);
        const limited = results.slice(0, parseInt(opts.limit, 10));
        if (opts.json) {
            const out = limited.map((e) => ({
                id: e.manifest.id,
                name: e.manifest.name,
                category: e.manifest.category,
                status: e.manifest.status,
            }));
            console.log(JSON.stringify(out, null, 2));
            return;
        }
        if (limited.length === 0) {
            console.log(chalk.yellow(`No tools found for "${query}".`));
            return;
        }
        console.log(chalk.bold(`\n  Search results for "${query}" (${limited.length})\n`));
        for (const entry of limited) {
            const desc = entry.manifest.description
                ? chalk.dim(` - ${entry.manifest.description.slice(0, 60)}`)
                : "";
            console.log(`  ${chalk.cyan(entry.manifest.id)}${desc}`);
        }
        console.log();
    });
    // anx tools generate <id>
    tools
        .command("generate <id>")
        .description("Scaffold a new tool package")
        .option("-n, --name <name>", "Human-readable tool name")
        .option("-c, --category <category>", "Tool category")
        .option("-d, --description <desc>", "Tool description")
        .option("-o, --output <dir>", "Output directory (defaults to Tools/<category>/<Name>)")
        .action(async (id, opts) => {
        const { generateToolCommand } = await import("./generate.js");
        await generateToolCommand(id, opts);
    });
    // anx tools stats
    tools
        .command("stats")
        .description("Show registry statistics")
        .option("--json", "Output as JSON")
        .action(async (opts) => {
        const registry = await createToolsRegistry();
        await registry.scan();
        const stats = registry.stats();
        if (opts.json) {
            console.log(JSON.stringify(stats, null, 2));
            return;
        }
        console.log(chalk.bold("\n  ToolOS Registry Statistics\n"));
        console.log(`  ${chalk.bold("Total tools:")}  ${stats.total}`);
        console.log(`  ${chalk.bold("Categories:")}   ${Object.keys(stats.byCategory).length}`);
        console.log();
        console.log(chalk.bold("  By Status:"));
        for (const [status, count] of Object.entries(stats.byStatus)) {
            console.log(`    ${formatStatus(status).padEnd(20)} ${count}`);
        }
        console.log();
        console.log(chalk.bold("  By Category:"));
        const sorted = Object.entries(stats.byCategory).sort((a, b) => b[1] - a[1]);
        for (const [cat, count] of sorted.slice(0, 15)) {
            console.log(`    ${chalk.dim(cat.padEnd(35))} ${count}`);
        }
        if (sorted.length > 15) {
            console.log(chalk.dim(`    ... and ${sorted.length - 15} more categories`));
        }
        console.log();
    });
}
function formatStatus(status) {
    switch (status) {
        case "stable":
            return chalk.green(status);
        case "beta":
            return chalk.blue(status);
        case "alpha":
            return chalk.magenta(status);
        case "development":
            return chalk.yellow(status);
        case "planned":
            return chalk.dim(status);
        case "deprecated":
            return chalk.strikethrough.red(status);
        default:
            return status;
    }
}
//# sourceMappingURL=tools.js.map