import {
  authenticated,
  boolean,
  date,
  entity,
  text,
  uuid,
} from '@microsoft/rayfin-core';

/**
 * Owner-scoped executive commentary / action-item entity persisted in the
 * managed SQL Database in Fabric. Every text field carries an explicit `max`
 * bound for MSSQL GraphQL compatibility, and row-level ownership is enforced
 * server-side via `@authenticated`.
 */
@entity()
@authenticated('*', {
  policy: (claims, item) => claims.sub.eq(item.owner_id),
})
export class ExecutiveNote {
  @uuid() id!: string;
  @text({ min: 1, max: 200 }) title!: string;
  @text({ min: 1, max: 50 }) category!: string;
  @text({ optional: true, max: 2000 }) body?: string;
  @boolean({ default: false }) resolved!: boolean;
  @date() createdAt!: Date;
  @text({ max: 200 }) owner_id!: string;
}
