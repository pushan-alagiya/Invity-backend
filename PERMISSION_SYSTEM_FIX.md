# Permission System Fix Summary

## Overview
This document summarizes the comprehensive fixes made to the permission system to resolve issues with user and project access management.

## Issues Fixed

### 1. **In-Memory Storage Problem**
- **Issue**: Project access and access links were stored in memory (Map objects), causing data loss on server restart
- **Fix**: Replaced all in-memory storage with database operations using `ProjectAccess` and `AccessLink` models

### 2. **Permission Level Inconsistency**
- **Issue**: Permission levels were inconsistent across the system:
  - Frontend expected: 1-7 (OWNER = 7)
  - Backend utils used: OWNER = 10
  - Backend controller used: OWNER = 7
- **Fix**: Standardized all permission levels to 1-7 across the entire system:
  - READ: 1
  - WRITE: 2
  - EDIT: 3
  - ADD_MEMBER: 4
  - DELETE: 5
  - MANAGE_ROLES: 6
  - OWNER: 7

### 3. **Database Integration Missing**
- **Issue**: `ProjectAccess` model existed but wasn't being used; permission checks only looked at roles
- **Fix**: 
  - Updated `ProjectPermissionUtils` to check the `project_access` database table
  - All permission checks now properly query the database
  - Added `getUserProjectPermissionLevel()` method for accurate permission retrieval

### 4. **Access Links Not Persisted**
- **Issue**: Access links were stored in memory only
- **Fix**: 
  - Created `AccessLink` model and migration
  - All access link operations now use the database
  - Links persist across server restarts

### 5. **No Project Access Middleware**
- **Issue**: No middleware to protect project routes with permission checks
- **Fix**: Created `projectAccess.js` middleware with:
  - `checkProjectAccess(minPermissionLevel)` - Generic access checker
  - `checkProjectOwner` - Owner-only access
  - `checkProjectEdit` - Edit access
  - `checkProjectManageMembers` - Member management access

## Files Created

1. **`backend/src/models/access_link.js`** - AccessLink model for persistent access link storage
2. **`backend/src/migrations/20250101000001-create-access-links-table.js`** - Migration for access_links table
3. **`backend/src/middleware/projectAccess.js`** - Middleware for project access protection

## Files Modified

1. **`backend/src/models/project_access.js`**
   - Updated `permission_level` max validation from 10 to 7

2. **`backend/src/migrations/20250101000000-create-project-access-table.js`**
   - Updated `permission_level` max validation from 10 to 7

3. **`backend/src/utils/projectPermissionUtils.js`**
   - Updated `PERMISSION_LEVELS.OWNER` from 10 to 7
   - Added `getUserProjectPermissionLevel()` method
   - Updated `hasProjectAccess()` to check database via `ProjectAccess` model
   - Updated `getUserAccessibleProjects()` to query database for granted access

4. **`backend/src/api/controllers/projectAccess.js`**
   - Replaced all `projectAccessStore` (Map) operations with `ProjectAccess` database operations
   - Replaced all `accessLinksStore` (Map) operations with `AccessLink` database operations
   - Updated all CRUD operations to use database models
   - Added owner to project users list in `getProjectUsers()`

## Database Changes Required

Run the following migrations:
```bash
# Create access_links table
npx sequelize-cli db:migrate

# Or manually run:
# backend/src/migrations/20250101000001-create-access-links-table.js
```

## Usage Examples

### Using Project Permission Utils
```javascript
const ProjectPermissionUtils = require("./utils/projectPermissionUtils");

// Get user's permission level for a project
const level = await ProjectPermissionUtils.getUserProjectPermissionLevel(userId, projectId);

// Check if user has access
const hasAccess = await ProjectPermissionUtils.hasProjectAccess(userId, projectId, "read");

// Check if user can edit
const canEdit = await ProjectPermissionUtils.hasProjectAccess(userId, projectId, "edit");

// Get all projects user can access
const projectIds = await ProjectPermissionUtils.getUserAccessibleProjects(userId);
```

### Using Project Access Middleware
```javascript
const { checkProjectAccess, checkProjectOwner, checkProjectEdit } = require("../middleware/projectAccess");

// Protect route with read access
router.get("/projects/:projectId", auth, checkProjectAccess("read"), getProject);

// Protect route with edit access
router.put("/projects/:projectId", auth, checkProjectEdit, updateProject);

// Protect route with owner access
router.delete("/projects/:projectId", auth, checkProjectOwner, deleteProject);
```

## Permission Levels Reference

| Level | Name | Description |
|-------|------|-------------|
| 1 | READ | Can view project and basic info |
| 2 | WRITE | Can edit project details |
| 3 | EDIT | Can edit events and content |
| 4 | ADD_MEMBER | Can add/remove team members |
| 5 | DELETE | Can delete project |
| 6 | MANAGE_ROLES | Can manage roles and permissions |
| 7 | OWNER | Full owner access |

## Testing Checklist

- [ ] Run database migrations
- [ ] Test granting project access to users
- [ ] Test revoking project access
- [ ] Test updating permission levels
- [ ] Test generating access links
- [ ] Test revoking access links
- [ ] Test joining project via access link
- [ ] Test permission checks in middleware
- [ ] Verify owner has full access
- [ ] Verify permissions persist after server restart

## Notes

- Project owners automatically have permission level 7 (OWNER)
- ADMIN role users automatically have owner-level access to all projects
- Permission levels are now consistent across frontend and backend
- All data is persisted in the database, no more data loss on restart

