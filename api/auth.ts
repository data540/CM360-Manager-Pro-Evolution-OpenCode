import { handleAuth } from "./_auth.js";

export const config = {
  runtime: "nodejs",
};

export default async function handler(req: any, res: any) {
  return handleAuth(req, res);
}
