import { fal } from "@/lib/fal"
import { judgeImages } from "@/lib/judge"
import { type NextRequest, NextResponse } from "next/server"
import { FAL_MODELS } from "@/components/image-combiner/constants"

export const maxDuration = 60 // Setup for longer timeouts if supported by provider

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { prompt, mode, baseImageUrl } = body

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
    }

    const seed = Math.floor(Math.random() * 1_000_000)
    const commonInput = {
      prompt,
      seed,
      guidance_scale: 3.5,
      num_inference_steps: mode === "text-to-image" ? 30 : 4,
      image_size: { width: 1024, height: 1024 },
    }

    const nanoModelId = FAL_MODELS.NANO_BANANA_TEXT_TO_IMAGE
    const fluxT2IModelId = FAL_MODELS.FLUX_TEXT_TO_IMAGE
    const fluxEditModelId = FAL_MODELS.FLUX_EDIT_IMAGE
    const nanoEditModelId = FAL_MODELS.NANO_BANANA_EDIT_IMAGE

    const modelAId = mode === "text-to-image" ? nanoModelId : nanoEditModelId
    const modelBId = mode === "text-to-image" ? fluxT2IModelId : fluxEditModelId

    // Prepare inputs
    const inputA = { ...commonInput }
    const inputB = { ...commonInput }

    if (mode === "image-edit" && baseImageUrl) {
      ;(inputA as any).image_url = baseImageUrl
      ;(inputB as any).image_url = baseImageUrl
    }

    const [nanoResult, fluxResult] = await Promise.all([
      fal.subscribe(modelAId, { input: inputA }),
      fal.subscribe(modelBId, { input: inputB }),
    ])

    const imageAUrl = nanoResult.data.images[0].url
    const imageBUrl = fluxResult.data.images[0].url

    // Run Judge
    const judge = await judgeImages({
      prompt,
      imageAUrl,
      imageBUrl,
    })

    return NextResponse.json({
      nano: nanoResult.data,
      flux: fluxResult.data,
      judge,
      metadata: { seed, params: commonInput },
    })
  } catch (error: any) {
    console.error("Eval error:", error)
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 })
  }
}
