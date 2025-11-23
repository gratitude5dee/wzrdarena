/**
 * Batch Multi-Model Evaluation API
 * Runs N models × M tests evaluation matrix
 */

import { NextRequest, NextResponse } from "next/server"
import { fal } from "@/lib/fal"
import { judgeMultipleModels, type MultiModelJudgeResult } from "@/lib/judge"
import { getModelById } from "@/lib/models"
import { getTestById } from "@/lib/tests"

export const maxDuration = 300 // 5 minutes

interface EvaluationRequest {
  test_ids: string[]
  model_ids: string[]
  mode: "text-to-image" | "image-edit"
  parameters?: {
    seed?: number
    resolution?: string
    guidance_scale?: number
    steps?: number
  }
  base_image_url?: string // Required for edit mode
}

interface TestResult {
  test_id: string
  test_name: string
  model_results: Array<{
    model_id: string
    model_name: string
    image_url: string
    generation_time_ms: number
    error?: string
  }>
  judge_result?: MultiModelJudgeResult
}

interface LeaderboardEntry {
  model_id: string
  model_name: string
  avg_score: number
  tests_won: number
  rank: number
  total_generation_time_ms: number
}

interface BatchEvaluationResponse {
  run_id: string
  status: "running" | "complete" | "failed"
  progress: number
  results: TestResult[]
  leaderboard: LeaderboardEntry[]
  error?: string
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as EvaluationRequest

    const {
      test_ids,
      model_ids,
      mode,
      parameters = {},
      base_image_url
    } = body

    // Validation
    if (!test_ids || test_ids.length === 0) {
      return NextResponse.json(
        { error: "No tests selected" },
        { status: 400 }
      )
    }

    if (!model_ids || model_ids.length === 0) {
      return NextResponse.json(
        { error: "No models selected" },
        { status: 400 }
      )
    }

    if (mode === "image-edit" && !base_image_url) {
      return NextResponse.json(
        { error: "base_image_url required for image-edit mode" },
        { status: 400 }
      )
    }

    // Generate run ID
    const run_id = `eval_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Setup generation parameters
    const seed = parameters.seed ?? Math.floor(Math.random() * 1000000)
    const guidance_scale = parameters.guidance_scale ?? 3.5
    const steps = parameters.steps ?? (mode === "text-to-image" ? 30 : 4)

    const [width, height] = (parameters.resolution ?? "1024x1024")
      .split("x")
      .map(Number)

    // Process each test sequentially (to avoid overwhelming the API)
    const results: TestResult[] = []

    for (let testIndex = 0; testIndex < test_ids.length; testIndex++) {
      const test_id = test_ids[testIndex]
      const test = getTestById(test_id)

      if (!test) {
        console.error(`Test ${test_id} not found, skipping`)
        continue
      }

      const testResult: TestResult = {
        test_id,
        test_name: test.name,
        model_results: []
      }

      // Generate images for all models in parallel
      const generationPromises = model_ids.map(async (model_id) => {
        const model = getModelById(model_id, mode)

        if (!model) {
          return {
            model_id,
            model_name: "Unknown",
            image_url: "",
            generation_time_ms: 0,
            error: "Model not found"
          }
        }

        const startTime = Date.now()

        try {
          const input: any = {
            prompt: test.prompt,
            seed,
            guidance_scale,
            num_inference_steps: steps,
            image_size: { width, height }
          }

          // Add image_url for edit mode
          if (mode === "image-edit" && base_image_url) {
            input.image_url = base_image_url
          }

          const result = await fal.subscribe(model.falId, { input })

          const endTime = Date.now()
          const image_url = result.data.images?.[0]?.url ?? ""

          return {
            model_id,
            model_name: model.name,
            image_url,
            generation_time_ms: endTime - startTime
          }
        } catch (error: any) {
          const endTime = Date.now()

          console.error(`Generation failed for ${model_id}:`, error)

          return {
            model_id,
            model_name: model.name,
            image_url: "",
            generation_time_ms: endTime - startTime,
            error: error.message || "Generation failed"
          }
        }
      })

      testResult.model_results = await Promise.all(generationPromises)

      // Filter out failed generations for judging
      const successfulGenerations = testResult.model_results
        .filter(r => r.image_url && !r.error)

      // Judge the images if we have at least 2 successful generations
      if (successfulGenerations.length >= 2) {
        try {
          const judgeResult = await judgeMultipleModels({
            test_id,
            prompt: test.prompt,
            images: successfulGenerations.map(r => ({
              model_id: r.model_id,
              url: r.image_url
            }))
          })

          testResult.judge_result = judgeResult
        } catch (error) {
          console.error(`Judging failed for test ${test_id}:`, error)
        }
      }

      results.push(testResult)
    }

    // Calculate leaderboard
    const modelStats: Record<string, {
      scores: number[]
      wins: number
      total_time: number
    }> = {}

    model_ids.forEach(model_id => {
      modelStats[model_id] = {
        scores: [],
        wins: 0,
        total_time: 0
      }
    })

    results.forEach(testResult => {
      // Collect scores
      if (testResult.judge_result) {
        Object.entries(testResult.judge_result.model_scores).forEach(([model_id, score]) => {
          if (modelStats[model_id]) {
            modelStats[model_id].scores.push(score.score)
            if (model_id === testResult.judge_result!.winner) {
              modelStats[model_id].wins++
            }
          }
        })
      }

      // Collect generation times
      testResult.model_results.forEach(result => {
        if (modelStats[result.model_id]) {
          modelStats[result.model_id].total_time += result.generation_time_ms
        }
      })
    })

    // Build leaderboard
    const leaderboard: LeaderboardEntry[] = Object.entries(modelStats)
      .map(([model_id, stats]) => {
        const model = getModelById(model_id, mode)
        const avg_score = stats.scores.length > 0
          ? stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length
          : 0

        return {
          model_id,
          model_name: model?.name ?? model_id,
          avg_score,
          tests_won: stats.wins,
          rank: 0, // Will be set after sorting
          total_generation_time_ms: stats.total_time
        }
      })
      .sort((a, b) => b.avg_score - a.avg_score)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1
      }))

    const response: BatchEvaluationResponse = {
      run_id,
      status: "complete",
      progress: 100,
      results,
      leaderboard
    }

    return NextResponse.json(response)

  } catch (error: any) {
    console.error("Batch evaluation error:", error)

    return NextResponse.json(
      {
        error: error.message || "Internal server error",
        status: "failed"
      },
      { status: 500 }
    )
  }
}
