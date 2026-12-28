import { generateLoad, type Scenario } from "./load.js";

if (!process.send || process.env.NODE_ENV !== "test") throw new Error("Expected test IPC");
process.once("disconnect", () => process.exit(0));
process.once("message", async (scenario: Scenario) => {
  process.send?.(await generateLoad(scenario));
});
