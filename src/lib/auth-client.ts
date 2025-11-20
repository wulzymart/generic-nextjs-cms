import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";
import * as schema from "@/db/schema";
import {
  admin as adminRole,
  author,
  customAccessControl,
  editor,
  Entity,
  superAdmin,
} from "./permissions";
export const authClient = createAuthClient({
  database: {
    provider: "pg",
    schema: {
      ...schema,
      user: schema.user,
    },
  },
  plugins: [
    adminClient({
      ac: customAccessControl,
      roles: {
        author,
        editor,
        admin: adminRole,
        "super-admin": superAdmin,
      },
    }),
  ],
});

export const {
  signIn: clientSignIn,
  signUp: clientSignUp,
  useSession,
  admin,
} = authClient;

export async function hasPermissionClient(
  userId: string,
  entity: Entity,
  permission: string | string[]
): Promise<boolean> {
  try {
    const check = await admin.hasPermission({
      userId,
      permission: { [entity]: Array.isArray(permission) ? permission : [permission] },
    });
    if (check.error) {
      console.error(check.error);
      return false;
    } 
    return check.data.success;
  } catch (error) {
    console.error(error);
    return false;
  }
}
export async function hasMultiEntityPermissionClient(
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
    const check = await admin.hasPermission({
      userId,
      permissions: Object.fromEntries(permissionsObject),
    });
    if (check.error) {
      console.error(check.error);
      return false;
    }
    return check.data.success;
  } catch (error) {
    console.error(error);
    return false;
  }
}
