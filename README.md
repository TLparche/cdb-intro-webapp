# cdb-intro-webapp

클라우드데이터베이스기초 자기소개 웹앱. 원페이지(S01 Home · S02 소개 · S03 프로젝트 · S04 연락처 · S05 방명록).

## 아키텍처

방문자 → CloudFront(HTTPS, OAC) → S3(퍼블릭 액세스 차단) · 페이지 JS → AppSync(GraphQL) → DynamoDB

- 1주차: 정적 사이트 + S3/CloudFront 배포
- 2~3주차(MVP): AppSync `listProjects` · `listGuestbook` · `addGuestbook` + DynamoDB 연동

## 백엔드 (`appsync/`)

| 리소스 | 값 |
|---|---|
| DynamoDB `Projects` | PK `project_id` |
| DynamoDB `Guestbook` | PK `board`(항상 `GUESTBOOK`), SK `sk` = `created_at#id` → 최신순 Query |
| AppSync API | `cdb-intro-webapp-api`, API 키 인증(만료 2027-02-28) |
| IAM 역할 | `cdb-intro-appsync-ddb-role` — Projects `Scan`, Guestbook `Query`·`PutItem`만 허용 |

- `schema.graphql`, `resolvers/*.js`(APPSYNC_JS), `iam-*.json`: 콘솔/API에 올린 그대로의 소스
- `./appsync/test.sh`: 조회 · 서버 검증 · 잘못된 API 키(401) 확인

## 로컬 실행

```bash
python3 -m http.server 8712
```

## 배포

```bash
./deploy.sh
```

`deploy.sh`는 S3에 파일을 동기화하고 CloudFront 캐시를 무효화합니다.

- 배포 URL: https://d1n6iyz2a3mw2g.cloudfront.net
- S3 버킷: `cdb-intro-webapp-476512462101` (퍼블릭 액세스 차단, OAC로만 읽기)
