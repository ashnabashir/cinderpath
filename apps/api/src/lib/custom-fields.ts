import { db } from './db';

export type FieldType = 'TEXT' | 'NUMBER' | 'SELECT' | 'MULTISELECT' | 'DATE' | 'CHECKBOX' | 'URL' | 'EMAIL';

export interface CustomFieldDefinition {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  type: FieldType;
  options?: string[];
  required: boolean;
  defaultValue?: unknown;
  description?: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomFieldValue {
  id: string;
  issueId: string;
  fieldId: string;
  value: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export async function createCustomField(data: {
  workspaceId: string;
  name: string;
  key: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  defaultValue?: unknown;
  description?: string;
}): Promise<CustomFieldDefinition> {
  const existingFields = await db.customField.count({
    where: { workspaceId: data.workspaceId },
  });

  const field = await db.customField.create({
    data: {
      ...data,
      position: existingFields,
      required: data.required || false,
      options: data.options as any,
      defaultValue: data.defaultValue as any,
    },
  });

  return field;
}

export async function getCustomFields(workspaceId: string): Promise<CustomFieldDefinition[]> {
  return await db.customField.findMany({
    where: { workspaceId },
    orderBy: { position: 'asc' },
  });
}

export async function getCustomFieldByKey(
  workspaceId: string,
  key: string
): Promise<CustomFieldDefinition | null> {
  return await db.customField.findUnique({
    where: {
      workspaceId_key: {
        workspaceId,
        key,
      },
    },
  });
}

export async function updateCustomField(
  fieldId: string,
  data: {
    name?: string;
    description?: string;
    options?: string[];
    required?: boolean;
    defaultValue?: unknown;
  }
): Promise<CustomFieldDefinition> {
  return await db.customField.update({
    where: { id: fieldId },
    data: {
      ...data,
      options: data.options as any,
      defaultValue: data.defaultValue as any,
    },
  });
}

export async function deleteCustomField(fieldId: string): Promise<void> {
  await db.customFieldValue.deleteMany({
    where: { fieldId },
  });

  await db.customField.delete({
    where: { id: fieldId },
  });
}

export async function reorderCustomFields(
  workspaceId: string,
  fieldIds: string[]
): Promise<void> {
  for (let i = 0; i < fieldIds.length; i++) {
    await db.customField.update({
      where: { id: fieldIds[i] },
      data: { position: i },
    });
  }
}

export function validateFieldValue(field: CustomFieldDefinition, value: unknown): {
  valid: boolean;
  error?: string;
} {
  if (field.required && (value === null || value === undefined || value === '')) {
    return { valid: false, error: `${field.name} is required` };
  }

  if (value === null || value === undefined || value === '') {
    return { valid: true };
  }

  switch (field.type) {
    case 'TEXT':
      if (typeof value !== 'string') {
        return { valid: false, error: `${field.name} must be a string` };
      }
      if (value.length > 5000) {
        return { valid: false, error: `${field.name} must be less than 5000 characters` };
      }
      break;

    case 'NUMBER':
      if (typeof value !== 'number' || isNaN(value)) {
        return { valid: false, error: `${field.name} must be a number` };
      }
      break;

    case 'SELECT':
      if (typeof value !== 'string') {
        return { valid: false, error: `${field.name} must be a string` };
      }
      if (field.options && !field.options.includes(value)) {
        return {
          valid: false,
          error: `${field.name} must be one of: ${field.options.join(', ')}`,
        };
      }
      break;

    case 'MULTISELECT':
      if (!Array.isArray(value)) {
        return { valid: false, error: `${field.name} must be an array` };
      }
      if (field.options) {
        const invalidOptions = value.filter(v => !field.options!.includes(v as string));
        if (invalidOptions.length > 0) {
          return {
            valid: false,
            error: `${field.name} contains invalid options: ${invalidOptions.join(', ')}`,
          };
        }
      }
      break;

    case 'DATE':
      const dateValue = new Date(value as string);
      if (isNaN(dateValue.getTime())) {
        return { valid: false, error: `${field.name} must be a valid date` };
      }
      break;

    case 'CHECKBOX':
      if (typeof value !== 'boolean') {
        return { valid: false, error: `${field.name} must be a boolean` };
      }
      break;

    case 'URL':
      if (typeof value !== 'string') {
        return { valid: false, error: `${field.name} must be a string` };
      }
      try {
        new URL(value);
      } catch {
        return { valid: false, error: `${field.name} must be a valid URL` };
      }
      break;

    case 'EMAIL':
      if (typeof value !== 'string') {
        return { valid: false, error: `${field.name} must be a string` };
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        return { valid: false, error: `${field.name} must be a valid email address` };
      }
      break;

    default:
      return { valid: false, error: `Unknown field type: ${field.type}` };
  }

  return { valid: true };
}

export async function setCustomFieldValue(
  issueId: string,
  fieldId: string,
  value: unknown
): Promise<CustomFieldValue> {
  const field = await db.customField.findUnique({
    where: { id: fieldId },
  });

  if (!field) {
    throw new Error('Custom field not found');
  }

  const validation = validateFieldValue(field, value);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const existingValue = await db.customFieldValue.findUnique({
    where: {
      issueId_fieldId: {
        issueId,
        fieldId,
      },
    },
  });

  if (existingValue) {
    return await db.customFieldValue.update({
      where: { id: existingValue.id },
      data: { value: value as any },
    });
  }

  return await db.customFieldValue.create({
    data: {
      issueId,
      fieldId,
      value: value as any,
    },
  });
}

export async function getCustomFieldValues(issueId: string): Promise<Record<string, unknown>> {
  const values = await db.customFieldValue.findMany({
    where: { issueId },
    include: {
      field: true,
    },
  });

  return values.reduce((acc, v) => {
    acc[v.field.key] = v.value;
    return acc;
  }, {} as Record<string, unknown>);
}

export async function deleteCustomFieldValue(issueId: string, fieldId: string): Promise<void> {
  await db.customFieldValue.deleteMany({
    where: {
      issueId,
      fieldId,
    },
  });
}

export async function validateIssueCustomFields(
  workspaceId: string,
  values: Record<string, unknown>
): Promise<{ valid: boolean; errors: Record<string, string> }> {
  const fields = await getCustomFields(workspaceId);
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const value = values[field.key];
    const validation = validateFieldValue(field, value);

    if (!validation.valid) {
      errors[field.key] = validation.error!;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function copyCustomFieldValues(
  sourceIssueId: string,
  targetIssueId: string
): Promise<void> {
  const values = await db.customFieldValue.findMany({
    where: { issueId: sourceIssueId },
  });

  for (const value of values) {
    await db.customFieldValue.create({
      data: {
        issueId: targetIssueId,
        fieldId: value.fieldId,
        value: value.value,
      },
    });
  }
}

export async function getIssuesWithCustomFieldValue(
  workspaceId: string,
  fieldKey: string,
  value: unknown
): Promise<string[]> {
  const field = await getCustomFieldByKey(workspaceId, fieldKey);

  if (!field) {
    return [];
  }

  const values = await db.customFieldValue.findMany({
    where: {
      fieldId: field.id,
      value: value as any,
    },
    select: {
      issueId: true,
    },
  });

  return values.map(v => v.issueId);
}

export function formatCustomFieldValue(field: CustomFieldDefinition, value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  switch (field.type) {
    case 'TEXT':
    case 'URL':
    case 'EMAIL':
      return String(value);

    case 'NUMBER':
      return Number(value).toString();

    case 'SELECT':
      return String(value);

    case 'MULTISELECT':
      return Array.isArray(value) ? value.join(', ') : '';

    case 'DATE':
      return new Date(value as string).toISOString().split('T')[0];

    case 'CHECKBOX':
      return value ? 'Yes' : 'No';

    default:
      return JSON.stringify(value);
  }
}

export async function exportCustomFieldDefinitions(
  workspaceId: string,
  format: 'json' | 'csv'
): Promise<string> {
  const fields = await getCustomFields(workspaceId);

  if (format === 'json') {
    return JSON.stringify(fields, null, 2);
  }

  const csvLines = [
    'ID,Name,Key,Type,Required,Options,Description',
    ...fields.map(field => {
      const options = field.options ? field.options.join(';') : '';
      return [
        field.id,
        field.name,
        field.key,
        field.type,
        field.required,
        `"${options}"`,
        `"${field.description || ''}"`,
      ].join(',');
    }),
  ];

  return csvLines.join('\n');
}

export async function importCustomFieldDefinitions(
  workspaceId: string,
  data: Array<{
    name: string;
    key: string;
    type: FieldType;
    options?: string[];
    required?: boolean;
    description?: string;
  }>
): Promise<CustomFieldDefinition[]> {
  const created: CustomFieldDefinition[] = [];

  for (const item of data) {
    const existing = await getCustomFieldByKey(workspaceId, item.key);

    if (existing) {
      const updated = await updateCustomField(existing.id, {
        name: item.name,
        description: item.description,
        options: item.options,
        required: item.required,
      });
      created.push(updated);
    } else {
      const field = await createCustomField({
        workspaceId,
        ...item,
      });
      created.push(field);
    }
  }

  return created;
}
