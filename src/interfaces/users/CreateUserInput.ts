export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  roles?: string[] | undefined;
  department?: string | undefined;
}
