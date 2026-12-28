import "dotenv/config";
import { createApp } from "./app.js";
import { checkAnchorConfig } from "./modules/attempt/anchor.js";
import { defaultAttemptDeps } from "./modules/attempt/attempt.ports.js";
import { defaultAiDeps } from "./modules/grading/ai/ai.service.js";
import { startAiWorker } from "./modules/grading/ai/ai.worker.js";
import { startAutoCloseJob } from "./modules/attempt/autoclose.job.js";

for (const problem of checkAnchorConfig()) console.error(`[config] ${problem}`);
const port = Number(process.env.PORT ?? 4000);
const aiDeps = defaultAiDeps();
const app = createApp(undefined, undefined, aiDeps);
startAutoCloseJob(defaultAttemptDeps);
if (aiDeps.enabled) {
  if (!aiDeps.provider) {
    console.error("[config] FEATURE_AI_SUGGEST bật nhưng AI_PROVIDER/GEMINI_API_KEY chưa đúng; gợi ý AI sẽ báo AI_UNAVAILABLE.");
  }
  startAiWorker(aiDeps);
}

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
