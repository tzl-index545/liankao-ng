import { beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test'

const search = mock()
const problemFindMany = mock()
const problemFindUnique = mock()
const problemCount = mock()
const transaction = mock()

mock.module('./search', () => ({
  ProblemSearchService: { search },
}))

mock.module('../../prisma', () => ({
  prisma: {
    problem: {
      findMany: problemFindMany,
      findUnique: problemFindUnique,
      count: problemCount,
    },
    $transaction: transaction,
  },
}))

let ProblemService: typeof import('./service')['ProblemService']

describe('ProblemService list search', () => {
  beforeAll(async () => {
    ({ ProblemService } = await import('./service'))
  })

  beforeEach(() => {
    search.mockReset()
    problemFindMany.mockReset()
    problemFindUnique.mockReset()
    problemCount.mockReset()
    transaction.mockReset()
  })

  it('keeps Meilisearch relevance order while loading current SQLite rows', async () => {
    search.mockResolvedValue({ ids: [2, 1], total: 2 })
    problemFindMany.mockResolvedValue([
      { id: 1, name: '慢', description: '', difficulties: null, qualities: null, _count: { votes: 2 } },
      { id: 2, name: '快', description: '', difficulties: null, qualities: null, _count: { votes: 5 } },
    ])

    const result = await ProblemService.list({ q: '图论', page: 1, pageSize: 20 })

    expect(search).toHaveBeenCalledWith('图论', 1, 20, undefined)
    expect(result).toEqual({
      success: true,
      data: {
        items: [
          { id: 2, name: '快', description: '', difficulties: null, qualities: null, ratingCount: 5 },
          { id: 1, name: '慢', description: '', difficulties: null, qualities: null, ratingCount: 2 },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    })
  })

  it('preserves the existing list path for a whitespace-only query', async () => {
    transaction.mockResolvedValue([0, []])

    const result = await ProblemService.list({ q: '   ', page: 1, pageSize: 20 })

    expect(search).not.toHaveBeenCalled()
    expect(transaction).toHaveBeenCalledTimes(1)
    expect(result).toMatchObject({ success: true, data: { items: [], total: 0 } })
  })

  it('returns how many users rated each problem in the regular list', async () => {
    problemCount.mockResolvedValue(1)
    problemFindMany.mockResolvedValue([
      {
        id: 7,
        name: '带权中位数',
        description: '',
        difficulties: 3.2,
        qualities: 4.1,
        _count: { votes: 12 },
      },
    ])
    transaction.mockImplementation(async ([countQuery, listQuery]) => [
      await countQuery,
      await listQuery,
    ])

    const result = await ProblemService.list({ page: 1, pageSize: 20 })

    expect(problemFindMany).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({
        _count: { select: { votes: true } },
      }),
    }))
    if ('code' in result) throw new Error('expected a successful problem list response')
    expect(result.data.items[0].ratingCount).toBe(12)
  })

  it('returns how many users rated a problem in its detail', async () => {
    problemFindUnique.mockResolvedValue({
      id: 42,
      name: 'A + B',
      description: '求两个数之和',
      difficulties: null,
      qualities: 4.5,
      statementHtml: null,
      statementFetchedAt: null,
      _count: { votes: 18 },
      contests: [
        { contestId: 2446, sourcePid: 0, sourceUrl: 'https://example.com/problem/42' },
      ],
    })

    const result = await ProblemService.getById(42)

    expect(problemFindUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 42 },
      select: expect.objectContaining({
        _count: { select: { votes: true } },
      }),
    }))
    expect(result).toEqual({
      success: true,
      data: {
        id: 42,
        name: 'A + B',
        description: '求两个数之和',
        difficulties: null,
        qualities: 4.5,
        statementHtml: null,
        statementFetchedAt: null,
        ratingCount: 18,
        contestIds: [2446],
        sources: [
          { contestId: 2446, sourcePid: 0, sourceUrl: 'https://example.com/problem/42' },
        ],
      },
    })
  })

  it('returns an explicit unavailable response when Meilisearch fails', async () => {
    search.mockRejectedValue(new Error('connection refused'))

    const result = await ProblemService.list({ q: '二分', page: 1, pageSize: 20 })

    expect(result).toMatchObject({
      code: 503,
      response: {
        success: false,
        message: 'Problem search is temporarily unavailable',
      },
    })
  })
})
