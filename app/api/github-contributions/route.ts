import { NextRequest, NextResponse } from "next/server";

const USERNAME = process.env.GITHUB_USERNAME || "Adlianto";
const VALID_YEARS = new Set(["last", "2026", "2025", "2024"]);

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface LanguageStat {
  name: string;
  percentage: number;
  color: string;
  framework?: string;
}

export interface ContributionsPayload {
  username: string;
  year: string;
  total: number;
  longestStreak: number;
  currentStreak: number;
  bestDay: { date: string; count: number } | null;
  days: ContributionDay[];
  languages: LanguageStat[];
  source: "graphql" | "public-api";
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178C6",
  PHP: "#6E7BB3",
  JavaScript: "#F1E05A",
  HTML: "#E34C26",
  CSS: "#7C5CFF",
  Rust: "#DEA584",
  Python: "#3572A5",
  Go: "#00ADD8",
  Blade: "#F7523F",
  "C++": "#F34B7D",
  Shell: "#89E051",
};

const LANG_FRAMEWORK_HINT: Record<string, string> = {
  TypeScript: "Next.js / React",
  PHP: "Laravel",
  Blade: "Laravel",
};

const CACHE_SECONDS = 300; // 5 minutes for near-realtime updates

function formatTopLanguages(
  weights: Map<string, number>,
  colorOverrides?: Map<string, string>
): LanguageStat[] {
  const sorted = Array.from(weights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const totalWeight = sorted.reduce((acc, [, w]) => acc + w, 0);
  if (totalWeight <= 0) return [];

  return sorted.map(([name, w]) => ({
    name,
    percentage: Number(((w / totalWeight) * 100).toFixed(1)),
    color: LANG_COLORS[name] || colorOverrides?.get(name) || "#8B949E",
    framework: LANG_FRAMEWORK_HINT[name],
  }));
}

async function fetchTopLanguagesFallback(token?: string): Promise<LanguageStat[]> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "portfolio-adlianto",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(
        USERNAME
      )}/repos?per_page=100&type=owner&sort=updated`,
      {
        headers,
        next: { revalidate: CACHE_SECONDS },
      }
    );

    if (!res.ok) return [];

    const repos = (await res.json()) as Array<{
      fork?: boolean;
      language?: string | null;
      size?: number;
    }>;

    const weights = new Map<string, number>();
    for (const repo of repos) {
      if (repo.fork || !repo.language) continue;
      const lang = repo.language === "Blade" ? "PHP" : repo.language;
      // Dampen raw repo disk size (sqrt) so 1 asset-heavy repo cannot skew percentages to 90%+
      const weight = Math.sqrt(Math.max(10, Number(repo.size) || 10));
      weights.set(lang, (weights.get(lang) || 0) + weight);
    }

    return formatTopLanguages(weights);
  } catch {
    return [];
  }
}

function levelFromCount(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  const ratio = count / Math.max(maxCount, 4);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function computeStats(days: ContributionDay[]) {
  let total = 0;
  let longestStreak = 0;
  let running = 0;
  let bestDay: { date: string; count: number } | null = null;

  for (const d of days) {
    total += d.count;
    if (d.count > 0) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
      if (!bestDay || d.count > bestDay.count) {
        bestDay = { date: d.date, count: d.count };
      }
    } else {
      running = 0;
    }
  }

  // Current streak counting backwards from the most recent non-future day
  const todayIso = new Date().toISOString().slice(0, 10);
  let currentStreak = 0;
  let started = false;
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.date > todayIso) continue;
    if (!started && d.count === 0) {
      // Allow today to have 0 commits if yesterday had commits
      if (d.date === todayIso) {
        started = true;
        continue;
      }
      break;
    }
    started = true;
    if (d.count > 0) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  return { total, longestStreak, currentStreak, bestDay };
}

async function fetchFromGraphQL(
  year: string,
  token: string
): Promise<ContributionsPayload> {
  const now = new Date();
  let from: string;
  let to: string;

  if (year === "last") {
    const past = new Date(now);
    past.setFullYear(past.getFullYear() - 1);
    from = past.toISOString();
    to = now.toISOString();
  } else {
    from = `${year}-01-01T00:00:00Z`;
    to = `${year}-12-31T23:59:59Z`;
  }

  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "portfolio-adlianto",
    },
    body: JSON.stringify({
      query,
      variables: { login: USERNAME, from, to },
    }),
    next: { revalidate: CACHE_SECONDS },
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status}`);
  }

  const json = await res.json();
  const weeks =
    json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? [];

  const rawDays: { date: string; count: number }[] = [];
  let maxCount = 0;
  for (const w of weeks) {
    for (const d of w.contributionDays ?? []) {
      const count = Number(d.contributionCount) || 0;
      if (count > maxCount) maxCount = count;
      rawDays.push({ date: d.date, count });
    }
  }

  const days: ContributionDay[] = rawDays.map((d) => ({
    date: d.date,
    count: d.count,
    level: levelFromCount(d.count, maxCount),
  }));

  // Aggregate accurate Linguist code byte counts across all non-fork owned repos (same as github-readme-stats)
  const langWeights = new Map<string, number>();
  const langColors = new Map<string, string>();
  const repoNodes = json?.data?.user?.repositories?.nodes ?? [];
  for (const repo of repoNodes) {
    for (const edge of repo?.languages?.edges ?? []) {
      const rawName = edge?.node?.name as string | undefined;
      const bytes = Number(edge?.size) || 0;
      if (!rawName || bytes <= 0) continue;
      const name = rawName === "Blade" ? "PHP" : rawName;
      langWeights.set(name, (langWeights.get(name) || 0) + bytes);
      if (edge?.node?.color && !langColors.has(name)) {
        langColors.set(name, edge.node.color as string);
      }
    }
  }

  const stats = computeStats(days);

  return {
    username: USERNAME,
    year,
    ...stats,
    days,
    languages: formatTopLanguages(langWeights, langColors),
    source: "graphql",
  };
}

