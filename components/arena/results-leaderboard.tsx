'use client'

import React from 'react'
import { Trophy, Medal, Award, Clock } from 'lucide-react'

interface LeaderboardEntry {
  model_id: string
  model_name: string
  avg_score: number
  tests_won: number
  rank: number
  total_generation_time_ms: number
}

interface ResultsLeaderboardProps {
  leaderboard: LeaderboardEntry[]
  totalTests: number
}

export function ResultsLeaderboard({ leaderboard, totalTests }: ResultsLeaderboardProps) {
  if (leaderboard.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No results yet. Run an evaluation to see the leaderboard.
      </div>
    )
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <span className="text-2xl">🥇</span>
    if (rank === 2) return <span className="text-2xl">🥈</span>
    if (rank === 3) return <span className="text-2xl">🥉</span>
    return <span className="text-gray-500 text-sm font-bold">{rank}</span>
  }

  const getRatingStars = (score: number) => {
    const stars = Math.round(score / 2) // Convert 0-10 to 0-5 stars
    return '⭐'.repeat(Math.max(1, Math.min(5, stars)))
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-200 mb-2">
          WZRD Evaluation Results
        </h2>
        <p className="text-sm text-gray-500">
          Model rankings based on averaged VLM judge scores
        </p>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-gray-900/50 border-2 border-gray-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900 border-b-2 border-gray-800">
              <tr className="text-left">
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider w-20">
                  Rank
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Model
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-32">
                  Avg Score
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-32">
                  Tests Won
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-40">
                  Rating
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-32">
                  Avg Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {leaderboard.map((entry) => {
                const avgTimeSeconds = entry.total_generation_time_ms / totalTests / 1000
                const isTopThree = entry.rank <= 3

                return (
                  <tr
                    key={entry.model_id}
                    className={`
                      transition-colors
                      ${isTopThree ? 'bg-teal-600/5' : 'hover:bg-gray-900/50'}
                    `}
                  >
                    {/* Rank */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center">
                        {getRankIcon(entry.rank)}
                      </div>
                    </td>

                    {/* Model */}
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-200">
                          {entry.model_name}
                        </p>
                        <p className="text-xs text-gray-500 font-mono">
                          {entry.model_id}
                        </p>
                      </div>
                    </td>

                    {/* Average Score */}
                    <td className="px-6 py-4 text-center">
                      <div className="text-2xl font-bold text-teal-400">
                        {entry.avg_score.toFixed(1)}
                      </div>
                      <div className="text-xs text-gray-500">/10</div>
                    </td>

                    {/* Tests Won */}
                    <td className="px-6 py-4 text-center">
                      <div className="text-lg font-semibold text-gray-200">
                        {entry.tests_won}/{totalTests}
                      </div>
                      {entry.tests_won > 0 && (
                        <div className="text-xs text-amber-400 flex items-center justify-center gap-1 mt-1">
                          <Trophy className="w-3 h-3" />
                        </div>
                      )}
                    </td>

                    {/* Rating */}
                    <td className="px-6 py-4 text-center">
                      <div className="text-lg">
                        {getRatingStars(entry.avg_score)}
                      </div>
                    </td>

                    {/* Average Time */}
                    <td className="px-6 py-4 text-center">
                      <div className="text-sm text-gray-400 flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" />
                        {avgTimeSeconds.toFixed(1)}s
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Performer */}
        <div className="p-4 bg-gradient-to-br from-teal-600/20 to-teal-600/5 border border-teal-600/30 rounded-lg">
          <h3 className="text-sm font-semibold text-teal-400 mb-2 flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            Top Performer
          </h3>
          <div className="space-y-1">
            <p className="text-gray-200 font-semibold">
              {leaderboard[0]?.model_name}
            </p>
            <p className="text-xs text-gray-400">
              Average score: {leaderboard[0]?.avg_score.toFixed(1)}/10
            </p>
            <p className="text-xs text-gray-400">
              Won {leaderboard[0]?.tests_won} out of {totalTests} tests
            </p>
          </div>
        </div>

        {/* Performance Insights */}
        <div className="p-4 bg-gray-900/50 border border-gray-800 rounded-lg">
          <h3 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
            <Award className="w-4 h-4" />
            Performance Insights
          </h3>
          <div className="space-y-1 text-xs text-gray-400">
            {leaderboard.length > 0 && (
              <>
                <p>
                  • Score spread: {(leaderboard[0].avg_score - leaderboard[leaderboard.length - 1].avg_score).toFixed(1)} points
                </p>
                <p>
                  • {leaderboard.filter(e => e.avg_score >= 8).length} models scored ≥8.0
                </p>
                <p>
                  • Total evaluations: {leaderboard.length} models × {totalTests} tests
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
