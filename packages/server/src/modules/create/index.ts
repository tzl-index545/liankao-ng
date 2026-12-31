import { Elysia, status } from 'elysia'
import { authGuard } from '../../plugins/auth-guard'
import {
  calculateRatingBody,
  crawlContestBody,
  createContestBody,
  createContestErrorResponse,
  createContestSuccessResponse,
  toggleContestRatedBody,
  toggleContestRatedResponse,
} from './model'
import { CreateService } from './service'

export const create = new Elysia({
  prefix: '/create',
  detail: {
    security: [{ bearerAuth: [] }],
    tags: ['create'],
    description: '需 Bearer JWT（Authorization: Bearer <token>）。',
  },
})
  .use(authGuard)
  .post('/contest', ({ body, user }) => {
    if (!user) {
      return status(403, { success: false as const, message: 'Unauthorized' })
    }
    return CreateService.createContest(user.id, body.package.contestId, body.package.phpSessionId)
  }, {
    body: createContestBody,
    response: {
      200: createContestSuccessResponse,
      400: createContestErrorResponse,
      403: createContestErrorResponse,
      500: createContestErrorResponse,
    },
    detail: {
      summary: '创建比赛并重算 rating',
      description: '仅管理员可调用（由 ADMIN_NICKNAMES 控制）。传入 package.contestId 和 package.phpSessionId，使用本次请求提供的 PHPSESSID 抓取比赛、完整题面和榜单，顺便补抓数据库中缺失的旧题面，并自动重算 rating；抓取结果校验失败时不会写入比赛。',
    },
  })
  .post('/contest/crawl', ({ body, user }) => {
    if (!user) {
      return status(403, { success: false as const, message: 'Unauthorized' })
    }
    return CreateService.crawlContest(user.id, body.package.contestId, body.package.phpSessionId)
  }, {
    body: crawlContestBody,
    response: {
      200: createContestSuccessResponse,
      400: createContestErrorResponse,
      403: createContestErrorResponse,
      500: createContestErrorResponse,
    },
    detail: {
      summary: '抓取比赛',
      description: '登录用户可抓取无榜比赛，已有参赛记录时仅管理员可重抓。传入 package.contestId 和 package.phpSessionId，使用本次请求提供的 PHPSESSID 抓取比赛、完整题面和榜单；已有比赛会原位刷新，并顺便补抓数据库中缺失的旧题面。',
    },
  })
  .post('/contest/rating', ({ body, user }) => {
    if (!user) {
      return status(403, { success: false as const, message: 'Unauthorized' })
    }
    return CreateService.calculateRating(user.id, body.package.contestId)
  }, {
    body: calculateRatingBody,
    response: {
      200: createContestSuccessResponse,
      400: createContestErrorResponse,
      403: createContestErrorResponse,
      500: createContestErrorResponse,
    },
    detail: {
      summary: '重算 rating',
      description: '仅管理员可调用（由 ADMIN_NICKNAMES 控制）。传入 package.contestId，从该比赛开始重算 rating。',
    },
  })
  .post('/contest/rated', ({ body, user }) => {
    if (!user) {
      return status(403, { success: false as const })
    }
    return CreateService.toggleContestRated(user.id, body.package.contestId)
  }, {
    body: toggleContestRatedBody,
    response: {
      200: toggleContestRatedResponse,
      403: toggleContestRatedResponse,
      404: toggleContestRatedResponse,
      500: toggleContestRatedResponse,
    },
    detail: {
      summary: '切换比赛 rated 状态',
      description: '仅管理员可调用（由 ADMIN_NICKNAMES 控制）。传入 package.contestId，将比赛 type 更新为 type ^ 1，不自动重算 rating。',
    },
  })
