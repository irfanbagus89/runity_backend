import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async getProfile(userId: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        email: string;
        name: string;
        phone: string | null;
        avatar_url: string | null;
        role: string;
        is_active: boolean;
        created_at: Date;
      }>(
        'SELECT id, email, name, phone, avatar_url, role, is_active, created_at FROM users WHERE id = $1',
        [userId],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('User tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async updateProfile(userId: string, updateProfileDto: UpdateProfileDto) {
    const client = await this.dbPool.connect();

    try {
      // Build dynamic update query
      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updateProfileDto.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(updateProfileDto.name);
      }

      if (updateProfileDto.phone !== undefined) {
        updates.push(`phone = $${paramIndex++}`);
        values.push(updateProfileDto.phone);
      }

      if (updateProfileDto.avatar_url !== undefined) {
        updates.push(`avatar_url = $${paramIndex++}`);
        values.push(updateProfileDto.avatar_url);
      }

      if (updates.length === 0) {
        // No updates, return current profile
        return this.getProfile(userId);
      }

      values.push(userId);

      const result = await client.query<{
        id: string;
        email: string;
        name: string;
        phone: string | null;
        avatar_url: string | null;
        role: string;
      }>(
        `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, email, name, phone, avatar_url, role`,
        values,
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('User tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async getUserTickets(
    userId: string,
    status?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const client = await this.dbPool.connect();

    try {
      const offset = (page - 1) * limit;

      let query = `
        SELECT 
          t.id, 
          t.ticket_number, 
          t.qr_code, 
          t.status, 
          t.checked_in_at, 
          t.created_at,
          e.id as event_id,
          e.title as event_title,
          e.event_date,
          e.location,
          e.banner_url as event_banner_url,
          c.name as community_name,
          c.slug as community_slug
        FROM tickets t
        INNER JOIN events e ON t.event_id = e.id
        INNER JOIN communities c ON e.community_id = c.id
        WHERE t.user_id = $1
      `;
      const params: any[] = [userId];
      let paramIndex = 2;

      if (status) {
        query += ` AND t.status = $${paramIndex++}`;
        params.push(status);
      }

      query += ` ORDER BY t.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
      params.push(limit, offset);

      const ticketsResult = await client.query<{
        id: string;
        ticket_number: string;
        qr_code: string;
        status: string;
        checked_in_at: Date | null;
        created_at: Date;
        event_id: string;
        event_title: string;
        event_date: Date;
        location: string;
        event_banner_url: string | null;
        community_name: string;
        community_slug: string;
      }>(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM tickets WHERE user_id = $1';
      const countParams: any[] = [userId];
      paramIndex = 2;

      if (status) {
        countQuery += ` AND status = $${paramIndex++}`;
        countParams.push(status);
      }

      const countResult = await client.query<{ count: string }>(
        countQuery,
        countParams,
      );
      const total = parseInt(countResult.rows[0].count);

      return {
        tickets: ticketsResult.rows.map((ticket) => ({
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          qr_code: ticket.qr_code,
          status: ticket.status,
          checked_in_at: ticket.checked_in_at,
          event: {
            id: ticket.event_id,
            title: ticket.event_title,
            event_date: ticket.event_date,
            location: ticket.location,
            banner_url: ticket.event_banner_url,
          },
          community: {
            name: ticket.community_name,
            slug: ticket.community_slug,
          },
          created_at: ticket.created_at,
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

  async getUserCommunities(userId: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        banner_url: string | null;
        verification_status: string;
        role: string;
        joined_at: Date;
      }>(
        `
        SELECT 
          c.id,
          c.name,
          c.slug,
          c.logo_url,
          c.banner_url,
          c.verification_status,
          uc.role,
          uc.joined_at
        FROM user_communities uc
        INNER JOIN communities c ON uc.community_id = c.id
        WHERE uc.user_id = $1
        ORDER BY uc.joined_at DESC
        `,
        [userId],
      );

      return result.rows;
    } finally {
      client.release();
    }
  }
}
