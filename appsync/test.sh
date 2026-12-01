#!/bin/sh
# AppSync API 동작 확인: ./appsync/test.sh  (조회 2개 + 검증 실패 + 잘못된 API 키)
URL=https://nr2epo7mwvbkhejlhqvvyodsje.appsync-api.ap-northeast-2.amazonaws.com/graphql
KEY=da2-gz4xvy3bzvhabjfanrbuqapnrm
gql() { # gql <query> [api-key]
  python3 -c 'import json,sys;print(json.dumps({"query":sys.argv[1]}))' "$1" |
  curl -sS -w '  [HTTP %{http_code}]\n' -H "x-api-key: ${2:-$KEY}" -H 'content-type: application/json' --data-binary @- "$URL"
}
echo '$ listProjects';            gql '{ listProjects { project_id title sort_order } }'
echo '$ listGuestbook(limit:3)';  gql '{ listGuestbook(limit: 3) { items { name message created_at } nextToken } }'
echo '$ addGuestbook(name:"   ") → 서버 검증';  gql 'mutation { addGuestbook(name: "   ", message: "x") { id } }'
echo '$ listProjects (잘못된 API 키)'; gql '{ listProjects { project_id } }' da2-invalidkey
