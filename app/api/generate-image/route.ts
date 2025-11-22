import { type NextRequest, NextResponse } from "next/server"
import * as fal from "@fal-ai/client"
import { FAL_MODELS } from "@/components/image-combiner/constants"

export const dynamic = "force-dynamic"

const MAX_PROMPT_LENGTH = 5000
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]

interface GenerateImageResponse {
  url: string
  prompt: string
  description?: string
}

interface ErrorResponse {
  error: string
  message?: string
  details?: string
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.FAL_API_KEY

    if (!apiKey) {
      return NextResponse.json<ErrorResponse>(
        {
          error: "Configuration error",
          details: "No Fal AI API key configured. Please add FAL_API_KEY to environment variables.",
        },
        { status: 500 },
      )
    }

    const formData = await request.formData()
    const mode = formData.get("mode") as string
    const prompt = formData.get("prompt") as string
    const aspectRatio = formData.get("aspectRatio") as string

    if (!mode) {
      return NextResponse.json<ErrorResponse>({ error: "Mode is required" }, { status: 400 })
    }

    if (!prompt?.trim()) {
      return NextResponse.json<ErrorResponse>({ error: "Prompt is required" }, { status: 400 })
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
      return NextResponse.json<ErrorResponse>(
        { error: `Prompt too long. Maximum ${MAX_PROMPT_LENGTH} characters allowed.` },
        { status: 400 },
      )
    }

    fal.config({
      credentials: apiKey,
    })

    if (mode === "text-to-image") {
      try {
        const result = await fal.subscribe<{
          images: Array<{ url: string }>
          timings: Record<string, unknown>
        }>(FAL_MODELS.NANO_BANANA_TEXT_TO_IMAGE, {
          input: {
            prompt: prompt,
            aspect_ratio: aspectRatio || "1:1",
          },
        })

        const images = result.data?.images || []
        if (images.length === 0) {
          return NextResponse.json<ErrorResponse>(
            { error: "No image generated", details: "The model did not return any images" },
            { status: 500 },
          )
        }

        return NextResponse.json<GenerateImageResponse>({
          url: images[0].url,
          prompt: prompt,
          description: "Image generated successfully",
        })
      } catch (error) {
        console.error("Fal AI text-to-image error:", error)
        throw error
      }
    } else if (mode === "image-editing") {
      const image1 = formData.get("image1") as File
      const image2 = formData.get("image2") as File
      const image1Url = formData.get("image1Url") as string
      const image2Url = formData.get("image2Url") as string

      const hasImage1 = image1 || image1Url
      const hasImage2 = image2 || image2Url

      if (!hasImage1) {
        return NextResponse.json<ErrorResponse>(
          { error: "At least one image is required for editing mode" },
          { status: 400 },
        )
      }

      if (image1) {
        if (image1.size > MAX_FILE_SIZE) {
          return NextResponse.json<ErrorResponse>(
            { error: `Image 1 too large. Maximum ${MAX_FILE_SIZE / 1024 / 1024}MB allowed.` },
            { status: 400 },
          )
        }
        if (!ALLOWED_IMAGE_TYPES.includes(image1.type)) {
          return NextResponse.json<ErrorResponse>(
            { error: "Image 1 has invalid format. Allowed: JPEG, PNG, WebP, GIF" },
            { status: 400 },
          )
        }
      }

      if (image2) {
        if (image2.size > MAX_FILE_SIZE) {
          return NextResponse.json<ErrorResponse>(
            { error: `Image 2 too large. Maximum ${MAX_FILE_SIZE / 1024 / 1024}MB allowed.` },
            { status: 400 },
          )
        }
        if (!ALLOWED_IMAGE_TYPES.includes(image2.type)) {
          return NextResponse.json<ErrorResponse>(
            { error: "Image 2 has invalid format. Allowed: JPEG, PNG, WebP, GIF" },
            { status: 400 },
          )
        }
      }

      const convertToDataUrl = async (source: File | string): Promise<string> => {
        if (typeof source === "string") {
          const response = await fetch(source)
          const arrayBuffer = await response.arrayBuffer()
          const buffer = Buffer.from(arrayBuffer)
          const base64 = buffer.toString("base64")
          const contentType = response.headers.get("content-type") || "image/jpeg"
          return `data:${contentType};base64,${base64}`
        } else {
          const arrayBuffer = await source.arrayBuffer()
          const buffer = Buffer.from(arrayBuffer)
          const base64 = buffer.toString("base64")
          return `data:${source.type};base64,${base64}`
        }
      }

      const image1DataUrl = await convertToDataUrl(hasImage1 ? image1 || image1Url : "")
      const image2DataUrl = hasImage2 ? await convertToDataUrl(image2 || image2Url) : null

      try {
        const result = await fal.subscribe<{
          images: Array<{ url: string }>
          timings: Record<string, unknown>
        }>(FAL_MODELS.NANO_BANANA_EDIT_IMAGE, {
          input: {
            prompt: prompt,
            image_url: image1DataUrl,
            ...(image2DataUrl && { mask_url: image2DataUrl }),
            aspect_ratio: aspectRatio || "1:1",
          },
        })

        const images = result.data?.images || []
        if (images.length === 0) {
          return NextResponse.json<ErrorResponse>(
            { error: "No image generated", details: "The model did not return any images" },
            { status: 500 },
          )
        }

        return NextResponse.json<GenerateImageResponse>({
          url: images[0].url,
          prompt: prompt,
          description: "Image edited successfully",
        })
      } catch (error) {
        console.error("Fal AI image-editing error:", error)
        throw error
      }
    } else {
      return NextResponse.json<ErrorResponse>(
        { error: "Invalid mode", details: "Mode must be 'text-to-image' or 'image-editing'" },
        { status: 400 },
      )
    }
  } catch (error) {
    console.error("Error in generate-image route:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"

    return NextResponse.json<ErrorResponse>(
      {
        error: "Failed to generate image",
        details: errorMessage,
      },
      { status: 500 },
    )
  }
}