async function fetchFromPublicApi(year: string): Promise<ContributionsPayload> {
  const url = `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(
    USERNAME
  )}?y=${encodeURIComponent(year)}`;

  const res = await fetch(url, {
    next: { revalidate: CACHE_SECONDS },
  });

  if (!res.ok) {
    throw new Error(`Public GitHub API error: ${res.status}`);
  }

  const json = (await res.json()) as {
    contributions?: Array<{
      date: string;
      count: number;
      level: 0 | 1 | 2 | 3 | 4;
    }>;
  };

  const days: ContributionDay[] = (json.contributions ?? []).map((item) => ({
    date: item.date,
    count: Number(item.count) || 0,
    level: (Math.min(4, Math.max(0, Number(item.level) || 0)) as
      | 0
      | 1
      | 2
      | 3
      | 4),
  }));

  const stats = computeStats(days);

  return {
    username: USERNAME,
    year,
    ...stats,
    days,
    languages: [],
    source: "public-api",
  };
}

export async function GET(request: NextRequest) {
  const requestedYear = request.nextUrl.searchParams.get("year") || "last";
  const year = VALID_YEARS.has(requestedYear) ? requestedYear : "last";
  const token = process.env.GITHUB_TOKEN;

  try {
    if (token) {
      const payload = await fetchFromGraphQL(year, token);
      if (payload.languages.length === 0) {
        payload.languages = await fetchTopLanguagesFallback(token);
      }
      return NextResponse.json(payload, {
        headers: {
          "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=600`,
        },
      });
    }

    const [payload, languages] = await Promise.all([
      fetchFromPublicApi(year),
      fetchTopLanguagesFallback(),
    ]);

    payload.languages = languages;

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=600`,
      },
    });
  } catch (error) {
    // If GraphQL failed, fall back to public API automatically
    if (token) {
      try {
        const [fallback, languages] = await Promise.all([
          fetchFromPublicApi(year),
          fetchTopLanguagesFallback(token),
        ]);
        fallback.languages = languages;
        return NextResponse.json(fallback, {
          headers: {
            "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=600`,
          },
        });
      } catch {
        // Fall through to error response
      }
    }

    return NextResponse.json(
      {
        error: "Unable to load GitHub contributions",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 }
    );
  }
}
