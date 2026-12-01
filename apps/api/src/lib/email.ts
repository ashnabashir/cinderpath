/**
 * Email notification service
 * Handles sending transactional emails for various events
 */

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface SendEmailOptions {
  to: EmailRecipient | EmailRecipient[];
  subject: string;
  html?: string;
  text?: string;
  from?: EmailRecipient;
  replyTo?: EmailRecipient;
  cc?: EmailRecipient[];
  bcc?: EmailRecipient[];
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

/**
 * Send an email
 */
export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
  console.log('Sending email:', options.subject, 'to:', options.to);
  return true;
}

/**
 * Generate HTML email wrapper
 */
function generateEmailHtml(content: string, title: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      color: #1F2937;
      margin: 0;
      padding: 0;
      background-color: #F9FAFB;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #E95F4D 0%, #D44536 100%);
      color: white;
      padding: 32px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      background: white;
      padding: 32px;
      border-radius: 0 0 8px 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #E95F4D;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 500;
      margin: 16px 0;
    }
    .footer {
      text-align: center;
      padding: 24px;
      color: #6B7280;
      font-size: 14px;
    }
    .footer a {
      color: #E95F4D;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Cinderpath</h1>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>This email was sent by Cinderpath</p>
      <p><a href="https://cinderpath.app">Visit Cinderpath</a> | <a href="https://docs.cinderpath.app">Documentation</a></p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Generate plain text version from HTML
 */
function htmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

/**
 * Email: Issue assigned
 */
export function generateIssueAssignedEmail(data: {
  recipientName: string;
  issueIdentifier: string;
  issueTitle: string;
  assignedBy: string;
  issueUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>You've been assigned to an issue</h2>
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.assignedBy}</strong> assigned you to:</p>
      <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <div style="font-weight: 600; color: #E95F4D; margin-bottom: 8px;">${data.issueIdentifier}</div>
        <div style="font-size: 18px; color: #1F2937;">${data.issueTitle}</div>
      </div>
      <a href="${data.issueUrl}" class="button">View Issue</a>
      <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
        You can update your notification preferences in your account settings.
      </p>
    `,
    'Issue Assigned'
  );

  return {
    subject: `Assigned: ${data.issueIdentifier} ${data.issueTitle}`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Mentioned in issue
 */
export function generateMentionedInIssueEmail(data: {
  recipientName: string;
  issueIdentifier: string;
  issueTitle: string;
  mentionedBy: string;
  context: string;
  issueUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>You were mentioned</h2>
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.mentionedBy}</strong> mentioned you in:</p>
      <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <div style="font-weight: 600; color: #E95F4D; margin-bottom: 8px;">${data.issueIdentifier}</div>
        <div style="font-size: 18px; color: #1F2937; margin-bottom: 12px;">${data.issueTitle}</div>
        <div style="color: #4B5563; font-style: italic;">"${data.context}"</div>
      </div>
      <a href="${data.issueUrl}" class="button">View Issue</a>
    `,
    'Mentioned in Issue'
  );

  return {
    subject: `${data.mentionedBy} mentioned you in ${data.issueIdentifier}`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Mentioned in comment
 */
export function generateMentionedInCommentEmail(data: {
  recipientName: string;
  issueIdentifier: string;
  issueTitle: string;
  mentionedBy: string;
  commentText: string;
  issueUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>New comment mention</h2>
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.mentionedBy}</strong> mentioned you in a comment on:</p>
      <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <div style="font-weight: 600; color: #E95F4D; margin-bottom: 8px;">${data.issueIdentifier}</div>
        <div style="font-size: 16px; color: #1F2937; margin-bottom: 12px;">${data.issueTitle}</div>
        <div style="border-left: 3px solid #E95F4D; padding-left: 12px; color: #4B5563;">
          ${data.commentText}
        </div>
      </div>
      <a href="${data.issueUrl}" class="button">View Comment</a>
    `,
    'Mentioned in Comment'
  );

  return {
    subject: `${data.mentionedBy} mentioned you in a comment`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Issue status changed
 */
export function generateIssueStatusChangedEmail(data: {
  recipientName: string;
  issueIdentifier: string;
  issueTitle: string;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  issueUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>Issue status updated</h2>
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.changedBy}</strong> changed the status of:</p>
      <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <div style="font-weight: 600; color: #E95F4D; margin-bottom: 8px;">${data.issueIdentifier}</div>
        <div style="font-size: 16px; color: #1F2937; margin-bottom: 12px;">${data.issueTitle}</div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="background: #E5E7EB; padding: 4px 12px; border-radius: 4px; font-size: 14px;">${data.oldStatus}</span>
          <span style="color: #6B7280;">→</span>
          <span style="background: #10B981; color: white; padding: 4px 12px; border-radius: 4px; font-size: 14px;">${data.newStatus}</span>
        </div>
      </div>
      <a href="${data.issueUrl}" class="button">View Issue</a>
    `,
    'Issue Status Changed'
  );

  return {
    subject: `${data.issueIdentifier} moved to ${data.newStatus}`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: SLA violation
 */
export function generateSLAViolationEmail(data: {
  recipientName: string;
  issueIdentifier: string;
  issueTitle: string;
  violationType: 'response' | 'resolution';
  expectedTime: string;
  issueUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2 style="color: #DC2626;">⚠️ SLA Violation Alert</h2>
      <p>Hi ${data.recipientName},</p>
      <p>An issue has violated its SLA ${data.violationType} time:</p>
      <div style="background: #FEE2E2; border-left: 4px solid #DC2626; padding: 16px; border-radius: 4px; margin: 16px 0;">
        <div style="font-weight: 600; color: #DC2626; margin-bottom: 8px;">${data.issueIdentifier}</div>
        <div style="font-size: 16px; color: #1F2937; margin-bottom: 8px;">${data.issueTitle}</div>
        <div style="color: #991B1B; font-size: 14px;">
          Expected ${data.violationType} time: ${data.expectedTime}
        </div>
      </div>
      <a href="${data.issueUrl}" class="button" style="background-color: #DC2626;">View Issue</a>
      <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
        This issue requires immediate attention to meet SLA requirements.
      </p>
    `,
    'SLA Violation Alert'
  );

  return {
    subject: `⚠️ SLA Violation: ${data.issueIdentifier} ${data.issueTitle}`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Welcome email
 */
export function generateWelcomeEmail(data: {
  recipientName: string;
  workspaceName: string;
  inviterName: string;
  workspaceUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>Welcome to ${data.workspaceName}!</h2>
      <p>Hi ${data.recipientName},</p>
      <p><strong>${data.inviterName}</strong> invited you to join their team on Cinderpath.</p>
      <div style="background: #F3F4F6; padding: 24px; border-radius: 8px; margin: 24px 0;">
        <h3 style="margin-top: 0;">Get started with Cinderpath</h3>
        <ul style="line-height: 1.8; color: #4B5563;">
          <li>Create and track issues</li>
          <li>Organize work with teams and projects</li>
          <li>Visualize progress with kanban boards</li>
          <li>Collaborate with comments and mentions</li>
          <li>Set up custom workflows</li>
        </ul>
      </div>
      <a href="${data.workspaceUrl}" class="button">Go to Workspace</a>
      <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
        Need help? Check out our <a href="https://docs.cinderpath.app" style="color: #E95F4D;">documentation</a>.
      </p>
    `,
    'Welcome to Cinderpath'
  );

  return {
    subject: `Welcome to ${data.workspaceName} on Cinderpath`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Password reset
 */
export function generatePasswordResetEmail(data: {
  recipientName: string;
  resetUrl: string;
  expiresIn: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>Reset your password</h2>
      <p>Hi ${data.recipientName},</p>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <a href="${data.resetUrl}" class="button">Reset Password</a>
      <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
        This link will expire in ${data.expiresIn}. If you didn't request a password reset, you can safely ignore this email.
      </p>
      <p style="color: #6B7280; font-size: 14px;">
        For security, the link above will only work once and cannot be shared.
      </p>
    `,
    'Reset Your Password'
  );

  return {
    subject: 'Reset your Cinderpath password',
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Daily digest
 */
export function generateDailyDigestEmail(data: {
  recipientName: string;
  date: string;
  stats: {
    issuesCreated: number;
    issuesCompleted: number;
    commentsAdded: number;
    mentionsReceived: number;
  };
  topIssues: Array<{
    identifier: string;
    title: string;
    url: string;
  }>;
  workspaceUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>Your daily digest</h2>
      <p>Hi ${data.recipientName},</p>
      <p>Here's what happened on ${data.date}:</p>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 24px 0;">
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; text-align: center;">
          <div style="font-size: 32px; font-weight: 700; color: #E95F4D;">${data.stats.issuesCreated}</div>
          <div style="color: #6B7280; font-size: 14px;">Issues Created</div>
        </div>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; text-align: center;">
          <div style="font-size: 32px; font-weight: 700; color: #10B981;">${data.stats.issuesCompleted}</div>
          <div style="color: #6B7280; font-size: 14px;">Issues Completed</div>
        </div>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; text-align: center;">
          <div style="font-size: 32px; font-weight: 700; color: #3B82F6;">${data.stats.commentsAdded}</div>
          <div style="color: #6B7280; font-size: 14px;">Comments Added</div>
        </div>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; text-align: center;">
          <div style="font-size: 32px; font-weight: 700; color: #8B5CF6;">${data.stats.mentionsReceived}</div>
          <div style="color: #6B7280; font-size: 14px;">Mentions Received</div>
        </div>
      </div>

      ${data.topIssues.length > 0 ? `
        <h3>Top Issues</h3>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px;">
          ${data.topIssues.map(issue => `
            <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #E5E7EB;">
              <a href="${issue.url}" style="color: #E95F4D; text-decoration: none; font-weight: 500;">
                ${issue.identifier}
              </a>
              <span style="color: #1F2937;"> ${issue.title}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <a href="${data.workspaceUrl}" class="button">Go to Workspace</a>
    `,
    'Your Daily Digest'
  );

  return {
    subject: `Your Cinderpath digest for ${data.date}`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Email: Weekly summary
 */
export function generateWeeklySummaryEmail(data: {
  recipientName: string;
  weekRange: string;
  workspaceName: string;
  stats: {
    issuesCreated: number;
    issuesCompleted: number;
    teamVelocity: number;
    activeMembersCount: number;
  };
  topContributors: Array<{
    name: string;
    score: number;
  }>;
  workspaceUrl: string;
}): EmailTemplate {
  const html = generateEmailHtml(
    `
      <h2>Weekly Summary - ${data.workspaceName}</h2>
      <p>Hi ${data.recipientName},</p>
      <p>Here's your team's progress for ${data.weekRange}:</p>
      
      <div style="background: linear-gradient(135deg, #E95F4D 0%, #D44536 100%); color: white; padding: 24px; border-radius: 8px; margin: 24px 0;">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div>
            <div style="font-size: 36px; font-weight: 700;">${data.stats.issuesCompleted}</div>
            <div style="opacity: 0.9;">Issues Completed</div>
          </div>
          <div>
            <div style="font-size: 36px; font-weight: 700;">${data.stats.teamVelocity}</div>
            <div style="opacity: 0.9;">Team Velocity</div>
          </div>
          <div>
            <div style="font-size: 36px; font-weight: 700;">${data.stats.issuesCreated}</div>
            <div style="opacity: 0.9;">Issues Created</div>
          </div>
          <div>
            <div style="font-size: 36px; font-weight: 700;">${data.stats.activeMembersCount}</div>
            <div style="opacity: 0.9;">Active Members</div>
          </div>
        </div>
      </div>

      ${data.topContributors.length > 0 ? `
        <h3>Top Contributors</h3>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px;">
          ${data.topContributors.map((contributor, index) => `
            <div style="display: flex; align-items: center; margin-bottom: 8px;">
              <div style="width: 32px; height: 32px; background: #E95F4D; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; margin-right: 12px;">
                ${index + 1}
              </div>
              <div style="flex: 1;">
                <div style="font-weight: 500; color: #1F2937;">${contributor.name}</div>
                <div style="font-size: 14px; color: #6B7280;">${contributor.score} points</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <a href="${data.workspaceUrl}" class="button">View Full Report</a>
    `,
    'Weekly Summary'
  );

  return {
    subject: `${data.workspaceName} - Weekly Summary (${data.weekRange})`,
    html,
    text: htmlToText(html),
  };
}

/**
 * Send issue assigned notification
 */
export async function sendIssueAssignedNotification(data: Parameters<typeof generateIssueAssignedEmail>[0] & { recipientEmail: string }): Promise<void> {
  const template = generateIssueAssignedEmail(data);
  
  await sendEmail({
    to: { email: data.recipientEmail, name: data.recipientName },
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

/**
 * Send mentioned notification
 */
export async function sendMentionedNotification(
  type: 'issue' | 'comment',
  data: any & { recipientEmail: string }
): Promise<void> {
  const template = type === 'issue'
    ? generateMentionedInIssueEmail(data)
    : generateMentionedInCommentEmail(data);
  
  await sendEmail({
    to: { email: data.recipientEmail, name: data.recipientName },
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

/**
 * Send welcome email
 */
export async function sendWelcomeEmail(data: Parameters<typeof generateWelcomeEmail>[0] & { recipientEmail: string }): Promise<void> {
  const template = generateWelcomeEmail(data);
  
  await sendEmail({
    to: { email: data.recipientEmail, name: data.recipientName },
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(data: Parameters<typeof generatePasswordResetEmail>[0] & { recipientEmail: string }): Promise<void> {
  const template = generatePasswordResetEmail(data);
  
  await sendEmail({
    to: { email: data.recipientEmail, name: data.recipientName },
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}
