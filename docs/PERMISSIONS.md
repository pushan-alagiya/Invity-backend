# Permission System Documentation

## Overview

This application uses a **resource-action based permission system** with role-based access control (RBAC). The system is designed to be flexible, scalable, and easy to maintain.

## Database Schema

### Core Tables

1. **`permissions`** - Defines available permissions

   - `id` (Primary Key)
   - `resource` (String) - The resource being accessed (e.g., "user", "event")
   - `action` (String) - The action being performed (e.g., "create", "read", "update", "delete")
   - `description` (String) - Human-readable description
   - `created_at`, `updated_at` (Timestamps)

2. **`roles`** - Defines user roles

   - `id` (Primary Key)
   - `role_name` (String) - Role identifier (e.g., "ADMIN", "USER", "PREMIUM_USER")
   - `is_premium` (Boolean) - Whether this is a premium role
   - `description` (String) - Role description
   - `created_at`, `updated_at` (Timestamps)

3. **`role_permissions`** - Junction table linking roles to permissions

   - `role_id` (Foreign Key to roles)
   - `permission_id` (Foreign Key to permissions)
   - `created_at`, `updated_at` (Timestamps)

4. **`user_roles`** - Junction table linking users to roles
   - `user_id` (Foreign Key to users)
   - `role_id` (Foreign Key to roles)
   - `created_at`, `updated_at` (Timestamps)

## Common Resources and Actions

### Common Actions

- `create` - Create new resources
- `read` - View resources
- `update` - Modify resources
- `delete` - Remove resources

### Common Resources

- `user` - User management
- `event` - Event management
- `invitation` - Invitation management
- `photo` - Photo management
- `guest` - Guest management
- `vendor` - Vendor management
- `project` - Project management
- `payment` - Payment management
- `setting` - System settings
- `role` - Role management
- `permission` - Permission management

## Role Hierarchy

### 1. **ADMIN** (Full Access)

- Complete system access
- Can manage all resources and users
- Can create/delete roles and permissions

### 2. **PREMIUM_USER** (Enhanced Features)

- Advanced project management
- Unlimited projects
- Advanced guest management
- Vendor management
- Enhanced photo features
- Priority support

### 3. **USER** (Standard Access)

- Basic project and event management
- Limited guest management
- Basic photo upload
- Standard support

### 4. **MODERATOR** (Content Management)

- User management (limited)
- Content moderation
- Guest management
- Event management (limited)

### 5. **EDITOR** (Content Editing)

- Event editing
- Invitation management
- Photo management
- Guest management
- Vendor management

### 6. **PHOTOGRAPHER** (Photo Management)

- Full photo management
- Event viewing
- Guest viewing

### 7. **VENDOR** (Self-Management)

- Vendor self-management
- Event viewing
- Guest viewing

### 8. **GUEST** (Read-Only)

- Limited viewing permissions
- No modification capabilities

## Premium System

The application uses a **role-based premium system** instead of subscription tables:

### Premium Features

- Unlimited projects
- Advanced analytics
- Custom templates
- Priority support
- Bulk operations
- Advanced guest management
- Vendor management
- Unlimited photo gallery

### Managing Premium Access

```javascript
const PremiumUtils = require("./utils/premiumUtils");

// Check if user has premium access
const isPremium = await PremiumUtils.isPremiumUser(userId);

// Grant premium access
await PremiumUtils.grantPremiumAccess(userId);

// Remove premium access
await PremiumUtils.removePremiumAccess(userId);

// Check feature access
const canAccess = await PremiumUtils.canAccessPremiumFeature(
  userId,
  "unlimited_projects"
);
```

## Usage Examples

### Using PermissionUtils

```javascript
const PermissionUtils = require("./utils/permissionUtils");

// Check if user has specific permission
const hasPermission = PermissionUtils.hasPermission(
  userPermissions,
  "user",
  "create"
);

// Check if user has any of multiple permissions
const hasAnyPermission = PermissionUtils.hasAnyPermission(userPermissions, [
  { resource: "user", action: "create" },
  { resource: "user", action: "read" },
]);

// Check if user has all required permissions
const hasAllPermissions = PermissionUtils.hasAllPermissions(userPermissions, [
  { resource: "user", action: "create" },
  { resource: "user", action: "read" },
]);

// Get permissions for specific resource
const userPermissions = PermissionUtils.getPermissionsForResource(
  allPermissions,
  "user"
);
```

