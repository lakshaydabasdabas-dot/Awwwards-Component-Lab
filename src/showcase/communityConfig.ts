export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/lakshay2078';
export const GITHUB_REPO_URL = 'https://github.com/lakshaydabasdabas-dot/Awwwards-Component-Lab';
export const SITE_URL = 'https://awwwards.buildaios.dev';
export const IDEAS_API_URL = '/api/ideas';

export const COMMUNITY_IDEAS_KEY = 'acl_community_ideas_v1';

export interface CommunityIdea {
  id: string;
  title: string;
  mode: 'cursor' | 'scroll' | 'both';
  category: string;
  concept: string;
  code?: string;
  author: string;
  createdAt: string;
}
