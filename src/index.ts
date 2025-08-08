import type { SpeechModel } from "ai";
import { WavesClient, Configuration } from "smallestai";

/**
 * Supported Smallest AI speech models.
 */
export type SmallestAIModelId = "lightning" | "lightning-large";

/**
 * Options for creating the Smallest AI SpeechModel adapter.
 */
export interface GetSmallestAISpeechModelOptions {
  /**
   * Smallest AI API access token.
   * Prefer using process.env.SMALLESTAI_ACCESS_TOKEN in your app.
   */
  accessToken: string;

  /**
   * Which Smallest AI TTS model to use.
   * Default: "lightning"
   */
  modelId?: SmallestAIModelId;
}

/**
 * Create a SpeechModel compatible with Vercel AI SDK's experimental_generateSpeech().
 *
 * Usage:
 *   const speech = await experimental_generateSpeech({
 *     model: getSmallestAISpeechModel({ accessToken: process.env.SMALLESTAI_ACCESS_TOKEN! }),
 *     text: "Hello world",
 *     voice: "emily",
 *   });
 */
export function getSmallestAISpeechModel({
  accessToken,
  modelId = "lightning",
}: GetSmallestAISpeechModelOptions): SpeechModel {
  const m: SpeechModel = {
    modelId,
    provider: "smallest-ai",
    specificationVersion: "v2",
    doGenerate: async (options: any) => {
      const { text, voice, speed } = options;

      if (!accessToken) {
        throw new Error(
          "[smallestai-vercel-speech] Missing accessToken. Pass it in options or set SMALLESTAI_ACCESS_TOKEN."
        );
      }

      const config = new Configuration({ accessToken });
      const wavesClient = new WavesClient(config);

      // Smallest AI returns audio bytes; we want raw bytes for the AI SDK.
      const res = await wavesClient.synthesize(modelId, {
        text,
        voice_id: voice ?? "emily",
        add_wav_header: false,
        sample_rate: 24000,
        speed: typeof speed === "number" ? speed : 1.0,
      });

      // Some SDKs return ArrayBuffer-like data; normalize to Uint8Array.
      const audioBytes =
        res?.data instanceof Uint8Array
          ? res.data
          : new Uint8Array(res?.data ?? []);

      return {
        audio: audioBytes,
        response: {
          modelId: "smallest-ai",
          headers: {},
          timestamp: new Date(),
        },
        warnings: [],
      };
    },
  };

  return m;
}

export default getSmallestAISpeechModel;
