import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

/**
 * make sure to use `as const` so typescript can infer the type correctly
 */

type AddedEntity =
  | "post"
  | "event"
  | "gallery"
  | "person"
  | "office"
  | "category"
  | "promotion";
export type Entity = AddedEntity | "user" | "session";
export type Role = "author" | "editor" | "admin" | "super-admin";
export const availableRoles: Role[] = [
  "author",
  "editor",
  "admin",
  "super-admin",
];
const post = [
  "read",
  "delete",
  "update",
  "create",
  "list",
  "list-all",
  "list-own",
  "update-own",
  "delete-own",
  "delete-all",
  "update-all",
  "publish",
  "unpublish",
  "review",
];
const event = [
  "read",
  "delete",
  "update",
  "create",
  "list",
  "list-all",
  "list-own",
  "update-own",
  "delete-own",
  "delete-all",
  "update-all",
  "publish",
  "unpublish",
  "review",
];
const gallery = [
  "read",
  "delete",
  "update",
  "create",
  "list",
  "list-all",
  "list-own",
  "update-own",
  "delete-own",
  "delete-all",
  "update-all",
  "publish",
  "unpublish",
  "review",
];
const person = ["read", "delete", "update", "create", "list"];
const office = ["read", "delete", "update", "create", "list"];
const category = ["read", "delete", "update", "create", "list"];
const promotion = ["read", "delete", "update", "create", "list"];

const allPermissions: Record<AddedEntity, string[]> = {
  post,
  event,
  gallery,
  person,
  office,
  category,
  promotion,
};

const statement = {
  ...defaultStatements,
  ...allPermissions,
} as const;

export const customAccessControl = createAccessControl(statement);
export const superAdmin = customAccessControl.newRole({
  ...adminAc.statements,
  ...allPermissions,
});

export const admin = customAccessControl.newRole({
  ...allPermissions,
  user: ["create", "get", "set-role", "ban", "list", "update", "delete"],
});

export const editor = customAccessControl.newRole({
  post,
  gallery,
  category: ["read", "list"]
});

export const author = customAccessControl.newRole({
  post: ["read", "create", "list-own", "update-own", "delete-own"],
  gallery: ["read", "create", "list-own", "update-own", "delete-own"],
  category: ["read", "list"]
});
