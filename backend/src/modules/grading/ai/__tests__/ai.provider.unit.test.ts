import { afterEach, describe, expect, it, vi } from "vitest";
import { createAiProvider, describeAiError, GeminiAiProvider, MockAiProvider } from "../ai.provider.js";

const options = { signal: new AbortController().signal, timeoutMs: 5_000 };
const reply = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function stubFetch(response: () => Response) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    sent.push({ url: request.url, body: await request.text() });
    return response();
  });
  const sent: Array<{ url: string; body: string }> = [];
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, sent };
}

afterEach(() => vi.unstubAllGlobals());

describe("[FR-GRD-07] AI provider", () => {
  it("selects the provider from the environment and never throws on bad config", () => {
    expect(createAiProvider({})).toBeNull();
    expect(createAiProvider({ AI_PROVIDER: "gemini" })).toBeNull();
    expect(createAiProvider({ AI_PROVIDER: "other", GEMINI_API_KEY: "k" })).toBeNull();
    expect(createAiProvider({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "k", AI_PRICE_INPUT_PER_MTOK: "abc" })).toBeNull();
    expect(createAiProvider({ AI_PROVIDER: "mock" })).toBeInstanceOf(MockAiProvider);
    expect(createAiProvider({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "k" })).toMatchObject({ model: "gemini-4-hydrogen" });
    expect(createAiProvider({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "k", AI_MODEL: "m" })).toMatchObject({ model: "m" });
  });

  it("sends only task and essay, disables storage and reports usage", async () => {
    const { sent } = stubFetch(() => reply({
      id: "i", status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text: "{\"a\":1}" }] }],
      usage: { total_input_tokens: 1000, total_output_tokens: 200, total_thought_tokens: 300 },
    }));
    const provider = new GeminiAiProvider("test-key", "gemini-4-hydrogen", { input: 1, output: 2 });
    expect(await provider.suggest({ prompt: "P", essay: "E" }, options))
      .toEqual({ text: "{\"a\":1}", tokensIn: 1000, tokensOut: 500, costUsd: 0.002 });
    expect(sent).toHaveLength(1);
    expect(sent[0].url).not.toContain("test-key");
    const body = JSON.parse(sent[0].body);
    expect(body).toMatchObject({
      model: "gemini-4-hydrogen", store: false, input: JSON.stringify({ task: "P", essay: "E" }),
      response_format: { type: "text", mime_type: "application/json" },
    });
    expect(body.response_format.schema.properties.scores.required).toEqual(["TR", "CC", "LR", "GRA"]);
    expect(body.response_format.schema.properties.scores.properties.TR.properties.score.enum).toHaveLength(19);
  });

  it.each([429, 500])("does not retry HTTP %s inside the SDK and logs no message", async (status) => {
    const { fetchMock } = stubFetch(() => reply({ error: { code: status, message: "secret essay" } }, status));
    const provider = new GeminiAiProvider("test-key", "gemini-4-hydrogen", { input: 0, output: 0 });
    const err = await provider.suggest({ prompt: "P", essay: "E" }, options).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(describeAiError(err)).toContain(String(status));
    expect(describeAiError(err)).not.toContain("secret");
  });

  it("rejects a failed interaction", async () => {
    stubFetch(() => reply({ id: "i", status: "failed" }));
    const provider = new GeminiAiProvider("test-key", "gemini-4-hydrogen", { input: 0, output: 0 });
    await expect(provider.suggest({ prompt: "P", essay: "E" }, options)).rejects.toThrow("failed");
  });
});
