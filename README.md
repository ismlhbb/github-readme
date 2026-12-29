# github-readme

Cloudflare Pages Worker replacement for the self-hosted `github-readme-stats` service.

## Endpoints

- `/api?username=ismlhbb&show_icons=true&theme=nightowl`
- `/api/top-langs/?username=ismlhbb&layout=compact&count_private=true&theme=nightowl&hide=html,less&langs_count=8`
- `/api/pin?username=ismlhbb&repo=ismlhbb.xyz`

Optional secret: `GITHUB_TOKEN` for higher GitHub API rate limits and private contribution counts.

## Build and deploy

```bash
npm run build
npx wrangler pages deploy dist --project-name github-readme
```
