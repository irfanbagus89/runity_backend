import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import { QueryCommunitiesDto } from './dto/query-communities.dto';
import { slugify } from '../../common/utils/slugify.util';

@Injectable()
export class CommunitiesService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async create(userId: string, createCommunityDto: CreateCommunityDto) {
    const client = await this.dbPool.connect();

    try {
      // Generate slug from name
      const slug = slugify(createCommunityDto.name);

      // Check if slug already exists
      const existingSlug = await client.query(
        'SELECT id FROM communities WHERE slug = $1',
        [slug],
      );

      if (existingSlug.rows.length > 0) {
        throw new ConflictException('Nama komunitas sudah digunakan');
      }

      // Create community
      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        logo_url: string | null;
        banner_url: string | null;
        website_url: string | null;
        instagram_url: string | null;
        verification_status: string;
        created_at: Date;
      }>(
        `INSERT INTO communities (name, slug, description, website_url, instagram_url, verification_status)
         VALUES ($1, $2, $3, $4, $5, 'PENDING')
         RETURNING id, name, slug, description, logo_url, banner_url, website_url, instagram_url, verification_status, created_at`,
        [
          createCommunityDto.name,
          slug,
          createCommunityDto.description || null,
          createCommunityDto.website_url || null,
          createCommunityDto.instagram_url || null,
        ],
      );

      const community = result.rows[0];

      // Add creator as admin of the community
      await client.query(
        `INSERT INTO community_admins (user_id, community_id) VALUES ($1, $2)`,
        [userId, community.id],
      );

      // Add creator to user_communities as ADMIN
      await client.query(
        `INSERT INTO user_communities (user_id, community_id, role) VALUES ($1, $2, 'ADMIN')`,
        [userId, community.id],
      );

