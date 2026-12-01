# LOCKCEPTed

빌드 없이 S3 + CloudFront로 배포하는 vanilla HTML/CSS/JavaScript 포트폴리오입니다.
Node.js, 패키지 설치, 프런트엔드 빌드가 필요하지 않습니다.

## 구조

- `public/index.html`: 소개, 프로젝트, 게임, 소셜 링크
- `public/styles.css`: 반응형 레이아웃 및 모션 접근성
- `public/main.js`: 등장 효과와 스크롤 회전
- `public/`: 이미지, 파비콘, 404 페이지
- `scripts/deploy.sh`: S3 업로드 및 CloudFront 캐시 무효화
- `.github/workflows/deploy.yml`: 브랜치별 자동 배포

## 로컬 확인

```sh
python3 -m http.server 4173 --directory public
```

http://localhost:4173 에서 확인합니다. JavaScript 없이도 콘텐츠와 링크를 사용할 수 있습니다.

## 자동 배포

| push 브랜치 | 사이트 / S3 버킷 | CloudFront 배포 ID |
| --- | --- | --- |
| `main` | `lockcept.kr` | `EF0AP78I5OSFJ` |
| `deploy-stg` | `stg.lockcept.kr` | `E2MVUQN5MC6M6X` |

각 브랜치에 이 워크플로와 정적 사이트 파일이 포함되어 있어야 합니다.
모든 push에 GitHub Actions가 실행되며, 별도의 빌드 없이 `public/` 내용을 버킷 루트로 업로드합니다.
동일 환경의 배포는 동시에 실행되지 않으며, 진행 중 배포를 중단하지 않습니다.

GitHub 저장소 Settings → Secrets and variables → Actions에 기존 Secrets를 사용합니다:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

자격 증명에는 두 대상 버킷의 파일 업로드 권한과 두 CloudFront 배포의
`cloudfront:CreateInvalidation`, `cloudfront:GetInvalidation` 권한이 필요합니다.
GitHub 제공 Actions 내부 런타임을 제외하면 사이트 설치·빌드용 Node 단계는 없습니다.

배포는 이미지/CSS/JS 등 자산을 먼저 올리고 `index.html`을 마지막에 올립니다.
파일 이름이 고정되어 있으므로 재검증 캐시 정책을 적용하고 CloudFront의 `/*` 캐시를 무효화합니다.
무효화 완료까지 기다린 후 배포 성공으로 처리합니다.
캐시된 이전 페이지를 위해 버킷의 기존 파일은 자동 삭제하지 않습니다.

## 수동 배포

AWS CLI 및 대상 계정의 자격 증명이 설정된 환경에서:

```sh
bash scripts/deploy.sh stg
bash scripts/deploy.sh prod
```

특정 AWS 프로필을 사용하려면 `AWS_PROFILE=프로필명 bash scripts/deploy.sh stg`처럼 실행합니다.

## 기존 인프라

Route 53, 도메인, S3 접근 정책, CloudFront 원본과 인증서는 기존 구성을 유지합니다.
CloudFront 기본 루트 객체는 `index.html`이어야 합니다.
`404.html` 업로드만으로 오류 응답 설정이 변경되지는 않습니다. 필요하면 기존 CloudFront/S3 오류 응답을 별도로 설정하세요.
이전 React SPA용 403/404 → index.html(200) 처리가 있다면 정적 사이트에 맞게 확인하세요.
