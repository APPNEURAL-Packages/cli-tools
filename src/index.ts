import { Command } from "commander";
import { registerToolsCommands } from "./commands/tools.js";

export function register(program: Command): void {
  registerToolsCommands(program);
}

export default register;
