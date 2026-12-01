import { prisma } from './prisma';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export interface ExportOptions {
  workspaceId: string;
  format: 'json' | 'csv';
  includeRelations?: boolean;
  includeComments?: boolean;
  includeActivity?: boolean;
  includeAttachments?: boolean;
  teamIds?: string[];
  projectIds?: string[];
  statusIds?: string[];
  dateFrom?: Date;
  dateTo?: Date;
}

export interface ImportOptions {
  workspaceId: string;
  format: 'json' | 'csv';
  data: string | Buffer;
  createMissingEntities?: boolean;
  updateExisting?: boolean;
  validateOnly?: boolean;
}

export interface ImportValidationResult {
  valid: boolean;
  errors: Array<{
    row: number;
    field: string;
    message: string;
  }>;
  warnings: Array<{
    row: number;
    field: string;
    message: string;
  }>;
  stats: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
    newIssues: number;
    updates: number;
  };
}

export interface ExportResult {
  format: 'json' | 'csv';
  data: string;
  metadata: {
    workspaceId: string;
    exportedAt: Date;
    totalIssues: number;
    totalComments?: number;
    totalAttachments?: number;
    filters: Partial<ExportOptions>;
  };
}

export async function exportWorkspaceData(options: ExportOptions): Promise<ExportResult> {
  const {
    workspaceId,
    format,
    includeRelations = true,
    includeComments = false,
    includeActivity = false,
    includeAttachments = false,
    teamIds,
    projectIds,
    statusIds,
    dateFrom,
    dateTo,
  } = options;

  const where: any = {
    project: {
      workspace: {
        id: workspaceId,
      },
    },
  };

  if (teamIds && teamIds.length > 0) {
    where.project.teamId = { in: teamIds };
  }

  if (projectIds && projectIds.length > 0) {
    where.projectId = { in: projectIds };
  }

  if (statusIds && statusIds.length > 0) {
    where.statusId = { in: statusIds };
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = dateFrom;
    if (dateTo) where.createdAt.lte = dateTo;
  }

  const issues = await prisma.issue.findMany({
    where,
    include: {
      status: true,
      priority: true,
      assignee: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      project: {
        select: {
          id: true,
          name: true,
          key: true,
          team: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      labels: includeRelations ? {
        select: {
          id: true,
          name: true,
          color: true,
        },
      } : false,
      dependsOn: includeRelations ? {
        select: {
          id: true,
          identifier: true,
          title: true,
        },
      } : false,
      blockedBy: includeRelations ? {
        select: {
          id: true,
          identifier: true,
          title: true,
        },
      } : false,
      parent: includeRelations ? {
        select: {
          id: true,
          identifier: true,
          title: true,
        },
      } : false,
      subIssues: includeRelations ? {
        select: {
          id: true,
          identifier: true,
          title: true,
        },
      } : false,
      comments: includeComments ? {
        select: {
          id: true,
          body: true,
          createdAt: true,
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      } : false,
      activity: includeActivity ? {
        select: {
          id: true,
          action: true,
          field: true,
          oldValue: true,
          newValue: true,
          createdAt: true,
          actor: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      } : false,
      attachments: includeAttachments ? {
        select: {
          id: true,
          filename: true,
          url: true,
          size: true,
          mimeType: true,
          createdAt: true,
        },
      } : false,
    },
    orderBy: {
      createdAt: 'asc',
    },
  });

  const metadata = {
    workspaceId,
    exportedAt: new Date(),
    totalIssues: issues.length,
    totalComments: includeComments ? issues.reduce((sum, i) => sum + (i.comments?.length || 0), 0) : undefined,
    totalAttachments: includeAttachments ? issues.reduce((sum, i) => sum + (i.attachments?.length || 0), 0) : undefined,
    filters: {
      teamIds,
      projectIds,
      statusIds,
      dateFrom,
      dateTo,
    },
  };

  if (format === 'json') {
    return {
      format: 'json',
      data: JSON.stringify({
        version: '1.0',
        metadata,
        issues: issues.map(issue => ({
          ...issue,
          createdAt: issue.createdAt.toISOString(),
          updatedAt: issue.updatedAt.toISOString(),
          startDate: issue.startDate?.toISOString(),
          dueDate: issue.dueDate?.toISOString(),
          completedAt: issue.completedAt?.toISOString(),
        })),
      }, null, 2),
      metadata,
    };
  } else {
    const csvRecords = issues.map(issue => ({
      identifier: issue.identifier,
      title: issue.title,
      description: issue.description,
      status: issue.status?.name || '',
      priority: issue.priority,
      estimate: issue.estimate || '',
      assignee: issue.assignee?.email || '',
      creator: issue.creator?.email || '',
      project: issue.project.name,
      team: issue.project.team.name,
      labels: issue.labels?.map(l => l.name).join(';') || '',
      dependsOn: issue.dependsOn?.map(d => d.identifier).join(';') || '',
      parentIssue: issue.parent?.identifier || '',
      startDate: issue.startDate?.toISOString() || '',
      dueDate: issue.dueDate?.toISOString() || '',
      createdAt: issue.createdAt.toISOString(),
      updatedAt: issue.updatedAt.toISOString(),
    }));

    return {
      format: 'csv',
      data: stringify(csvRecords, {
        header: true,
        columns: [
          'identifier',
          'title',
          'description',
          'status',
          'priority',
          'estimate',
          'assignee',
          'creator',
          'project',
          'team',
          'labels',
          'dependsOn',
          'parentIssue',
          'startDate',
          'dueDate',
          'createdAt',
          'updatedAt',
        ],
      }),
      metadata,
    };
  }
}

export async function validateImport(options: ImportOptions): Promise<ImportValidationResult> {
  const { workspaceId, format, data, createMissingEntities = false } = options;

  const result: ImportValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    stats: {
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      newIssues: 0,
      updates: 0,
    },
  };

  let records: any[];

  try {
    if (format === 'json') {
      const parsed = JSON.parse(data.toString());
      records = parsed.issues || [];
    } else {
      records = parse(data.toString(), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    }
  } catch (error: any) {
    result.valid = false;
    result.errors.push({
      row: 0,
      field: 'format',
      message: `Failed to parse ${format.toUpperCase()}: ${error.message}`,
    });
    return result;
  }

  result.stats.totalRows = records.length;

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      teams: {
        include: {
          projects: {
            include: {
              statuses: true,
            },
          },
        },
      },
    },
  });

  if (!workspace) {
    result.valid = false;
    result.errors.push({
      row: 0,
      field: 'workspace',
      message: 'Workspace not found',
    });
    return result;
  }

  const users = await prisma.user.findMany({
    where: {
      workspaces: {
        some: {
          workspaceId,
        },
      },
    },
    select: {
      id: true,
      email: true,
    },
  });

  const userEmailMap = new Map(users.map(u => [u.email, u.id]));
  const teamNameMap = new Map(workspace.teams.map(t => [t.name.toLowerCase(), t]));
  const existingIssues = new Set(
    (await prisma.issue.findMany({
      where: {
        project: {
          workspace: {
            id: workspaceId,
          },
        },
      },
      select: {
        identifier: true,
      },
    })).map(i => i.identifier)
  );

  for (let i = 0; i < records.length; i++) {
    const row = i + 1;
    const record = records[i];
    let hasError = false;

    if (!record.title || record.title.trim().length === 0) {
      result.errors.push({
        row,
        field: 'title',
        message: 'Title is required',
      });
      hasError = true;
    }

    if (!record.project) {
      result.errors.push({
        row,
        field: 'project',
        message: 'Project is required',
      });
      hasError = true;
    } else {
      const team = teamNameMap.get(record.team?.toLowerCase());
      if (!team) {
        if (createMissingEntities) {
          result.warnings.push({
            row,
            field: 'team',
            message: `Team "${record.team}" will be created`,
          });
        } else {
          result.errors.push({
            row,
            field: 'team',
            message: `Team "${record.team}" not found`,
          });
          hasError = true;
        }
      } else {
        const project = team.projects.find(p => p.name.toLowerCase() === record.project.toLowerCase());
        if (!project) {
          if (createMissingEntities) {
            result.warnings.push({
              row,
              field: 'project',
              message: `Project "${record.project}" will be created`,
            });
          } else {
            result.errors.push({
              row,
              field: 'project',
              message: `Project "${record.project}" not found`,
            });
            hasError = true;
          }
        }
      }
    }

    if (record.assignee && !userEmailMap.has(record.assignee)) {
      result.warnings.push({
        row,
        field: 'assignee',
        message: `User "${record.assignee}" not found, will be unassigned`,
      });
    }

    if (record.priority && (isNaN(record.priority) || record.priority < 0 || record.priority > 4)) {
      result.errors.push({
        row,
        field: 'priority',
        message: 'Priority must be between 0 and 4',
      });
      hasError = true;
    }

    if (record.estimate && isNaN(record.estimate)) {
      result.errors.push({
        row,
        field: 'estimate',
        message: 'Estimate must be a number',
      });
      hasError = true;
    }

    if (record.identifier) {
      if (existingIssues.has(record.identifier)) {
        result.stats.updates++;
      } else {
        result.stats.newIssues++;
      }
    } else {
      result.stats.newIssues++;
    }

    if (hasError) {
      result.stats.invalidRows++;
      result.valid = false;
    } else {
      result.stats.validRows++;
    }
  }

  return result;
}

export async function importWorkspaceData(options: ImportOptions): Promise<{
  success: boolean;
  created: number;
  updated: number;
  failed: number;
  errors: string[];
}> {
  const { workspaceId, format, data, createMissingEntities = false, updateExisting = true } = options;

  const validation = await validateImport(options);
  if (!validation.valid) {
    return {
      success: false,
      created: 0,
      updated: 0,
      failed: validation.stats.invalidRows,
      errors: validation.errors.map(e => `Row ${e.row}, ${e.field}: ${e.message}`),
    };
  }

  let records: any[];
  if (format === 'json') {
    const parsed = JSON.parse(data.toString());
    records = parsed.issues || [];
  } else {
    records = parse(data.toString(), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      teams: {
        include: {
          projects: {
            include: {
              statuses: true,
            },
          },
        },
      },
    },
  });

  if (!workspace) {
    return {
      success: false,
      created: 0,
      updated: 0,
      failed: records.length,
      errors: ['Workspace not found'],
    };
  }

  const users = await prisma.user.findMany({
    where: {
      workspaces: {
        some: {
          workspaceId,
        },
      },
    },
    select: {
      id: true,
      email: true,
    },
  });

  const userEmailMap = new Map(users.map(u => [u.email, u.id]));
  const teamCache = new Map<string, any>();
  const projectCache = new Map<string, any>();

  let created = 0;
  let updated = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const record of records) {
    try {
      let team = teamCache.get(record.team);
      if (!team) {
        team = workspace.teams.find(t => t.name.toLowerCase() === record.team.toLowerCase());
        if (!team && createMissingEntities) {
          team = await prisma.team.create({
            data: {
              name: record.team,
              workspaceId,
              creatorId: users[0].id,
            },
          });
        }
        if (team) teamCache.set(record.team, team);
      }

      if (!team) {
        errors.push(`Row with title "${record.title}": Team "${record.team}" not found`);
        failed++;
        continue;
      }

      let project = projectCache.get(record.project);
      if (!project) {
        project = team.projects?.find((p: any) => p.name.toLowerCase() === record.project.toLowerCase());
        if (!project && createMissingEntities) {
          project = await prisma.project.create({
            data: {
              name: record.project,
              key: record.project.substring(0, 3).toUpperCase(),
              teamId: team.id,
              creatorId: users[0].id,
            },
          });
          
          await prisma.status.createMany({
            data: [
              { name: 'Backlog', type: 'unstarted', order: 0, projectId: project.id },
              { name: 'In Progress', type: 'started', order: 1, projectId: project.id },
              { name: 'Done', type: 'completed', order: 2, projectId: project.id },
            ],
          });
        }
        if (project) projectCache.set(record.project, project);
      }

      if (!project) {
        errors.push(`Row with title "${record.title}": Project "${record.project}" not found`);
        failed++;
        continue;
      }

      const statuses = await prisma.status.findMany({
        where: { projectId: project.id },
      });

      const status = statuses.find(s => s.name.toLowerCase() === (record.status?.toLowerCase() || 'backlog')) || statuses[0];
      const assigneeId = record.assignee ? userEmailMap.get(record.assignee) : undefined;

      const issueData: any = {
        title: record.title,
        description: record.description || '',
        statusId: status.id,
        priority: parseInt(record.priority) || 2,
        estimate: record.estimate ? parseInt(record.estimate) : undefined,
        assigneeId,
        projectId: project.id,
        creatorId: users[0].id,
        startDate: record.startDate ? new Date(record.startDate) : undefined,
        dueDate: record.dueDate ? new Date(record.dueDate) : undefined,
      };

      if (record.identifier && updateExisting) {
        const existing = await prisma.issue.findFirst({
          where: {
            identifier: record.identifier,
            project: {
              workspaceId,
            },
          },
        });

        if (existing) {
          await prisma.issue.update({
            where: { id: existing.id },
            data: issueData,
          });
          updated++;
        } else {
          await prisma.issue.create({
            data: {
              ...issueData,
              identifier: record.identifier,
            },
          });
          created++;
        }
      } else {
        const counter = await prisma.project.findUnique({
          where: { id: project.id },
          select: { issueCounter: true },
        });

        await prisma.issue.create({
          data: {
            ...issueData,
            identifier: `${project.key}-${counter!.issueCounter}`,
          },
        });

        await prisma.project.update({
          where: { id: project.id },
          data: {
            issueCounter: {
              increment: 1,
            },
          },
        });

        created++;
      }
    } catch (error: any) {
      errors.push(`Row with title "${record.title}": ${error.message}`);
      failed++;
    }
  }

  return {
    success: failed === 0,
    created,
    updated,
    failed,
    errors,
  };
}
