import { NextRequest } from 'next/server';
import { folderForRepo, sessionActivity } from '@/lib/project';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Cheap live signal: is a Claude Code session for this project's folder active right now?
export async function GET(req: NextRequest) {
  const repo = req.nextUrl.searchParams.get('repo') || '';
  const folder = folderForRepo(repo);
  if (!folder) return Response.json({ active: false, lastAt: null, agoMin: null });
  return Response.json(sessionActivity(folder));
}
