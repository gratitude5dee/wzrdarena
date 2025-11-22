import { fal } from "@/lib/fal"

export type JudgeResult = {
  score: number
  reasoning: string
  confidence: "High" | "Medium" | "Low"
  winner?: "Image A" | "Image B" | "Tie"
}

const WZRD_PROTOCOL = `You are an expert Computer Vision Evaluator. You will be presented with two images (Image A: NanoBanana Pro, Image B: Flux) based on a specific text prompt. You must score each image on a scale of 1-10 based on the following specific criteria derived from industry research:
1. Prompt Adherence: Does the image contain every element requested?
2. Text Accuracy (CER): Is the text spelled correctly? (Penalty -5 for typos).
3. Anatomical Integrity: Are hands/limbs correct? (Penalty -5 for extra fingers).
4. Identity Consistency (if applicable): Does the character match the description provided in the prompt?
5. Physics/Lighting: Are shadows and reflections logical?

Output Format:
* Winner: [Image A / Image B / Tie]
* Reasoning: [Technical explanation citing specific artifacts, blur, or text errors]
* Confidence: [High/Medium/Low]

Output STRICTLY a JSON object with this shape:
{
  "score": 0,
  "reasoning": "string",
  "confidence": "High" | "Medium" | "Low",
  "winner": "Image A" | "Image B" | "Tie"
}
Do not include any extra text outside this JSON.`

function buildImageEvalPrompt(label: "A" | "B", textPrompt: string) {
  return `${WZRD_PROTOCOL}\n\nTEXT PROMPT:\n${textPrompt}\n\nThe image you see is Image ${label}. Evaluate THIS image only.`
}

export async function judgeImages(options: {
  prompt: string
  imageAUrl: string
  imageBUrl: string
}): Promise<JudgeResult & { image_a_score: number; image_b_score: number }> {
  const { prompt, imageAUrl, imageBUrl } = options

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
  })

  const outputs = (result.data.outputs ?? []) as string[]

  const parseResult = (text: string): Partial<JudgeResult> => {
    try {
      // Try to find JSON within the text if there's extra output
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      return JSON.parse(text)
    } catch (e) {
      console.error("Failed to parse VLM output", text, e)
      return { score: 0, reasoning: "Failed to parse judge output", confidence: "Low", winner: "Tie" }
    }
  }

  const resA = parseResult(outputs[0] || "{}")
  const resB = parseResult(outputs[1] || "{}")

  const scoreA = resA.score ?? 0
  const scoreB = resB.score ?? 0

  let winner: "Image A" | "Image B" | "Tie" = "Tie"
  if (scoreA > scoreB) winner = "Image A"
  else if (scoreB > scoreA) winner = "Image B"

  return {
    score: Math.max(scoreA, scoreB), // Returning the higher score as the main score, but UI should display both
    image_a_score: scoreA,
    image_b_score: scoreB,
    winner: resA.winner ?? resB.winner ?? "Tie",
    reasoning: `Image A: ${resA.reasoning}\n\nImage B: ${resB.reasoning}`, // Combine reasonings
    confidence: resA.confidence === "High" && resB.confidence === "High" ? "High" : "Medium",
  }
}
