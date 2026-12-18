import { status } from 'elysia'
import { Prisma } from '../../generated/prisma/client'
import { prisma } from '../../prisma'
import { buildPageMeta, parsePagination } from '../../lib/pagination'
import type { ContestListQuery } from './model'
import { INITIAL_RATING, isRatedContest, loadPreviousRatings } from '../../contest/ratingState'

function contestOrderBy(order: string | undefined): Prisma.ContestOrderByWithRelationInput[] {
  if (order === 'qualities-desc') return [{ qualities: 'desc' }, { id: 'desc' }]
  if (order === 'qualities-asc') return [{ qualities: 'asc' }, { id: 'asc' }]
  if (order == 'asc')  return [{ startTime: 'asc' }, { id: 'asc' }]
  return [{ startTime: 'desc' }, { id: 'desc' }]
}

function normalizeScores(scores: Prisma.JsonValue): Record<string, number> {
  if (!scores || typeof scores !== 'object' || Array.isArray(scores)) return {}

  const result: Record<string, number> = {}
  for (const [problemId, value] of Object.entries(scores as Record<string, unknown>)) {
    const numeric = typeof value === 'number' ? value : Number(value)
    result[problemId] = Number.isFinite(numeric) ? numeric : 0
  }
  return result
}

export abstract class ContestService {
  static async list(query: ContestListQuery) {
    const { page, pageSize, skip } = parsePagination(query.page, query.pageSize)
    const orderBy = contestOrderBy(query.order)
    const [total, rows] = await prisma.$transaction([
      prisma.contest.count(),
      prisma.contest.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          startTime: true,
          endTime: true,
          qualities: true,
          type: true,
          _count: { select: { votes: true } },
        },
        orderBy,
        skip,
        take: pageSize,
      }),
    ])
    const items = rows.map(({ _count, ...contest }) => ({
      ...contest,
      ratingCount: _count.votes,
    }))
    return {
      success: true as const,
      data: {
        items,
        ...buildPageMeta(total, page, pageSize),
      },
    }
  }

  static async getById(id: number) {
    const row = await prisma.contest.findUnique({
      where: { id },
      include: { _count: { select: { votes: true } } },
    })
    if (!row) {
      return status(404, { success: false as const, message: 'Contest not found' })
    }
    const { _count, ...contest } = row
    return status(200, {
      success: true as const,
      data: { ...contest, ratingCount: _count.votes },
    })
  }

  static async getProblems(id: number) {
    const contest = await prisma.contest.findUnique({
      where: { id },
      select: {
        id: true,
        problems: {
          select: {
            point: true,
            order: true,
            problem: {
              select: {
                id: true,
                name: true,
                description: true,
                qualities: true,
                _count: { select: { votes: true } },
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!contest) {
      return status(404, { success: false as const, message: 'Contest not found' })
    }

    return {
      success: true as const,
      data: contest.problems.map((item) => ({
        id: item.problem.id,
        name: item.problem.name,
        description: item.problem.description,
        qualities: item.problem.qualities,
        ratingCount: item.problem._count.votes,
        point: item.point,
        order: item.order,
      })),
    }
  }

  static async getRanklist(id: number) {
    const contest = await prisma.contest.findUnique({
      where: { id },
      select: {
        id: true,
        type: true,
        participants: {
          select: {
            id: true,
            userId: true,
            contestId: true,
            rank: true,
            totalScore: true,
            preContestRating: true,
            postContestRating: true,
            scores: true,
            user: {
              select: {
                id: true,
                nickname: true,
                realname: true,
                xsyusername: true,
              },
            },
          },
          orderBy: [
            { totalScore: 'desc' },
            { rank: 'asc' },
            { userId: 'asc' },
          ],
        },
      },
    })

    if (!contest) {
      return status(404, { success: false as const, message: 'Contest not found' })
    }

    const previousRatings = isRatedContest(contest.type) ? null
      : await loadPreviousRatings(id, contest.participants.map((item) => item.userId))

    return {
      success: true as const,
      data: contest.participants.map((item) => ({
        ...item,
        ...(previousRatings ? {
          preContestRating: previousRatings.get(item.userId) ?? INITIAL_RATING,
          postContestRating: previousRatings.get(item.userId) ?? INITIAL_RATING,
        } : {}),
        scores: normalizeScores(item.scores),
      })),
    }
  }
}
