import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { admin as adminPlugin } from "better-auth/plugins";
import * as schema from "@/db/schema";
import {
  admin as adminRole,
  author,
  customAccessControl,
  editor,
  Entity,
  superAdmin,
} from "./permissions";
export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    adminPlugin({
      ac: customAccessControl,
      roles: {
        author,
        editor,
        admin: adminRole,
        "super-admin": superAdmin,
      },
      defaultRole: "author",
    }),
  ],
  database: drizzleAdapter(db, {
    provider: "pg", // or "mysql", "sqlite"
    schema: {
      ...schema,
      user: schema.user,
    },
  }),
});

export async function hasPermissionAdmin(
  userId: string,
  entity: Entity,
  permission: string | string[]
): Promise<boolean> {
  try {
    const check = await auth.api.userHasPermission({
      body: {
        userId,
        permission: { [entity]: Array.isArray(permission) ? permission : [permission] },
      },
    });
    if (check.error) {
      console.error(check.error);
      return false;
    }
    return check.success;
  } catch (error) {
    console.error(error);
    return false;
  }
}

export async function hasPermissionsAdmin(
  userId: string,
  permissions: {
    entity: Entity;
    permission: string | string[];
  }[]
): Promise<boolean> {
  try {
    const permissionsObject: Map<Entity, string | string[]> = new Map();
    for (const permission of permissions) {
      permissionsObject.set(permission.entity, Array.isArray(permission.permission) ? permission.permission : [permission.permission]);
    }
    const check = await auth.api.userHasPermission({
      body: {
        userId,
        permissions: Object.fromEntries(permissionsObject),
      },
    });
    if (check.error) {
      console.error(check.error);
      return false;
    }
    return check.success;
  } catch (error) {
    console.error(error);
    return false;
  }
}
