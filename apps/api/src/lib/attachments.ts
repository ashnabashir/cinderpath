import { db } from './db';
import { randomUUID } from 'crypto';
import { createWriteStream, createReadStream, promises as fs } from 'fs';
import { join } from 'path';
import { pipeline } from 'stream/promises';

const UPLOAD_DIR = process.env.UPLOAD_DIR || '/tmp/cinderpath-uploads';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export interface AttachmentMetadata {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: Date;
  url: string;
}

export async function ensureUploadDirectory() {
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create upload directory:', error);
  }
}

export async function validateFileUpload(
  mimeType: string,
  size: number
): Promise<{ valid: boolean; error?: string }> {
  if (!ALLOWED_TYPES.includes(mimeType)) {
    return {
      valid: false,
      error: `File type ${mimeType} is not allowed. Allowed types: ${ALLOWED_TYPES.join(', ')}`,
    };
  }

  if (size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size ${size} exceeds maximum allowed size of ${MAX_FILE_SIZE} bytes`,
    };
  }

  return { valid: true };
}

export async function saveAttachment(
  file: NodeJS.ReadableStream,
  filename: string,
  mimeType: string,
  size: number,
  userId: string,
  issueId: string
): Promise<AttachmentMetadata> {
  await ensureUploadDirectory();

  const validation = await validateFileUpload(mimeType, size);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const id = randomUUID();
  const extension = filename.split('.').pop() || '';
  const storedFilename = `${id}.${extension}`;
  const filepath = join(UPLOAD_DIR, storedFilename);

  await pipeline(file, createWriteStream(filepath));

  const attachment = {
    id,
    filename,
    mimeType,
    size,
    uploadedBy: userId,
    uploadedAt: new Date(),
    url: `/api/attachments/${id}/download`,
  };

  await db.attachment.create({
    data: {
      id,
      filename,
      mimeType,
      size,
      storedFilename,
      filepath,
      issueId,
      uploadedById: userId,
    },
  });

  return attachment;
}

export async function getAttachment(id: string): Promise<AttachmentMetadata | null> {
  const attachment = await db.attachment.findUnique({
    where: { id },
    include: {
      uploadedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (!attachment) {
    return null;
  }

  return {
    id: attachment.id,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    size: attachment.size,
    uploadedBy: attachment.uploadedById,
    uploadedAt: attachment.createdAt,
    url: `/api/attachments/${attachment.id}/download`,
  };
}

export async function getAttachmentStream(id: string): Promise<NodeJS.ReadableStream | null> {
  const attachment = await db.attachment.findUnique({
    where: { id },
  });

  if (!attachment) {
    return null;
  }

  try {
    return createReadStream(attachment.filepath);
  } catch (error) {
    console.error('Failed to read attachment file:', error);
    return null;
  }
}

export async function deleteAttachment(id: string, userId: string): Promise<boolean> {
  const attachment = await db.attachment.findUnique({
    where: { id },
    include: {
      issue: {
        include: {
          project: {
            include: {
              team: {
                include: {
                  workspace: {
                    include: {
                      memberships: { where: { userId }, select: { role: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!attachment) {
    return false;
  }

  const membership = attachment.issue.project.team.workspace.memberships[0];
  const isOwner = attachment.uploadedById === userId;
  const isAdmin = membership && (membership.role === 'ADMIN' || membership.role === 'OWNER');

  if (!isOwner && !isAdmin) {
    throw new Error('Unauthorized to delete this attachment');
  }

  try {
    await fs.unlink(attachment.filepath);
  } catch (error) {
    console.error('Failed to delete attachment file:', error);
  }

  await db.attachment.delete({ where: { id } });

  return true;
}

export async function getIssueAttachments(issueId: string): Promise<AttachmentMetadata[]> {
  const attachments = await db.attachment.findMany({
    where: { issueId },
    include: {
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return attachments.map(a => ({
    id: a.id,
    filename: a.filename,
    mimeType: a.mimeType,
    size: a.size,
    uploadedBy: a.uploadedById,
    uploadedAt: a.createdAt,
    url: `/api/attachments/${a.id}/download`,
  }));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

export function isImageFile(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
}