### Using RolePermissionUtils

```javascript
const RolePermissionUtils = require("./utils/rolePermissionUtils");

// Get all permissions for a role
const rolePermissions = await RolePermissionUtils.getRolePermissions(roleId);

// Assign permissions to a role
await RolePermissionUtils.assignPermissionsToRole(roleId, [
  { resource: "user", action: "create" },
  { resource: "user", action: "read" },
]);

// Check if role has specific permission
const hasPermission = await RolePermissionUtils.roleHasPermission(
  roleId,
  "user",
  "create"
);
```

### Using ProjectPermissionUtils

```javascript
const ProjectPermissionUtils = require("./utils/projectPermissionUtils");

// Check project access
const canRead = await ProjectPermissionUtils.canReadProject(userId, projectId);
const canUpdate = await ProjectPermissionUtils.canUpdateProject(
  userId,
  projectId
);
const canDelete = await ProjectPermissionUtils.canDeleteProject(
  userId,
  projectId
);
const canManage = await ProjectPermissionUtils.canManageProject(
  userId,
  projectId
);
```

## Migration and Seeding

### Running Migrations

```bash
npx sequelize-cli db:migrate
```

### Running Seeders

```bash
# Seed permissions
npx sequelize-cli db:seed --seed 20250304070427-seed-permissions.js

# Seed roles
npx sequelize-cli db:seed --seed 20250304085016-seed-roles.js

# Seed role permissions
npx sequelize-cli db:seed --seed 20250811045053-seed-role-permissions-resource-action.js
```

## API Endpoints

### Permission Management

- `GET /api/permissions` - Get all permissions
- `POST /api/permissions` - Create new permission
- `PUT /api/permissions/:id` - Update permission
- `DELETE /api/permissions/:id` - Delete permission

### Role Management

- `GET /api/roles` - Get all roles
- `POST /api/roles` - Create new role
- `PUT /api/roles/:id` - Update role
- `DELETE /api/roles/:id` - Delete role
- `POST /api/roles/:id/permissions` - Assign permissions to role

### User Role Management

- `GET /api/users/:id/roles` - Get user roles
- `POST /api/users/:id/roles` - Assign role to user
- `DELETE /api/users/:id/roles/:roleId` - Remove role from user

### Premium Management

- `GET /api/premium/users` - Get all premium users
- `POST /api/premium/users/:id` - Grant premium access
- `DELETE /api/premium/users/:id` - Remove premium access
- `GET /api/premium/features` - Get premium features list

## Best Practices

1. **Always check permissions** before performing actions
2. **Use utility functions** instead of direct database queries
3. **Cache permission checks** for better performance
4. **Log permission failures** for security monitoring
5. **Use role-based checks** for common scenarios
6. **Implement feature flags** for premium features

## Security Considerations

1. **Server-side validation** - Always validate permissions on the server
2. **Principle of least privilege** - Grant minimum required permissions
3. **Regular audits** - Review and update permissions regularly
4. **Secure defaults** - Default to restrictive permissions
5. **Input validation** - Validate all permission-related inputs

## Troubleshooting

### Common Issues

1. **Permission not found** - Check if permission exists in database
2. **Role not found** - Verify role exists and is properly assigned
3. **Access denied** - Check user roles and role permissions
4. **Premium features not working** - Verify user has PREMIUM_USER role

### Debug Commands

```javascript
// Check user permissions
const user = await User.findByPk(userId, {
  include: [
    {
      model: Role,
      as: "roles",
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
    },
  ],
});

console.log(
  "User roles:",
  user.roles.map((r) => r.role_name)
);
console.log(
  "User permissions:",
  user.roles.flatMap((r) => r.permissions)
);
```
