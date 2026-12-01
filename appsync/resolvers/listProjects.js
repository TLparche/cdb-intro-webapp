// Projects 테이블 Scan (항목 10개 미만). 순서는 화면에서 sort_order로 정렬.
import { util } from '@aws-appsync/utils';

export function request() {
  return { operation: 'Scan', limit: 50 };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result.items;
}
