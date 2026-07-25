import { Router } from 'express';
import type { SearchResponse, SearchResultItem } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { asyncHandler } from '../utils/async-handler.js';

export const searchRouter = Router();

searchRouter.use(authenticate);

/**
 * Global search across projects, issues, sprints and comments (ilike-based;
 * pgvector semantic search arrives with the AI phase).
 */
searchRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const q = ((req.query.q as string) ?? '').trim();
    if (q.length < 2) {
      res.json({ query: q, results: [] } satisfies SearchResponse);
      return;
    }
    const like = `%${q}%`;

    const [projects, features, sprints, comments] = await Promise.all([
      supabaseAdmin
        .from('projects')
        .select('id, name, key')
        .eq('tenant_id', tenantId)
        .or(`name.ilike.${like},key.ilike.${like}`)
        .limit(5),
      supabaseAdmin
        .from('features')
        .select('id, title, feature_key, type, project_id')
        .eq('tenant_id', tenantId)
        .or(`title.ilike.${like},feature_key.ilike.${like}`)
        .limit(10),
      supabaseAdmin
        .from('sprints')
        .select('id, name, project_id')
        .eq('tenant_id', tenantId)
        .ilike('name', like)
        .limit(5),
      supabaseAdmin
        .from('comments')
        .select('id, body, feature_id, features(title, feature_key, project_id)')
        .eq('tenant_id', tenantId)
        .ilike('body', like)
        .limit(5),
    ]);

    const results: SearchResultItem[] = [];
    for (const p of projects.data ?? []) {
      results.push({
        kind: 'project',
        id: p.id,
        title: p.name,
        subtitle: p.key,
        project_id: p.id,
        feature_id: null,
        feature_type: null,
      });
    }
    for (const f of features.data ?? []) {
      results.push({
        kind: 'feature',
        id: f.id,
        title: f.title,
        subtitle: f.feature_key,
        project_id: f.project_id,
        feature_id: f.id,
        feature_type: f.type,
      });
    }
    for (const s of sprints.data ?? []) {
      results.push({
        kind: 'sprint',
        id: s.id,
        title: s.name,
        subtitle: 'Sprint',
        project_id: s.project_id,
        feature_id: null,
        feature_type: null,
      });
    }
    for (const c of comments.data ?? []) {
      const feat = c.features as
        | { title?: string; feature_key?: string; project_id?: string }
        | { title?: string; feature_key?: string; project_id?: string }[]
        | null;
      const f = Array.isArray(feat) ? feat[0] : feat;
      results.push({
        kind: 'comment',
        id: c.id,
        title: c.body.length > 80 ? `${c.body.slice(0, 80)}…` : c.body,
        subtitle: f?.feature_key ? `Comment on ${f.feature_key} · ${f.title ?? ''}` : 'Comment',
        project_id: f?.project_id ?? null,
        feature_id: c.feature_id,
        feature_type: null,
      });
    }

    res.json({ query: q, results } satisfies SearchResponse);
  })
);
