import { leadsIsle } from "./api/leads.ts";
import type { Ortam } from "./api/leads.ts";

export default {
  fetch(req: Request, env: Ortam): Promise<Response> | Response {
    if (new URL(req.url).pathname === "/api/leads") return leadsIsle(req, env);
    return Response.json({ error: { code: "not_found" } }, { status: 404 });
  },
};
