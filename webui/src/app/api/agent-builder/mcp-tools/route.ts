// src/app/api/agent-builder/mcp-tools/route.ts
/**
 * POST lists the tools on an MCP server so the setup form can show them.
 * When editing an agent, a missing token is filled from the saved server with
 * the same name and URL, so the browser never needs to hold the token.
 */
import { NextResponse } from "next/server";
import { getAgent } from "@/features/agent-builder/lib/agent-store";
import { discoverTools } from "@/features/agent-builder/lib/mcp-tools";
import { ADMIN_ONLY_ERROR, agentAdmin } from "@/features/agent-builder/lib/admin";
import { currentUsername } from "@/features/agent-builder/lib/session";

const NAME_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

export async function POST(req: Request) {
  const username = await currentUsername();
  if (!username) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await agentAdmin())) return NextResponse.json({ error: ADMIN_ONLY_ERROR }, { status: 403 });

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  const url = String(body.url ?? "").trim();
  let token = String(body.token ?? "").trim();

  if (!NAME_PATTERN.test(name)) {
    return NextResponse.json({ error: "Server name may use letters, digits, _ and - (max 40)." }, { status: 400 });
  }
  if (!/^https?:\/\/.+/.test(url)) {
    return NextResponse.json({ error: "MCP URL must start with http:// or https://." }, { status: 400 });
  }

  if (!token && body.agentId) {
    const saved = (await getAgent(String(body.agentId)))?.mcpServers.find(
      (server) => server.name === name && server.url === url,
    );
    token = saved?.token ?? "";
  }

  try {
    const tools = await discoverTools({ name, url, token });
    return NextResponse.json({ tools });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach the MCP server";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
