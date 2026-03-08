import { GITHUB_LATEST_RELEASE_URL } from '@shared/Constants/electron';

export interface GitHubRelease {
  tag_name: string;
  html_url: string;
  assets: Array<{ name: string; browser_download_url: string }>;
}

export const fetchLatestRelease = async (): Promise<GitHubRelease> => {
  const response = await fetch(GITHUB_LATEST_RELEASE_URL);
  if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
  return response.json() as Promise<GitHubRelease>;
};
