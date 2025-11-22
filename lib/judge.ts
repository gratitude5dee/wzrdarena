import { fal } from "@/lib/fal";

export type JudgeResult = {
  score: number;
  reasoning: string;
  confidence: "High" | "Medium" | "Low";
  winner?: "Image A" | "Image B" | "Tie";
};

const WZRD_PROTOCOL = `You are a strict computer-vision evaluator.

You are given:
- A TEXT PROMPT that was used to generate an image.
- ONE GENERATED IMAGE.

Your job is to:
1. Evaluate how well this image matches the text prompt.
2. Evaluate:
   - Prompt Adherence (all requested elements, attributes, & context?)
   - Text Accuracy (if any visible text; spelling, placement vs prompt)
   - Anatomical Integrity (hands/limbs, body, faces if present)
   - Identity Consistency (if the prompt specifies a recurring character)
   - Physics & Lighting (shadows, reflections, occlusion, realism)

Scoring guidelines (score field):
- Score is an integer from 1 to 10.
- 10 = almost perfect across all criteria.
- 7–9 = good, some minor issues.
- 4–6 = noticeable issues, but partially correct.
- 1–3 = major failures (missing key elements, severe distortions, unreadable text).

Output STRICTLY a JSON object with this shape:
{
  "score": 0,
  "reasoning": "short technical explanation of the main issues and successes",
  "confidence": "High" | "Medium" | "Low"
}
Do not include any extra text outside this JSON.`;

function buildImageEvalPrompt(label: "A" | "B", textPrompt: string) {
  return `${WZRD_PROTOCOL}\n\nTEXT PROMPT:\n${textPrompt}\n\nThe image you see is Image ${label}. Evaluate THIS image only.`;
}

export async function judgeImages(options: {
  prompt: string;
  imageAUrl: string;
  imageBUrl: string;
}): Promise<JudgeResult & { image_a_score: number; image_b_score: number; }> {
  const { prompt, imageAUrl, imageBUrl } = options;

  const result = await fal.subscribe("fal-ai/moondream/batched", {
    input: {
      model_id: "vikhyatk/moondream2",
      inputs: [
        { prompt: buildImageEvalPrompt("A", prompt), image_url: imageAUrl },
        { prompt: buildImageEvalPrompt("B", prompt), image_url: imageBUrl },
      ],
      max_tokens: 256,
      temperature: 0.0,
    },
  });

  const outputs = (result.data.outputs ?? []) as string[];

  const parseResult = (text: string): Partial<JudgeResult> => {
      try {
          // Try to find JSON within the text if there's extra output
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
              return JSON.parse(jsonMatch[0]);
          }
          return JSON.parse(text);
      } catch (e) {
          console.error("Failed to parse VLM output", text, e);
          return { score: 0, reasoning: "Failed to parse judge output", confidence: "Low" };
      }
  };

  const resA = parseResult(outputs[0] || "{}");
  const resB = parseResult(outputs[1] || "{}");

  const scoreA = resA.score ?? 0;
  const scoreB = resB.score ?? 0;

  let winner: "Image A" | "Image B" | "Tie" = "Tie";
  if (scoreA > scoreB) winner = "Image A";
  else if (scoreB > scoreA) winner = "Image B";

  return {
      score: Math.max(scoreA, scoreB), // Returning the higher score as the main score, but UI should display both
      image_a_score: scoreA,
      image_b_score: scoreB,
      winner,
      reasoning: `Image A: ${resA.reasoning}\n\nImage B: ${resB.reasoning}`, // Combine reasonings
      confidence: resA.confidence === "High" && resB.confidence === "High" ? "High" : "Medium",
  };
}
