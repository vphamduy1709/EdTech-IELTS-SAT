import "dotenv/config";
import { createApp } from "./app.js";
import { assertAnchorConfig } from "./modules/attempt/anchor.js";
import { defaultAttemptDeps } from "./modules/attempt/attempt.ports.js";
import { startAutoCloseJob } from "./modules/attempt/autoclose.job.js";

assertAnchorConfig();
const port = Number(process.env.PORT ?? 4000);
const app = createApp();
startAutoCloseJob(defaultAttemptDeps);

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
