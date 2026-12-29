const CACHE_TTL = 7200;
const THEME = {
  bg: '#011627',
  border: '#e4e2e2',
  header: '#c792ea',
  text: '#7fdbca',
  icon: '#ffeb95',
};

const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  CSS: '#663399',
  HTML: '#e34c26',
  SCSS: '#c6538c',
  Sass: '#a53b70',
  PHP: '#4F5D95',
  Blade: '#f7523f',
  Python: '#3572A5',
  Astro: '#ff5a03',
  Rust: '#dea584',
  Java: '#b07219',
  Go: '#00ADD8',
  Shell: '#89e051',
  Dockerfile: '#384d54',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  MDX: '#fcb32c',
  JSON: '#292929',
  C: '#555555',
  'C++': '#f34b7d',
};

const escapeXml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const compactNumber = (value) => {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
};

const ghHeaders = (env, extra = {}) => {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'github-readme-cloudflare-worker',
    ...extra,
  };
  if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  return headers;
};

const ghJson = async (url, env, extraHeaders = {}) => {
  const res = await fetch(url, { headers: ghHeaders(env, extraHeaders) });
  if (!res.ok) return null;
  return res.json().catch(() => null);
};

const svgResponse = (svg, status = 200, cache = true) =>
  new Response(svg, {
    status,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': cache ? `public, max-age=${CACHE_TTL}, s-maxage=${CACHE_TTL}` : 'no-cache, no-store, must-revalidate',
    },
  });

const errorSvg = (message) => svgResponse(
  `<svg width="467" height="195" viewBox="0 0 467 195" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="0.5" y="0.5" width="466" height="194" rx="4.5" fill="${THEME.bg}" stroke="${THEME.border}" stroke-opacity="0.4"/>
  <text x="25" y="55" font-family="Segoe UI, Ubuntu, sans-serif" font-size="16" font-weight="600" fill="${THEME.header}">Something went wrong!</text>
  <text x="25" y="80" font-family="Segoe UI, Ubuntu, sans-serif" font-size="12" fill="${THEME.text}">${escapeXml(message)}</text>
</svg>`,
  200,
  false,
);

const rankFor = ({ stars, commits, prs, issues, followers }) => {
  const score = stars * 2 + Math.min(commits, 2000) / 100 + prs * 1.5 + issues + followers * 0.5;
  if (score >= 200) return 'S';
  if (score >= 120) return 'A';
  if (score >= 60) return 'B';
  if (score >= 25) return 'C';
  return 'D';
};

const statRow = (label, value, y, showIcons) => `
  ${showIcons ? `<text x="25" y="${y}" font-size="14" fill="${THEME.icon}" font-family="Segoe UI, Ubuntu, sans-serif">✦</text>` : ''}
  <text x="${showIcons ? 45 : 25}" y="${y}" font-family="Segoe UI, Ubuntu, sans-serif" font-size="13" font-weight="600" fill="${THEME.text}">${escapeXml(label)}:</text>
  <text x="${showIcons ? 205 : 185}" y="${y}" font-family="Segoe UI, Ubuntu, sans-serif" font-size="13" font-weight="700" fill="${THEME.text}">${escapeXml(String(value))}</text>
`;

const renderStats = (user, data, showIcons) => {
  const rows = [
    ['Total Stars Earned', compactNumber(data.stars)],
    ['Total Commits', data.commits == null ? '—' : compactNumber(data.commits)],
    ['Total PRs', data.prs == null ? '—' : compactNumber(data.prs)],
    ['Total Issues', data.issues == null ? '—' : compactNumber(data.issues)],
    ['Followers', compactNumber(user.followers)],
  ];
  const rank = rankFor({
    stars: data.stars,
    commits: data.commits || 0,
    prs: data.prs || 0,
    issues: data.issues || 0,
    followers: user.followers || 0,
  });
  const name = user.name || user.login;
  return svgResponse(`<svg width="467" height="195" viewBox="0 0 467 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="descId">
  <title id="titleId">${escapeXml(name)}'s GitHub Stats, Rank: ${rank}</title>
  <desc id="descId">${rows.map(([label, value]) => `${label}: ${value}`).join(', ')}</desc>
  <rect x="0.5" y="0.5" width="466" height="194" rx="4.5" fill="${THEME.bg}" stroke="${THEME.border}" stroke-opacity="0.4"/>
  <text x="25" y="35" font-family="Segoe UI, Ubuntu, sans-serif" font-size="18" font-weight="600" fill="${THEME.header}">${escapeXml(name)}'s GitHub Stats</text>
  <circle cx="425" cy="35" r="25" fill="none" stroke="${THEME.text}" stroke-width="2" stroke-opacity="0.5"/>
  <text x="425" y="35" text-anchor="middle" dominant-baseline="central" alignment-baseline="central" font-family="Segoe UI, Ubuntu, sans-serif" font-size="16" font-weight="700" fill="${THEME.text}">${rank}</text>
  ${rows.map(([label, value], index) => statRow(label, value, 75 + index * 25, showIcons)).join('')}
</svg>`);
};

