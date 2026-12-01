import { db } from './db';

/**
 * Advanced search with filters, sorting, and faceting
 * Provides comprehensive search capabilities across all entities
 */

export interface SearchQuery {
  query: string;
  filters?: {
    teamIds?: string[];
    projectIds?: string[];
    statusIds?: string[];
    assigneeIds?: string[];
    creatorIds?: string[];
    labelIds?: string[];
    priorities?: number[];
    hasEstimate?: boolean;
    createdAfter?: Date;
    createdBefore?: Date;
    updatedAfter?: Date;
    updatedBefore?: Date;
  };
  sort?: {
    field: 'relevance' | 'created' | 'updated' | 'priority' | 'estimate';
    order: 'asc' | 'desc';
  };
  pagination?: {
    limit: number;
    offset: number;
  };
}

export interface SearchResult {
  id: string;
  type: 'issue' | 'comment' | 'project' | 'user';
  title: string;
  snippet: string;
  relevance: number;
  metadata: Record<string, unknown>;
  highlights?: {
    field: string;
    fragments: string[];
  }[];
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  facets: {
    teams: Array<{ id: string; name: string; count: number }>;
    projects: Array<{ id: string; name: string; count: number }>;
    statuses: Array<{ id: string; name: string; count: number }>;
    assignees: Array<{ id: string; name: string; count: number }>;
    labels: Array<{ id: string; name: string; count: number }>;
    priorities: Array<{ priority: number; count: number }>;
  };
  suggestions?: string[];
}

/**
 * Perform advanced search with filters and facets
 */
export async function advancedSearch(
  workspaceId: string,
  searchQuery: SearchQuery
): Promise<SearchResponse> {
  const { query, filters, sort, pagination } = searchQuery;

  const whereClause = buildWhereClause(workspaceId, query, filters);
  const orderByClause = buildOrderByClause(sort);

  const [issues, total] = await Promise.all([
    db.issue.findMany({
      where: whereClause,
      include: {
        status: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        team: { select: { id: true, name: true } },
        labels: {
          include: {
            label: { select: { id: true, name: true, color: true } },
          },
        },
      },
      orderBy: orderByClause,
      take: pagination?.limit || 50,
      skip: pagination?.offset || 0,
    }),
    db.issue.count({ where: whereClause }),
  ]);

  const results: SearchResult[] = issues.map(issue => ({
    id: issue.id,
    type: 'issue' as const,
    title: issue.title,
    snippet: truncate(issue.description || '', 200),
    relevance: calculateRelevance(issue, query),
    metadata: {
      status: issue.status.name,
      assignee: issue.assignee?.name,
      project: issue.project?.name,
      team: issue.team.name,
      priority: issue.priority,
      estimate: issue.estimate,
      createdAt: issue.createdAt,
      updatedAt: issue.updatedAt,
    },
    highlights: generateHighlights(issue, query),
  }));

  const facets = await generateFacets(workspaceId, filters);
  const suggestions = generateQuerySuggestions(query);

  return {
    results,
    total,
    facets,
    suggestions,
  };
}

