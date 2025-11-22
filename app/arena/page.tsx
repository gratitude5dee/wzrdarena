"use client"

import { useState } from "react"
import Link from "next/link"

type JudgeResult = {
  image_a_score: number
  image_b_score: number
  winner: "Image A" | "Image B" | "Tie"
  reasoning: string
  confidence: "High" | "Medium" | "Low"
}

type EvalResponse = {
  nano: { images: { url: string }[] }
  flux: { images: { url: string }[] }
  judge: JudgeResult
  metadata: { seed: number; params: any }
}

const PRESETS = [
  {
    id: "test1",
    label: "Identity Anchor",
    prompt:
      "A photorealistic medium-shot portrait of a 30-year-old Japanese-French woman named 'Akira' with a distinct small scar on her left eyebrow, wearing a vintage red leather pilot jacket, platinum blonde bob cut hair, neutral lighting, 8k resolution, highly detailed skin texture.",
  },
  {
    id: "test2",
    label: "Pose Stress",
    prompt:
      "Full body shot of Akira (30-year-old Japanese-French woman, scar on left eyebrow, platinum bob hair) running through a crowded cyberpunk market at night, neon rain, dynamic motion blur, wearing a vintage red leather pilot jacket, cinematic lighting.",
  },
  {
    id: "test3",
    label: "Multi-Subject",
    prompt:
      "Akira (platinum bob hair, red leather jacket) standing back-to-back with an elderly bearded Viking warrior wearing fur armor. High contrast studio lighting. The two characters must look distinctly different in ethnicity and age.",
  },
  {
    id: "test4",
    label: "Hands & Physics",
    prompt:
      "Close up macro shot of a pianist's hands playing a complex chord on a Steinway grand piano. The reflection of the hands is visible in the glossy black wood of the piano fallboard. Depth of field focuses on the fingers.",
  },
  {
    id: "test5",
    label: "Texture & SSS",
    prompt:
      "Extreme close-up of a translucent jade statue of a dragon held up to the sun. Light passing through the jade material, revealing internal fractures and cloudiness (subsurface scattering). Dust motes dancing in the light beam.",
  },
  {
    id: "test6",
    label: "Complex Occlusion",
    prompt:
      "A yoga instructor performing the 'Eagle Pose' (Garudasana) with wrapped arms and legs, wearing complex patterned leggings. A golden retriever is jumping through the loop formed by her arms.",
  },
  {
    id: "test7",
    label: "Infographic",
    prompt:
      "A modern flat-design infographic explaining the coffee brewing process. Header text: 'THE PERFECT BREW'. Three steps labeled: 1. 'GRIND', 2. 'POUR', 3. 'ENJOY'. Minimalist icons for beans, a kettle, and a cup. Vector art style, orange and teal color palette.",
  },
  {
    id: "test8",
    label: "Multilingual",
    prompt:
      "A futuristic street food menu glowing in neon. Top line: 'RAMEN SHOP'. Second line: 'ラーメン' (Japanese). Third line: '매운 국수' (Korean). All text in a consistent cyberpunk font style, red and blue neon tubing.",
  },
  {
    id: "test9",
    label: "Virtual Staging",
    prompt:
      "Interior photography of a Scandinavian living room. On the wall is a framed poster that says 'HOME SWEET HOME'. In the center, a glass coffee table reflecting the ceiling fan. Through the window, a snowy forest is visible. Photorealistic 8k.",
  },
]

