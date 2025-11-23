import { fal } from "@/lib/fal"

export type JudgeResult = {
  score: number
  reasoning: string
  confidence: "High" | "Medium" | "Low"
  winner?: "Image A" | "Image B" | "Tie"
}

export interface ModelScore {
  model_id: string
  score: number
  rank: number
  reasoning: string
  criteria_breakdown?: {
    prompt_adherence: number
    text_accuracy: number
    anatomical_integrity: number
    identity_consistency?: number
    physics_lighting: number
  }
}

export interface MultiModelJudgeResult {
  test_id: string
  model_scores: Record<string, ModelScore>
  winner: string
  confidence: "High" | "Medium" | "Low"
  consensus_reasoning: string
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

/**
 * Multi-model judging function
 * Evaluates N models and returns ranked results
 */
export async function judgeMultipleModels(options: {
  test_id: string
  prompt: string
  images: Array<{ model_id: string; url: string }>
}): Promise<MultiModelJudgeResult> {
  const { test_id, prompt, images } = options

  // Build evaluation prompt for individual scoring
  const buildMultiModelPrompt = (modelId: string) => {
    return `You are an expert Computer Vision Evaluator. Evaluate this image based on the text prompt below using the WZRD Protocol criteria:

1. Prompt Adherence: Does the image contain every element requested? (0-10)
2. Text Accuracy: Is text spelled correctly? Penalty -5 for typos. (0-10)
3. Anatomical Integrity: Are hands/limbs correct? Penalty -5 for extra fingers. (0-10)
4. Identity Consistency: Does character match description? (0-10, N/A if not applicable)
5. Physics/Lighting: Are shadows and reflections logical? (0-10)

TEXT PROMPT:
${prompt}

Output STRICTLY a JSON object with this shape:
{
  "score": <overall score 0-10>,
  "reasoning": "<technical explanation>",
  "confidence": "High" | "Medium" | "Low"
}

Do not include any extra text.`
  }

  // Evaluate all images in parallel batches (Moondream supports batching)
  // We'll process up to 10 images at a time to avoid rate limits
  const batchSize = 10
  const allScores: Array<{ model_id: string; result: Partial<JudgeResult> }> = []

  for (let i = 0; i < images.length; i += batchSize) {
    const batch = images.slice(i, i + batchSize)

    const result = await fal.subscribe("fal-ai/moondream/batched", {
      input: {
        model_id: "vikhyatk/moondream2",
        inputs: batch.map(img => ({
          prompt: buildMultiModelPrompt(img.model_id),
          image_url: img.url
        })),
        max_tokens: 256,
        temperature: 0.0,
      },
    })

    const outputs = (result.data.outputs ?? []) as string[]

    const parseResult = (text: string): Partial<JudgeResult> => {
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0])
        }
        return JSON.parse(text)
      } catch (e) {
        console.error("Failed to parse VLM output", text, e)
        return {
          score: 0,
          reasoning: "Failed to parse judge output",
          confidence: "Low"
        }
      }
    }

    batch.forEach((img, idx) => {
      const result = parseResult(outputs[idx] || "{}")
      allScores.push({
        model_id: img.model_id,
        result
      })
    })
  }

  // Rank models by score
  const ranked = allScores
    .map(({ model_id, result }) => ({
      model_id,
      score: result.score ?? 0,
      reasoning: result.reasoning ?? "No reasoning provided",
      confidence: result.confidence ?? "Low"
    }))
    .sort((a, b) => b.score - a.score)
    .map((item, index) => ({
      ...item,
      rank: index + 1
    }))

  // Build model_scores record
  const model_scores: Record<string, ModelScore> = {}
  ranked.forEach(item => {
    model_scores[item.model_id] = {
      model_id: item.model_id,
      score: item.score,
      rank: item.rank,
      reasoning: item.reasoning
    }
  })

  // Determine winner
  const winner = ranked[0]?.model_id ?? "unknown"

  // Determine confidence based on score spread
  const topScore = ranked[0]?.score ?? 0
  const secondScore = ranked[1]?.score ?? 0
  const scoreDiff = topScore - secondScore

  let confidence: "High" | "Medium" | "Low" = "Low"
  if (scoreDiff >= 2) confidence = "High"
  else if (scoreDiff >= 1) confidence = "Medium"

  // Build consensus reasoning
  const consensus_reasoning = `Winner: ${winner} with score ${topScore}/10. ${ranked[0]?.reasoning || ''}`

  return {
    test_id,
    model_scores,
    winner,
    confidence,
    consensus_reasoning
  }
}