function buildWhereClause(
  workspaceId: string,
  query: string,
  filters?: SearchQuery['filters']
): any {
  const where: any = {
    team: {
      workspaceId,
    },
  };

  if (query) {
    where.OR = [
      { title: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
    ];
  }

  if (filters) {
    if (filters.teamIds && filters.teamIds.length > 0) {
      where.teamId = { in: filters.teamIds };
    }

    if (filters.projectIds && filters.projectIds.length > 0) {
      where.projectId = { in: filters.projectIds };
    }

    if (filters.statusIds && filters.statusIds.length > 0) {
      where.statusId = { in: filters.statusIds };
    }

    if (filters.assigneeIds && filters.assigneeIds.length > 0) {
      where.assigneeId = { in: filters.assigneeIds };
    }

    if (filters.creatorIds && filters.creatorIds.length > 0) {
      where.creatorId = { in: filters.creatorIds };
    }

    if (filters.priorities && filters.priorities.length > 0) {
      where.priority = { in: filters.priorities };
    }

    if (filters.hasEstimate !== undefined) {
      where.estimate = filters.hasEstimate ? { not: null } : null;
    }

    if (filters.createdAfter) {
      where.createdAt = { ...where.createdAt, gte: filters.createdAfter };
    }

    if (filters.createdBefore) {
      where.createdAt = { ...where.createdAt, lte: filters.createdBefore };
    }

    if (filters.updatedAfter) {
      where.updatedAt = { ...where.updatedAt, gte: filters.updatedAfter };
    }

    if (filters.updatedBefore) {
      where.updatedAt = { ...where.updatedAt, lte: filters.updatedBefore };
    }

    if (filters.labelIds && filters.labelIds.length > 0) {
      where.labels = {
        some: {
          labelId: { in: filters.labelIds },
        },
      };
    }
  }

  return where;
}

function buildOrderByClause(sort?: SearchQuery['sort']): any {
  if (!sort) {
    return { updatedAt: 'desc' };
  }

  switch (sort.field) {
    case 'created':
      return { createdAt: sort.order };
    case 'updated':
      return { updatedAt: sort.order };
    case 'priority':
      return { priority: sort.order };
    case 'estimate':
      return { estimate: sort.order };
    default:
      return { updatedAt: 'desc' };
  }
}

function calculateRelevance(issue: any, query: string): number {
  if (!query) return 0;

  let score = 0;

  // Exact title match
  if (issue.title.toLowerCase() === query.toLowerCase()) {
    score += 100;
  }

  // Title contains query
  else if (issue.title.toLowerCase().includes(query.toLowerCase())) {
    score += 50;
  }

  // Description contains query
  if (issue.description && issue.description.toLowerCase().includes(query.toLowerCase())) {
    score += 25;
  }

  // Recency boost
  const ageInDays = (Date.now() - issue.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
  score += Math.max(0, 25 - ageInDays);

  // Priority boost
  score += issue.priority * 5;

  return Math.round(score);
}

function generateHighlights(issue: any, query: string): Array<{
  field: string;
  fragments: string[];
}> {
  if (!query) return [];

  const highlights: Array<{ field: string; fragments: string[] }> = [];

  if (issue.title.toLowerCase().includes(query.toLowerCase())) {
    highlights.push({
      field: 'title',
      fragments: [highlightText(issue.title, query)],
    });
  }

  if (issue.description && issue.description.toLowerCase().includes(query.toLowerCase())) {
    const fragments = extractFragments(issue.description, query, 3);
    highlights.push({
      field: 'description',
      fragments: fragments.map(f => highlightText(f, query)),
    });
  }

  return highlights;
}

function highlightText(text: string, query: string): string {
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function extractFragments(text: string, query: string, count: number): string[] {
  const fragments: string[] = [];
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();

  let startIndex = 0;
  for (let i = 0; i < count; i++) {
    const index = lowerText.indexOf(lowerQuery, startIndex);
    if (index === -1) break;

    const start = Math.max(0, index - 50);
    const end = Math.min(text.length, index + query.length + 50);
    const fragment = (start > 0 ? '...' : '') + text.slice(start, end) + (end < text.length ? '...' : '');

    fragments.push(fragment);
    startIndex = index + query.length;
  }

  return fragments;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length) + '...';
}

async function generateFacets(
  workspaceId: string,
  filters?: SearchQuery['filters']
): Promise<SearchResponse['facets']> {
  const baseWhere = {
    team: { workspaceId },
    ...(filters && buildFilterWhere(filters)),
  };

  const [teams, projects, statuses, assignees, labels, priorities] = await Promise.all([
    generateTeamFacets(baseWhere),
    generateProjectFacets(baseWhere),
    generateStatusFacets(baseWhere),
    generateAssigneeFacets(baseWhere),
    generateLabelFacets(baseWhere),
    generatePriorityFacets(baseWhere),
  ]);

  return {
    teams,
    projects,
    statuses,
    assignees,
    labels,
    priorities,
  };
}

function buildFilterWhere(filters: SearchQuery['filters']): any {
  const where: any = {};

  if (filters?.teamIds && filters.teamIds.length > 0) {
    where.teamId = { in: filters.teamIds };
  }

  if (filters?.projectIds && filters.projectIds.length > 0) {
    where.projectId = { in: filters.projectIds };
  }

  return where;
}

async function generateTeamFacets(baseWhere: any): Promise<Array<{ id: string; name: string; count: number }>> {
  const teams = await db.issue.groupBy({
    by: ['teamId'],
    where: baseWhere,
    _count: true,
  });

  const teamDetails = await db.team.findMany({
    where: { id: { in: teams.map(t => t.teamId) } },
    select: { id: true, name: true },
  });

  return teams.map(team => {
    const detail = teamDetails.find(d => d.id === team.teamId);
    return {
      id: team.teamId,
      name: detail?.name || 'Unknown',
      count: team._count,
    };
  });
}

async function generateProjectFacets(baseWhere: any): Promise<Array<{ id: string; name: string; count: number }>> {
  const projects = await db.issue.groupBy({
    by: ['projectId'],
    where: { ...baseWhere, projectId: { not: null } },
    _count: true,
  });

  const projectDetails = await db.project.findMany({
    where: { id: { in: projects.map(p => p.projectId!).filter(Boolean) } },
    select: { id: true, name: true },
  });

  return projects.map(project => {
    const detail = projectDetails.find(d => d.id === project.projectId);
    return {
      id: project.projectId!,
      name: detail?.name || 'Unknown',
      count: project._count,
    };
  }).filter(p => p.id);
}

async function generateStatusFacets(baseWhere: any): Promise<Array<{ id: string; name: string; count: number }>> {
  const statuses = await db.issue.groupBy({
    by: ['statusId'],
    where: baseWhere,
    _count: true,
  });

  const statusDetails = await db.workflowStatus.findMany({
    where: { id: { in: statuses.map(s => s.statusId) } },
    select: { id: true, name: true },
  });

  return statuses.map(status => {
    const detail = statusDetails.find(d => d.id === status.statusId);
    return {
      id: status.statusId,
      name: detail?.name || 'Unknown',
      count: status._count,
    };
  });
}

async function generateAssigneeFacets(baseWhere: any): Promise<Array<{ id: string; name: string; count: number }>> {
  const assignees = await db.issue.groupBy({
    by: ['assigneeId'],
    where: { ...baseWhere, assigneeId: { not: null } },
    _count: true,
  });

  const assigneeDetails = await db.user.findMany({
    where: { id: { in: assignees.map(a => a.assigneeId!).filter(Boolean) } },
    select: { id: true, name: true },
  });

  return assignees.map(assignee => {
    const detail = assigneeDetails.find(d => d.id === assignee.assigneeId);
    return {
      id: assignee.assigneeId!,
      name: detail?.name || 'Unknown',
      count: assignee._count,
    };
  }).filter(a => a.id);
}

async function generateLabelFacets(baseWhere: any): Promise<Array<{ id: string; name: string; count: number }>> {
  return [];
}

async function generatePriorityFacets(baseWhere: any): Promise<Array<{ priority: number; count: number }>> {
  const priorities = await db.issue.groupBy({
    by: ['priority'],
    where: baseWhere,
    _count: true,
  });

  return priorities.map(p => ({
    priority: p.priority,
    count: p._count,
  })).sort((a, b) => b.priority - a.priority);
}

function generateQuerySuggestions(query: string): string[] {
  if (!query || query.length < 3) return [];

  const suggestions: string[] = [];

  // Common search terms
  const commonTerms = [
    'authentication',
    'database',
    'performance',
    'security',
    'bug',
    'feature',
    'optimization',
    'integration',
  ];

  for (const term of commonTerms) {
    if (term.startsWith(query.toLowerCase()) && term !== query.toLowerCase()) {
      suggestions.push(term);
    }
  }

  return suggestions.slice(0, 5);
}

/**
 * Save search query for future suggestions
 */
export async function saveSearchQuery(
  userId: string,
  query: string,
  resultCount: number
): Promise<void> {
  await db.searchHistory.create({
    data: {
      userId,
      query,
      resultCount,
    },
  });
}

/**
 * Get search history for user
 */
export async function getSearchHistory(userId: string, limit: number = 10): Promise<Array<{
  query: string;
  resultCount: number;
  searchedAt: Date;
}>> {
  const history = await db.searchHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return history.map(h => ({
    query: h.query,
    resultCount: h.resultCount,
    searchedAt: h.createdAt,
  }));
}

/**
 * Get popular searches across workspace
 */
export async function getPopularSearches(
  workspaceId: string,
  days: number = 7,
  limit: number = 10
): Promise<Array<{
  query: string;
  searchCount: number;
}>> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const searches = await db.searchHistory.groupBy({
    by: ['query'],
    where: {
      user: {
        workspaceMemberships: {
          some: { workspaceId },
        },
      },
      createdAt: { gte: startDate },
    },
    _count: true,
    orderBy: {
      _count: {
        query: 'desc',
      },
    },
    take: limit,
  });

  return searches.map(s => ({
    query: s.query,
    searchCount: s._count,
  }));
}
