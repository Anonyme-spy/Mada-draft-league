import { OpenRouter } from "@openrouter/sdk";

const apiKey = process.env.OPENROUTER_API_KEY?.trim();
if (!apiKey) {
  console.error(
    "OPENROUTER_API_KEY is not set.\n" +
      "Create a key at https://openrouter.ai/keys, then add it to .env (gitignored) or export it in your shell."
  );
  process.exit(1);
}

const model = process.env.OPENROUTER_MODEL?.trim() || "nvidia/nemotron-3.5-lightning:free";
const client = new OpenRouter({ apiKey });

try {
  const response = await client.responses.send({
    responsesRequest: {
      model,
      input: "Réponds en français, en une seule phrase courte : la Ligue MDG Saison 3 est prête.",
    },
  });

  if (response.status !== "completed") {
    throw new Error(
      response.error?.message ??
        `Response ended as ${response.status}` +
          (response.incompleteDetails ? `: ${response.incompleteDetails.reason}` : "")
    );
  }

  const text =
    response.outputText ??
    response.output
      .find((item) => item.type === "message")
      ?.content?.find((part) => part.type === "output_text")?.text;

  if (!text?.trim()) {
    throw new Error(`Empty reply (response ${response.id})`);
  }

  console.log(`[${response.model}] ${text.trim()}`);
} catch (error) {
  console.error(
    "OpenRouter request failed:",
    error instanceof Error ? error.message : error
  );
  process.exit(1);
}
