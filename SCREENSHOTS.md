# Screenshots Placeholder

This document serves as a placeholder for the required screenshots. The following screenshots must be generated locally by running the application, as the cloud build environment does not have browser access.

## Required Screenshots

### Screenshot 1: Issue Board View
**Filename:** `01-board-view.png`

**What to capture:**
- The main Kanban board view showing multiple status columns (Backlog, In Progress, Done, etc.)
- Multiple issue cards displayed across different statuses
- Visual drag-and-drop functionality
- Status badges, priority indicators, and assignee avatars visible
- Project/team navigation visible in sidebar

**How to capture:**
1. Navigate to a project with multiple issues
2. Switch to the Board view
3. Ensure at least 6-8 issues are visible across different columns
4. Take a full-screen screenshot showing the complete board layout

---

### Screenshot 2: Issue Detail Modal with Comments
**Filename:** `02-issue-detail.png`

**What to capture:**
- The issue detail modal/page showing:
  - Issue title, identifier, and description
  - Status, priority, assignee, and labels
  - Comment section with at least 2-3 comments
  - Activity/history feed showing status changes, assignments, etc.
  - @mention functionality visible in a comment
  - Edit/update controls

**How to capture:**
1. Click on an issue to open its detail view
2. Scroll to show both the issue metadata and the comments section
3. Ensure the activity feed is visible
4. Take a screenshot capturing the full modal/page

---

### Screenshot 3: Dashboard/Metrics View
**Filename:** `03-dashboard-metrics.png`

**What to capture:**
- Either the cycle progress view OR the team dashboard showing:
  - Burn-down chart or velocity metrics
  - Issue completion statistics
  - Team workload distribution
  - Progress bars and visual indicators
  - Date ranges and cycle/sprint information

**How to capture:**
1. Navigate to the Dashboard or Analytics page
2. Select a cycle or time period with data
3. Ensure charts, graphs, and metrics are rendered
4. Take a screenshot showing the complete dashboard layout

---

## Local Setup for Screenshots

```bash
# 1. Start the database
docker compose up -d

# 2. Run migrations and seed data
cd apps/api
pnpm db:migrate
pnpm db:seed

# 3. Start the development servers
# Terminal 1 - API
cd apps/api
pnpm dev

# Terminal 2 - Web
cd apps/web
pnpm dev

# 4. Open browser to http://localhost:5173
# 5. Login with test credentials (see README.md)
# 6. Take the three required screenshots
```

## Test Credentials

As documented in README.md:

**Admin User:**
- Email: `admin@cinderpath.dev`
- Password: `admin123`

**Standard User:**
- Email: `jane.smith@cinderpath.dev`
- Password: `password123`

## Screenshot Guidelines

- Use a modern browser (Chrome, Firefox, or Safari latest version)
- Take screenshots at 1920x1080 resolution or higher
- Ensure the UI is fully rendered (no loading states)
- Use the seeded test data for realistic appearance
- Include the browser chrome (optional) or take clean app screenshots
- Save as PNG format with descriptive filenames
- Keep file sizes reasonable (< 2MB each)

## Adding Screenshots to Submission

After generating the screenshots locally:

1. Place them in the root directory of the project
2. Name them exactly as specified above:
   - `01-board-view.png`
   - `02-issue-detail.png`
   - `03-dashboard-metrics.png`
3. Update the submission documentation to reference these images
4. Include them in the final submission package

---

**Note:** These screenshots are required for the MM-SWE submission to demonstrate the working application. They cannot be generated in the cloud agent environment due to lack of display server and browser access. Please generate them locally following the instructions above.
