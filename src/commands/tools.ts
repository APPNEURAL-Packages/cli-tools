import { Command } from "commander";

export function registerToolsCommands(program: Command) {
  // Only register the 'tools' group, do not add any subcommands here.
  program.command("tools").description("Tools related commands");
}
