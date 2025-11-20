import { Command } from "commander";
import { registerToolsCommands } from "./commands/tools.js";

export default function register(program: Command): void {
  registerToolsCommands(program);
}