      return community;
    } finally {
      client.release();
    }
  }

  async findAll(query: QueryCommunitiesDto, page: number = 1, limit: number = 10) {
    const client = await this.dbPool.connect();

    try {
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (query.status) {
        whereClause += ` AND c.verification_status = $${paramIndex++}`;
        params.push(query.status);
      }

      if (query.search) {
        whereClause += ` AND c.name ILIKE $${paramIndex++}`;
        params.push(`%${query.search}%`);
      }

      // Get communities with counts
      const queryStr = `
        SELECT 
          c.id,
          c.name,
          c.slug,
          c.logo_url,
          c.verification_status,
          COUNT(DISTINCT uc.user_id) as members_count,
          COUNT(DISTINCT e.id) as events_count
        FROM communities c
        LEFT JOIN user_communities uc ON c.id = uc.community_id
        LEFT JOIN events e ON c.id = e.community_id
        ${whereClause}
        GROUP BY c.id
        ORDER BY c.created_at DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;

      params.push(limit, offset);

      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        verification_status: string;
        members_count: string;
        events_count: string;
      }>(queryStr, params);

      // Get total count
      const countQuery = `
        SELECT COUNT(DISTINCT c.id) as total
        FROM communities c
        ${whereClause}
      `;

      const countResult = await client.query<{ total: string }>(
        countQuery,
        params.slice(0, paramIndex - 2),
      );
      const total = parseInt(countResult.rows[0].total);

      return {
        communities: result.rows.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          logo_url: row.logo_url,
          verification_status: row.verification_status,
          members_count: parseInt(row.members_count),
          events_count: parseInt(row.events_count),
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } finally {
      client.release();
    }
  }

  async findBySlug(slug: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        logo_url: string | null;
        banner_url: string | null;
        website_url: string | null;
        instagram_url: string | null;
        verification_status: string;
        members_count: string;
        events_count: string;
        created_at: Date;
      }>(
        `
        SELECT 
          c.*,
          COUNT(DISTINCT uc.user_id) as members_count,
          COUNT(DISTINCT e.id) as events_count
        FROM communities c
        LEFT JOIN user_communities uc ON c.id = uc.community_id
        LEFT JOIN events e ON c.id = e.community_id
        WHERE c.slug = $1
        GROUP BY c.id
        `,
        [slug],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Komunitas tidak ditemukan');
      }

      const row = result.rows[0];

      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        logo_url: row.logo_url,
        banner_url: row.banner_url,
        website_url: row.website_url,
        instagram_url: row.instagram_url,
        verification_status: row.verification_status,
        members_count: parseInt(row.members_count),
        events_count: parseInt(row.events_count),
        created_at: row.created_at,
      };
    } finally {
      client.release();
    }
  }

  async findById(id: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        logo_url: string | null;
        banner_url: string | null;
        website_url: string | null;
        instagram_url: string | null;
        verification_status: string;
        created_at: Date;
      }>(
        'SELECT id, name, slug, description, logo_url, banner_url, website_url, instagram_url, verification_status, created_at FROM communities WHERE id = $1',
        [id],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Komunitas tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async update(id: string, userId: string, updateCommunityDto: UpdateCommunityDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if user is admin of this community
      const adminCheck = await client.query<{ id: string }>(
        'SELECT id FROM community_admins WHERE user_id = $1 AND community_id = $2',
        [userId, id],
      );

      if (adminCheck.rows.length === 0) {
        throw new NotFoundException('Anda bukan admin komunitas ini');
      }

      // Build dynamic update query
      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updateCommunityDto.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(updateCommunityDto.name);

        // Update slug if name changed
        updates.push(`slug = $${paramIndex++}`);
        values.push(slugify(updateCommunityDto.name));
      }

      if (updateCommunityDto.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(updateCommunityDto.description);
      }

      if (updateCommunityDto.logo_url !== undefined) {
        updates.push(`logo_url = $${paramIndex++}`);
        values.push(updateCommunityDto.logo_url);
      }

      if (updateCommunityDto.banner_url !== undefined) {
        updates.push(`banner_url = $${paramIndex++}`);
        values.push(updateCommunityDto.banner_url);
      }

      if (updateCommunityDto.website_url !== undefined) {
        updates.push(`website_url = $${paramIndex++}`);
        values.push(updateCommunityDto.website_url);
      }

      if (updateCommunityDto.instagram_url !== undefined) {
        updates.push(`instagram_url = $${paramIndex++}`);
        values.push(updateCommunityDto.instagram_url);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await client.query(
        `UPDATE communities SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING id, name, slug, description, logo_url, banner_url, website_url, instagram_url, verification_status, created_at`,
        values,
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Komunitas tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async join(userId: string, communityId: string) {
    const client = await this.dbPool.connect();

    try {
      // Check if community exists and is approved
      const community = await client.query<{ id: string }>(
        'SELECT id FROM communities WHERE id = $1',
        [communityId],
      );

      if (community.rows.length === 0) {
        throw new NotFoundException('Komunitas tidak ditemukan');
      }

      // Check if user is already a member
      const existingMember = await client.query<{ id: string }>(
        'SELECT id FROM user_communities WHERE user_id = $1 AND community_id = $2',
        [userId, communityId],
      );

      if (existingMember.rows.length > 0) {
        throw new ConflictException('Anda sudah bergabung dengan komunitas ini');
      }

      // Add user to community
      await client.query(
        'INSERT INTO user_communities (user_id, community_id, role) VALUES ($1, $2, $3)',
        [userId, communityId, 'MEMBER'],
      );

      return { success: true };
    } finally {
      client.release();
    }
  }

  async leave(userId: string, communityId: string) {
    const client = await this.dbPool.connect();

    try {
      // Check if user is a member
      const existingMember = await client.query<{ id: string }>(
        'SELECT id FROM user_communities WHERE user_id = $1 AND community_id = $2',
        [userId, communityId],
      );

      if (existingMember.rows.length === 0) {
        throw new NotFoundException('Anda bukan anggota komunitas ini');
      }

      // Remove user from community
      await client.query(
        'DELETE FROM user_communities WHERE user_id = $1 AND community_id = $2',
        [userId, communityId],
      );

      // Also remove from community_admins if user was admin
      await client.query(
        'DELETE FROM community_admins WHERE user_id = $1 AND community_id = $2',
        [userId, communityId],
      );

      return { success: true };
    } finally {
      client.release();
    }
  }

  async isCommunityAdmin(userId: string, communityId: string): Promise<boolean> {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{ id: string }>(
        'SELECT id FROM community_admins WHERE user_id = $1 AND community_id = $2',
        [userId, communityId],
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }
}