const renderTopLangs = (langs) => {
  const rows = langs.slice(0, 8);
  const height = 58 + rows.length * 24 + 10;
  return svgResponse(`<svg width="300" height="${height}" viewBox="0 0 300 ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect x="0.5" y="0.5" width="299" height="${height - 1}" rx="4.5" fill="${THEME.bg}" stroke="${THEME.border}" stroke-opacity="0.4"/>
  <text x="25" y="35" font-family="Segoe UI, Ubuntu, sans-serif" font-size="15.5" font-weight="600" fill="${THEME.header}">Most Used Languages</text>
  ${rows.map((row, index) => {
    const y = 64 + index * 24;
    const color = LANG_COLORS[row.name] || '#7fdbca';
    return `
      <text x="25" y="${y}" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" font-weight="600" fill="${THEME.text}">${escapeXml(row.name)}</text>
      <text x="275" y="${y}" text-anchor="end" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" font-weight="600" fill="${THEME.text}">${row.percent.toFixed(2)}%</text>
      <rect x="25" y="${y + 6}" width="250" height="4" rx="2" fill="#1f3b52"/>
      <rect x="25" y="${y + 6}" width="${Math.max(2, (row.percent / 100) * 250).toFixed(2)}" height="4" rx="2" fill="${color}"/>
    `;
  }).join('')}
</svg>`);
};

const renderPin = (repo) => {
  const language = repo.language || 'Unknown';
  const color = LANG_COLORS[language] || '#7fdbca';
  const description = (repo.description || '').slice(0, 90);
  return svgResponse(`<svg width="467" height="120" viewBox="0 0 467 120" fill="none" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect x="0.5" y="0.5" width="466" height="119" rx="4.5" fill="${THEME.bg}" stroke="${THEME.border}" stroke-opacity="0.4"/>
  <text x="25" y="30" font-family="Segoe UI, Ubuntu, sans-serif" font-size="15" font-weight="700" fill="${THEME.header}">${escapeXml(repo.full_name)}</text>
  <text x="25" y="50" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" fill="${THEME.text}">${escapeXml(description)}</text>
  <text x="25" y="82" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" fill="${THEME.text}">★ ${compactNumber(repo.stargazers_count)}</text>
  <text x="85" y="82" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" fill="${THEME.text}">⑂ ${compactNumber(repo.forks_count)}</text>
  <circle cx="160" cy="78" r="5" fill="${color}"/>
  <text x="172" y="82" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11" fill="${THEME.text}">${escapeXml(language)}</text>
</svg>`);
};

const sortLanguages = (repos, hideSet, limit) => {
  const totals = new Map();
  for (const repo of repos) {
    if (repo.fork || !repo.language || hideSet.has(repo.language.toLowerCase())) continue;
    totals.set(repo.language, (totals.get(repo.language) || 0) + Math.max(repo.size || 1, 1));
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, 0) || 1;
  return [...totals.entries()]
    .map(([name, value]) => ({ name, percent: (value / sum) * 100 }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, limit);
};

const cacheKeyFor = (request) => {
  const url = new URL(request.url);
  url.pathname = url.pathname.toLowerCase();
  return new Request(url.toString(), { method: 'GET' });
};

const handle = async (request, env) => {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const username = (url.searchParams.get('username') || '').replace(/[^A-Za-z0-9-]/g, '');
  if (!username) return errorSvg('Expected a username query parameter');

  const user = await ghJson(`https://api.github.com/users/${username}`, env);
  if (!user) return errorSvg('User not found or GitHub API rate limited');

  const repos = (await ghJson(`https://api.github.com/users/${username}/repos?per_page=100&type=owner&sort=updated`, env)) || [];
  const stars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);

  if (path === '/api/top-langs') {
    const hide = new Set((url.searchParams.get('hide') || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean));
    const limit = Math.min(10, Math.max(1, Number.parseInt(url.searchParams.get('langs_count') || '8', 10) || 8));
    return renderTopLangs(sortLanguages(repos, hide, limit));
  }

  if (path === '/api/pin') {
    const repoName = (url.searchParams.get('repo') || '').replace(/[^A-Za-z0-9._-]/g, '');
    if (!repoName) return errorSvg('Expected a repo query parameter');
    const repo = await ghJson(`https://api.github.com/repos/${username}/${repoName}`, env);
    if (!repo) return errorSvg('User Repository Not found');
    return renderPin(repo);
  }

  if (path === '/api') {
    const year = new Date().getUTCFullYear();
    const [commitSearch, prSearch, issueSearch] = await Promise.allSettled([
      ghJson(
        `https://api.github.com/search/commits?q=${encodeURIComponent(`author:${username} committer-date:>=${year}-01-01`)}&per_page=1`,
        env,
        { Accept: 'application/vnd.github.cloak-preview+json' },
      ),
      ghJson(
        `https://api.github.com/search/issues?q=${encodeURIComponent(`author:${username} type:pr`)}&per_page=1`,
        env,
      ),
      ghJson(
        `https://api.github.com/search/issues?q=${encodeURIComponent(`author:${username} type:issue`)}&per_page=1`,
        env,
      ),
    ]);
    const valueOf = (result) => (result.status === 'fulfilled' && result.value ? result.value.total_count : null);
    return renderStats(
      user,
      {
        stars,
        commits: valueOf(commitSearch),
        prs: valueOf(prSearch),
        issues: valueOf(issueSearch),
      },
      url.searchParams.get('show_icons') === 'true',
    );
  }

  return errorSvg('Not found');
};

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    const url = new URL(request.url);
  if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(
        '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>GitHub Readme Stats</title></head><body><h1>GitHub Readme Stats</h1><p>Use <code>/api?username=ismlhbb</code>, <code>/api/top-langs?username=ismlhbb</code> or <code>/api/pin?username=ismlhbb&amp;repo=...</code>.</p></body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      );
    }
    const cache = caches.default;
    const key = cacheKeyFor(request);
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await handle(request, env);
    if (response.status === 200 && response.headers.get('Cache-Control')?.includes('max-age')) {
      ctx.waitUntil(cache.put(key, response.clone()));
    }
    return response;
  },
};