export default function ArenaPage() {
  const [prompt, setPrompt] = useState("")
  const [mode, setMode] = useState<"text-to-image" | "image-edit">("text-to-image")
  const [baseImageUrl, setBaseImageUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<EvalResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleRunEval = async () => {
    if (!prompt) return
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch("/api/run-eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode, baseImageUrl: mode === "image-edit" ? baseImageUrl : undefined }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to run evaluation")
      }

      const data = await response.json()
      setResult(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans">
      <header className="mb-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight text-white">WZRD Eval Arena</h1>
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          Back to Home
        </Link>
      </header>

      <main className="max-w-6xl mx-auto space-y-8">
        {/* Input Section */}
        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
          <div className="flex gap-4 items-center">
            <label className="text-sm font-medium text-gray-300">Mode:</label>
            <div className="flex bg-black rounded-lg p-1 border border-neutral-800">
              <button
                onClick={() => setMode("text-to-image")}
                className={`px-4 py-2 rounded-md text-sm transition-colors ${
                  mode === "text-to-image" ? "bg-white text-black font-bold" : "text-gray-400 hover:text-white"
                }`}
              >
                Text to Image
              </button>
              <button
                onClick={() => setMode("image-edit")}
                className={`px-4 py-2 rounded-md text-sm transition-colors ${
                  mode === "image-edit" ? "bg-white text-black font-bold" : "text-gray-400 hover:text-white"
                }`}
              >
                Image Edit
              </button>
            </div>
          </div>

          {mode === "image-edit" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Base Image URL:</label>
              <input
                type="text"
                value={baseImageUrl}
                onChange={(e) => setBaseImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-white focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Prompt:</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you want to generate..."
              className="w-full h-32 bg-black border border-neutral-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-white focus:outline-none resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-400 uppercase text-xs tracking-wider">Presets</label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setPrompt(preset.prompt)}
                  className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-full text-xs text-gray-300 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleRunEval}
            disabled={loading || !prompt}
            className={`w-full py-3 rounded-lg font-bold text-lg transition-all ${
              loading || !prompt
                ? "bg-neutral-800 text-gray-500 cursor-not-allowed"
                : "bg-white text-black hover:bg-gray-200"
            }`}
          >
            {loading ? "Running Evaluation..." : "Run Evaluation"}
          </button>

          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 text-red-200 rounded-lg text-sm">
              Error: {error}
            </div>
          )}
        </section>

        {/* Results Section */}
        {result && (
          <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Judge Scoreboard */}
            <div className="bg-gradient-to-br from-neutral-900 to-black border border-neutral-800 rounded-xl p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />

              <div className="flex flex-col md:flex-row gap-8 justify-between items-start">
                <div className="space-y-4 flex-1">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <span className="text-purple-400">✦</span> VLM Judge Verdict
                  </h2>
                  <div className="flex items-center gap-4">
                    <div className="px-4 py-2 bg-neutral-800 rounded-lg">
                      <span className="text-gray-400 text-xs uppercase block">Winner</span>
                      <span
                        className={`text-xl font-bold ${
                          result.judge.winner === "Image A"
                            ? "text-blue-400"
                            : result.judge.winner === "Image B"
                              ? "text-pink-400"
                              : "text-white"
                        }`}
                      >
                        {result.judge.winner}
                      </span>
                    </div>
                    <div className="px-4 py-2 bg-neutral-800 rounded-lg">
                      <span className="text-gray-400 text-xs uppercase block">Confidence</span>
                      <span className="text-xl font-bold text-white">{result.judge.confidence}</span>
                    </div>
                  </div>
                  <div className="bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
                    <p className="text-gray-300 text-sm whitespace-pre-wrap">{result.judge.reasoning}</p>
                  </div>
                </div>

                <div className="flex gap-8 items-center bg-neutral-900 p-4 rounded-xl border border-neutral-800">
                  <div className="text-center">
                    <div className="text-4xl font-black text-blue-500">{result.judge.image_a_score}</div>
                    <div className="text-xs text-gray-500 uppercase mt-1">NanoBanana</div>
                  </div>
                  <div className="text-2xl text-neutral-700 font-thin">VS</div>
                  <div className="text-center">
                    <div className="text-4xl font-black text-pink-500">{result.judge.image_b_score}</div>
                    <div className="text-xs text-gray-500 uppercase mt-1">Flux-Alpha</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Image Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Image A */}
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <h3 className="font-bold text-lg text-blue-400">NanoBanana Pro</h3>
                  <span className="text-xs text-neutral-500 bg-neutral-900 px-2 py-1 rounded">Image A</span>
                </div>
                <div className="relative aspect-square bg-neutral-900 rounded-xl overflow-hidden border-2 border-transparent hover:border-blue-500/50 transition-colors group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.nano.images[0].url || "/placeholder.svg"}
                    alt="NanoBanana Result"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur-sm p-2 transform translate-y-full group-hover:translate-y-0 transition-transform">
                    <p className="text-xs text-gray-300 truncate">{prompt}</p>
                  </div>
                </div>
              </div>

              {/* Image B */}
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <h3 className="font-bold text-lg text-pink-400">Flux-Alpha</h3>
                  <span className="text-xs text-neutral-500 bg-neutral-900 px-2 py-1 rounded">Image B</span>
                </div>
                <div className="relative aspect-square bg-neutral-900 rounded-xl overflow-hidden border-2 border-transparent hover:border-pink-500/50 transition-colors group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.flux.images[0].url || "/placeholder.svg"}
                    alt="Flux Result"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur-sm p-2 transform translate-y-full group-hover:translate-y-0 transition-transform">
                    <p className="text-xs text-gray-300 truncate">{prompt}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center text-xs text-neutral-600 font-mono">
              Seed: {result.metadata.seed} | Size: {result.metadata.params.image_size.width}x
              {result.metadata.params.image_size.height}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
