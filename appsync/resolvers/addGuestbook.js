// 길이를 서버에서 다시 검사하고, id·created_at은 서버가 만든다 (클라이언트 값 신뢰 안 함)
import { util } from '@aws-appsync/utils';

export function request(ctx) {
  const name = ctx.args.name.trim();
  const message = ctx.args.message.trim();
  if (name.length < 1 || name.length > 20) util.error('이름은 1~20자로 입력해 주세요.', 'ValidationError');
  if (message.length < 1 || message.length > 200) util.error('메시지는 1~200자로 입력해 주세요.', 'ValidationError');

  const id = util.autoId();
  const created_at = util.time.nowISO8601(); // UTC ISO 8601 → 문자열 정렬 = 시간순
  return {
    operation: 'PutItem',
    key: util.dynamodb.toMapValues({ board: 'GUESTBOOK', sk: `${created_at}#${id}` }),
    attributeValues: util.dynamodb.toMapValues({ id, name, message, created_at }),
    condition: { expression: 'attribute_not_exists(sk)' },
  };
}

export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
