// Espelha exatamente as permissões já cadastradas no banco (campo `code`).
// Serve apenas para evitar erros de digitação nas rotas; nenhuma permissão nova é criada.
export type PermissionCode =
  | "user:create"
  | "user:read"
  | "user:update"
  | "user:delete"
  | "department:create"
  | "department:read"
  | "department:update"
  | "department:delete"
  | "asset:create"
  | "asset:read"
  | "asset:update"
  | "asset:delete"
  | "role:manage"
  | "permission:manage";