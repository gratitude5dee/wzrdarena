'use client'

import React from 'react'
import { Download, FileJson, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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
  judge_result?: any
}

interface LeaderboardEntry {
  model_id: string
  model_name: string
  avg_score: number
  tests_won: number
  rank: number
  total_generation_time_ms: number
}

interface ExportResultsProps {
  results: TestResult[]
  leaderboard: LeaderboardEntry[]
  runId?: string
}

export function ExportResults({ results, leaderboard, runId = 'eval' }: ExportResultsProps) {
  const exportAsJSON = () => {
    const data = {
      run_id: runId,
      timestamp: new Date().toISOString(),
      leaderboard,
      results
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `wzrd-evaluation-${runId}-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportAsCSV = () => {
    // Build CSV data
    const headers = ['Rank', 'Model ID', 'Model Name', 'Avg Score', 'Tests Won', 'Avg Generation Time (s)']
    const rows = leaderboard.map(entry => [
      entry.rank,
      entry.model_id,
      entry.model_name,
      entry.avg_score.toFixed(2),
      entry.tests_won,
      (entry.total_generation_time_ms / results.length / 1000).toFixed(2)
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `wzrd-evaluation-${runId}-${Date.now()}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportAsMarkdown = () => {
    let md = `# WZRD Evaluation Results\n\n`
    md += `**Run ID:** ${runId}\n`
    md += `**Date:** ${new Date().toLocaleString()}\n`
    md += `**Models Evaluated:** ${leaderboard.length}\n`
    md += `**Tests Run:** ${results.length}\n\n`

    md += `## Leaderboard\n\n`
    md += `| Rank | Model | Avg Score | Tests Won | Rating |\n`
    md += `|------|-------|-----------|-----------|--------|\n`

    leaderboard.forEach(entry => {
      const stars = '⭐'.repeat(Math.min(5, Math.round(entry.avg_score / 2)))
      const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : ''
      md += `| ${medal} ${entry.rank} | ${entry.model_name} | ${entry.avg_score.toFixed(1)}/10 | ${entry.tests_won}/${results.length} | ${stars} |\n`
    })

    md += `\n## Test Results\n\n`

    results.forEach(test => {
      md += `### ${test.test_name}\n\n`

      if (test.judge_result) {
        const winner = test.judge_result.winner
        const winnerScore = test.judge_result.model_scores[winner]?.score

        md += `**Winner:** ${winner} (${winnerScore?.toFixed(1)}/10)\n\n`

        md += `| Model | Score | Generation Time |\n`
        md += `|-------|-------|----------------|\n`

        test.model_results.forEach(modelResult => {
          const score = test.judge_result?.model_scores[modelResult.model_id]?.score
          const scoreStr = score !== undefined ? `${score.toFixed(1)}/10` : 'N/A'
          const timeStr = `${(modelResult.generation_time_ms / 1000).toFixed(2)}s`
          md += `| ${modelResult.model_name} | ${scoreStr} | ${timeStr} |\n`
        })

        md += `\n`
      }
    })

    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `wzrd-evaluation-${runId}-${Date.now()}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (results.length === 0) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 bg-gray-900 border-gray-700 hover:bg-gray-800 hover:border-teal-600 text-gray-300"
        >
          <Download className="w-4 h-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
        <DropdownMenuItem
          onClick={exportAsCSV}
          className="cursor-pointer hover:bg-gray-800 text-gray-300"
        >
          <FileText className="w-4 h-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={exportAsJSON}
          className="cursor-pointer hover:bg-gray-800 text-gray-300"
        >
          <FileJson className="w-4 h-4 mr-2" />
          Export as JSON
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={exportAsMarkdown}
          className="cursor-pointer hover:bg-gray-800 text-gray-300"
        >
          <FileText className="w-4 h-4 mr-2" />
          Export as Markdown
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
