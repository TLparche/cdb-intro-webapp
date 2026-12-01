// board='GUESTBOOK' 한 파티션을 정렬 키(created_at#id) 내림차순으로 Query → 최신순 10개
import { util } from '@aws-appsync/utils';

export function request(ctx) {
  const limit = Math.min(Math.max(ctx.args.limit || 10, 1), 20);
  return {
    operation: 'Query',
    query: {
      expression: 'board = :b',
      expressionValues: util.dynamodb.toMapValues({ ':b': 'GUESTBOOK' }),
    },
    scanIndexForward: false,
    limit,
    nextToken: ctx.args.nextToken,
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return { items: ctx.result.items, nextToken: ctx.result.nextToken };
}
