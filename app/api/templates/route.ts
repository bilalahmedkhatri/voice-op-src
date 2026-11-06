import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/app/lib/auth/googleAuth';
import { getDb } from '@/app/lib/db';
import { isDatabaseEnabled } from '@/app/lib/config';
import {jsonObject,campaign,enumValue,text} from '@/app/lib/validation';
import {ownershipErrorResponse} from '@/app/lib/auth/ownership';

// GET /api/templates - Fetch authenticated user's JSON templates only
export async function GET(request: NextRequest) {
  if (!isDatabaseEnabled()) {
    return NextResponse.json({ authenticated: false, templates: [] });
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, templates: [] });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ authenticated: true, templates: [] });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Only return the template if it belongs to this user
      const rows = await sql`
        SELECT id, json_data, status, audio_urls, confirmed_by_email, view_count, user_id, updated_by, created_at, updated_at
        FROM json_templates
        WHERE id = ${id} AND user_id = ${user.id}
      `;
      if (rows.length === 0) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      return NextResponse.json({
        authenticated: true,
        template: rows[0],
      });
    }

    // List only this user's templates
    const rows = await sql`
      SELECT id, json_data, status, audio_urls, confirmed_by_email, view_count, user_id, updated_by, created_at, updated_at
      FROM json_templates
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 100
    `;

    return NextResponse.json({
      authenticated: true,
      templates: rows || [],
    });
  } catch (error: any) {
    console.error('Error fetching JSON templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates', templates: [] },
      { status: 500 }
    );
  }
}

// POST /api/templates - Save a new JSON template (stamped with user_id)
export async function POST(request: NextRequest) {
  if (!isDatabaseEnabled()) {
    return NextResponse.json({ error: 'Database mode is disabled' }, { status: 400 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    }

    const body = await jsonObject(request);
    const { json_data } = body;
    campaign(json_data);

    if (!json_data || typeof json_data !== 'object') {
      return NextResponse.json(
        { error: 'json_data is required and must be a valid JSON object.' },
        { status: 400 }
      );
    }

    const templateId = `tpl_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = new Date().toISOString();

    await sql`
      INSERT INTO json_templates (
        id, json_data, status, user_id, updated_by, created_at, updated_at
      )
      VALUES (
        ${templateId},
        ${JSON.stringify(json_data)},
        'pending',
        ${user.id},
        ${user.id},
        NOW(),
        NOW()
      )
    `;

    return NextResponse.json({
      success: true,
      template: {
        id: templateId,
        json_data,
        status: 'pending',
        user_id: user.id,
        updated_by: user.id,
        created_at: now,
        updated_at: now,
      },
    });
  } catch (error: any) {
    console.error('Error saving JSON template:', error);
    return ownershipErrorResponse(error);
  }
}

// PATCH /api/templates - Update status / json_data (ownership check enforced)
export async function PATCH(request: NextRequest) {
  if (!isDatabaseEnabled()) {
    return NextResponse.json({ error: 'Database mode is disabled' }, { status: 400 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    }

    const body = await jsonObject(request);
    const { id, status, json_data } = body;
    text(id,'Template ID');
    if(status!==undefined)enumValue(status,['pending','confirmed','processing','completed','failed','published','scheduled','cancelled'] as const,'template status');
    if(json_data!==undefined)campaign(json_data);

    if (!id) {
      return NextResponse.json({ error: 'Template ID is required' }, { status: 400 });
    }

    // Verify ownership before updating
    const existing = await sql`SELECT id FROM json_templates WHERE id = ${id} AND user_id = ${user.id}`;
    if (existing.length === 0) {
      return NextResponse.json({ error: 'Template not found or access denied' }, { status: 404 });
    }

    await sql`
      UPDATE json_templates
      SET
        status = COALESCE(${status ?? null}, status),
        confirmed_by_email = COALESCE(${status === 'confirmed' ? user.email : null}, confirmed_by_email),
        json_data = COALESCE(${json_data ? JSON.stringify(json_data) : null}::jsonb, json_data),
        updated_by = ${user.id},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${user.id}
    `;

    return NextResponse.json({ success: true, message: 'Template updated successfully' });
  } catch (error: any) {
    console.error('Error updating template:', error);
    return ownershipErrorResponse(error);
  }
}

// DELETE /api/templates - Delete a template (ownership check enforced)
export async function DELETE(request: NextRequest) {
  if (!isDatabaseEnabled()) {
    return NextResponse.json({ error: 'Database mode is disabled' }, { status: 400 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Template ID is required' }, { status: 400 });
    }

    // Only delete if template belongs to authenticated user
    const result = await sql`
      DELETE FROM json_templates
      WHERE id = ${id} AND user_id = ${user.id}
      RETURNING id
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'Template not found or access denied' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Template deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting template:', error);
    return ownershipErrorResponse(error);
  }
}
