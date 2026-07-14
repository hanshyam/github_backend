// const axios = require('axios');
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const GITHUB_API_BASE = 'https://api.github.com';

const githubClient = axios.create({
  baseURL: GITHUB_API_BASE,
  headers: {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(process.env.GITHUB_TOKEN
      ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
      : {}),
  },
  timeout: 10000,
});

class GitHubNotFoundError extends Error {
  constructor(username) {
    super(`GitHub user "${username}" not found`);
    this.name = 'GitHubNotFoundError';
    this.statusCode = 404;
  }
}

class GitHubRateLimitError extends Error {
  constructor() {
    super('GitHub API rate limit exceeded. Try again later or set GITHUB_TOKEN in .env');
    this.name = 'GitHubRateLimitError';
    this.statusCode = 429;
  }
}

/**
 * Fetch the raw public profile for a GitHub username.
 */
async function fetchUserProfile(username) {
  try {
    const { data } = await githubClient.get(`/users/${username}`);
    return data;
  } catch (err) {
    if (err.response?.status === 404) throw new GitHubNotFoundError(username);
    if (err.response?.status === 403) throw new GitHubRateLimitError();
    throw err;
  }
}

/**
 * Fetch all public repos for a user (paginated, up to 300 repos / 3 pages)
 * to compute derived insights like total stars, languages, etc.
 */
async function fetchUserRepos(username) {
  const repos = [];
  let page = 1;
  const perPage = 100;
  const maxPages = 3; // cap to avoid huge accounts causing long requests

  while (page <= maxPages) {
    try {
      const { data } = await githubClient.get(`/users/${username}/repos`, {
        params: { per_page: perPage, page, sort: 'updated' },
      });
      repos.push(...data);
      if (data.length < perPage) break; // no more pages
      page += 1;
    } catch (err) {
      if (err.response?.status === 403) throw new GitHubRateLimitError();
      throw err;
    }
  }
  return repos;
}

/**
 * Combines profile + repo data into a single "insights" object
 * that maps directly onto our `profiles` table.
 */
async function analyzeUser(username) {
  const profile = await fetchUserProfile(username);
  const repos = await fetchUserRepos(username);

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  // Language frequency (by repo count)
  const languageCounts = {};
  repos.forEach((r) => {
    if (r.language) {
      languageCounts[r.language] = (languageCounts[r.language] || 0) + 1;
    }
  });
  const topLanguages = Object.entries(languageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language, count]) => ({ language, count }));
  const mostUsedLanguage = topLanguages[0]?.language || null;

  // Most starred repo
  let mostStarredRepo = null;
  let mostStarredRepoStars = 0;
  repos.forEach((r) => {
    if ((r.stargazers_count || 0) > mostStarredRepoStars) {
      mostStarredRepoStars = r.stargazers_count;
      mostStarredRepo = r.name;
    }
  });

  const createdAt = new Date(profile.created_at);
  const accountAgeDays = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
  const accountAgeYears = +(accountAgeDays / 365.25).toFixed(2);

  const followerFollowingRatio = profile.following > 0
    ? +(profile.followers / profile.following).toFixed(2)
    : profile.followers;

  // A simple composite "activity score": rewards repos, stars, and followers,
  // normalized a bit by account age so long-dormant accounts don't dominate.
  const activityScore = +(
    (profile.public_repos * 2 + totalStars * 1.5 + profile.followers * 1) /
    Math.max(accountAgeYears, 0.5)
  ).toFixed(2);

  return {
    github_id: profile.id,
    username: profile.login,
    name: profile.name,
    avatar_url: profile.avatar_url,
    bio: profile.bio,
    company: profile.company,
    location: profile.location,
    blog: profile.blog,
    email: profile.email,
    twitter_username: profile.twitter_username,
    html_url: profile.html_url,

    public_repos: profile.public_repos,
    public_gists: profile.public_gists,
    followers: profile.followers,
    following: profile.following,

    follower_following_ratio: followerFollowingRatio,
    account_age_days: accountAgeDays,
    account_age_years: accountAgeYears,
    total_stars: totalStars,
    total_forks: totalForks,
    most_used_language: mostUsedLanguage,
    top_languages: JSON.stringify(topLanguages),
    most_starred_repo: mostStarredRepo,
    most_starred_repo_stars: mostStarredRepoStars,
    activity_score: activityScore,

    github_created_at: profile.created_at ? new Date(profile.created_at) : null,
    github_updated_at: profile.updated_at ? new Date(profile.updated_at) : null,
  };
}

 const githubService = {
  analyzeUser,
  fetchUserProfile,
  fetchUserRepos,
};



  export {githubService, analyzeUser, fetchUserProfile, fetchUserRepos, GitHubNotFoundError, GitHubRateLimitError};
