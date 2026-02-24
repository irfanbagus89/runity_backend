import {
  Injectable,
  NotFoundException,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { slugify } from '../../common/utils/slugify.util';

@Injectable()
export class EventsService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async create(userId: string, createEventDto: CreateEventDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if community exists and user is admin
      const communityCheck = await client.query<{ id: string }>(
        'SELECT id FROM community_admins WHERE user_id = $1 AND community_id = $2',
        [userId, createEventDto.community_id],
      );

      if (communityCheck.rows.length === 0) {
        throw new BadRequestException('Anda bukan admin komunitas ini');
      }

      // Check if community is approved
      const community = await client.query<{id: string; verification_status: string}>(
        'SELECT id, verification_status FROM communities WHERE id = $1',
        [createEventDto.community_id],
      );

      if (
        community.rows.length === 0 ||
        community.rows[0].verification_status !== 'APPROVED'
      ) {
        throw new BadRequestException(
          'Komunitas tidak ditemukan atau belum disetujui',
        );
      }

      // Generate slug from title
      const slug = slugify(createEventDto.title);

      // Create event
      const result = await client.query<{
        id: string;
        community_id: string;
        title: string;
        slug: string;
        description: string | null;
        price: number;
        quota: number;
        registered_count: number;
        event_date: Date;
        location: string;
        location_coordinates: string | null;
        banner_url: string | null;
        status: string;
        is_featured: boolean;
        created_at: Date;
      }>(
        `INSERT INTO events (community_id, title, slug, description, price, quota, event_date, location, location_coordinates, banner_url, is_featured, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PENDING_APPROVAL')
         RETURNING id, community_id, title, slug, description, price, quota, registered_count, event_date, location, location_coordinates, banner_url, status, is_featured, created_at`,
        [
          createEventDto.community_id,
          createEventDto.title,
          slug,
          createEventDto.description || null,
          createEventDto.price,
          createEventDto.quota,
          createEventDto.event_date,
          createEventDto.location,
          createEventDto.location_coordinates || null,
          createEventDto.banner_url || null,
          createEventDto.is_featured || false,
        ],
      );

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async findAll(query: QueryEventsDto, page: number = 1, limit: number = 10) {
    const client = await this.dbPool.connect();

    try {
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (query.status) {
        whereClause += ` AND e.status = $${paramIndex++}`;
        params.push(query.status);
      }

      if (query.community_id) {
        whereClause += ` AND e.community_id = $${paramIndex++}`;
        params.push(query.community_id);
      }

      if (query.search) {
        whereClause += ` AND e.title ILIKE $${paramIndex++}`;
        params.push(`%${query.search}%`);
      }

      if (query.upcoming) {
        whereClause += ` AND e.event_date >= NOW()`;
      }

      if (query.featured) {
        whereClause += ` AND e.is_featured = true`;
      }

      // Get events with community info
      const queryStr = `
        SELECT 
          e.id,
          e.title,
          e.slug,
          e.price,
          e.quota,
          e.registered_count,
          e.event_date,
          e.location,
          e.banner_url,
          e.status,
          e.is_featured,
          c.id as community_id,
          c.name as community_name,
          c.slug as community_slug,
          c.logo_url as community_logo_url,
          c.verification_status as community_verification_status
        FROM events e
        INNER JOIN communities c ON e.community_id = c.id
        ${whereClause}
        ORDER BY e.event_date ASC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;

      params.push(limit, offset);

      const result = await client.query(queryStr, params);

      // Get total count
      const countQuery = `
        SELECT COUNT(DISTINCT e.id) as total
        FROM events e
        INNER JOIN communities c ON e.community_id = c.id
        ${whereClause}
      `;

      const countResult = await client.query<{ total: string }>(
        countQuery,
        params.slice(0, paramIndex - 2),
      );
      const total = parseInt(countResult.rows[0].total);

      return {
        events: result.rows.map((row) => ({
          id: row.id,
          title: row.title,
          slug: row.slug,
          price: row.price,
          quota: row.quota,
          registered_count: row.registered_count,
          event_date: row.event_date,
          location: row.location,
          banner_url: row.banner_url,
          status: row.status,
          is_featured: row.is_featured,
          community: {
            id: row.community_id,
            name: row.community_name,
            slug: row.community_slug,
            logo_url: row.community_logo_url,
            verification_status: row.community_verification_status,
          },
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
        title: string;
        slug: string;
        description: string | null;
        price: number;
        quota: number;
        registered_count: number;
        event_date: Date;
        location: string;
        location_coordinates: string | null;
        banner_url: string | null;
        status: string;
        is_featured: boolean;
        community_id: string;
        community_name: string;
        community_slug: string;
        community_logo_url: string | null;
        community_verification_status: string;
        created_at: Date;
      }>(
        `
        SELECT 
          e.*,
          c.id as community_id,
          c.name as community_name,
          c.slug as community_slug,
          c.logo_url as community_logo_url,
          c.verification_status as community_verification_status
        FROM events e
        INNER JOIN communities c ON e.community_id = c.id
        WHERE e.slug = $1
        `,
        [slug],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Event tidak ditemukan');
      }

      const row = result.rows[0];

      // Get average rating and reviews count
      const ratingResult = await client.query<{
        avg_rating: string;
        reviews_count: string;
      }>(
        `
        SELECT 
          COALESCE(AVG(rating), 0) as avg_rating,
          COUNT(*) as reviews_count
        FROM reviews
        WHERE event_id = $1
        `,
        [row.id],
      );

      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        description: row.description,
        price: row.price,
        quota: row.quota,
        registered_count: row.registered_count,
        available_slots: row.quota - row.registered_count,
        event_date: row.event_date,
        location: row.location,
        location_coordinates: row.location_coordinates,
        banner_url: row.banner_url,
        status: row.status,
        is_featured: row.is_featured,
        community: {
          id: row.community_id,
          name: row.community_name,
          slug: row.community_slug,
          logo_url: row.community_logo_url,
          verification_status: row.community_verification_status,
        },
        average_rating: parseFloat(ratingResult.rows[0].avg_rating),
        reviews_count: parseInt(ratingResult.rows[0].reviews_count),
        created_at: row.created_at,
      };
    } finally {
      client.release();
    }
  }

  async findById(id: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query('SELECT * FROM events WHERE id = $1', [
        id,
      ]);

      if (result.rows.length === 0) {
        throw new NotFoundException('Event tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async update(id: string, userId: string, updateEventDto: UpdateEventDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if event exists and user is admin of the community
      const eventCheck = await client.query(
        `
        SELECT e.*, ca.user_id as admin_user_id
        FROM events e
        INNER JOIN community_admins ca ON e.community_id = ca.community_id
        WHERE e.id = $1 AND ca.user_id = $2
        `,
        [id, userId],
      );

      if (eventCheck.rows.length === 0) {
        throw new NotFoundException(
          'Event tidak ditemukan atau Anda bukan admin komunitas ini',
        );
      }

      // Build dynamic update query
      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updateEventDto.title !== undefined) {
        updates.push(`title = $${paramIndex++}`);
        values.push(updateEventDto.title);

        // Update slug if title changed
        updates.push(`slug = $${paramIndex++}`);
        values.push(slugify(updateEventDto.title));
      }

      if (updateEventDto.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(updateEventDto.description);
      }

      if (updateEventDto.price !== undefined) {
        updates.push(`price = $${paramIndex++}`);
        values.push(updateEventDto.price);
      }

      if (updateEventDto.quota !== undefined) {
        updates.push(`quota = $${paramIndex++}`);
        values.push(updateEventDto.quota);
      }

      if (updateEventDto.event_date !== undefined) {
        updates.push(`event_date = $${paramIndex++}`);
        values.push(updateEventDto.event_date);
      }

      if (updateEventDto.location !== undefined) {
        updates.push(`location = $${paramIndex++}`);
        values.push(updateEventDto.location);
      }

      if (updateEventDto.location_coordinates !== undefined) {
        updates.push(`location_coordinates = $${paramIndex++}`);
        values.push(updateEventDto.location_coordinates);
      }

      if (updateEventDto.banner_url !== undefined) {
        updates.push(`banner_url = $${paramIndex++}`);
        values.push(updateEventDto.banner_url);
      }

      if (updateEventDto.is_featured !== undefined) {
        updates.push(`is_featured = $${paramIndex++}`);
        values.push(updateEventDto.is_featured);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await client.query(
        `UPDATE events SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING id, community_id, title, slug, description, price, quota, registered_count, event_date, location, location_coordinates, banner_url, status, is_featured, created_at`,
        values,
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Event tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async getParticipants(
    id: string,
    userId: string,
    status?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const client = await this.dbPool.connect();

    try {
      // Check if user is admin of the community
      const adminCheck = await client.query(
        `
        SELECT e.*, ca.user_id as admin_user_id
        FROM events e
        INNER JOIN community_admins ca ON e.community_id = ca.community_id
        WHERE e.id = $1 AND ca.user_id = $2
        `,
        [id, userId],
      );

      if (adminCheck.rows.length === 0) {
        throw new NotFoundException(
          'Event tidak ditemukan atau Anda bukan admin komunitas ini',
        );
      }

      const offset = (page - 1) * limit;

      let whereClause = 'WHERE t.event_id = $1';
      const params: any[] = [id];
      let paramIndex = 2;

      if (status) {
        whereClause += ` AND t.status = $${paramIndex++}`;
        params.push(status);
      }

      const queryStr = `
        SELECT 
          t.id as ticket_id,
          t.ticket_number,
          t.status as ticket_status,
          t.checked_in_at,
          u.id as user_id,
          u.name as user_name,
          u.email as user_email
        FROM tickets t
        INNER JOIN users u ON t.user_id = u.id
        ${whereClause}
        ORDER BY t.created_at ASC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;

      params.push(limit, offset);

      const result = await client.query(queryStr, params);

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM tickets t
        ${whereClause}
      `;

      const countResult = await client.query<{ total: string }>(
        countQuery,
        params.slice(0, paramIndex - 2),
      );
      const total = parseInt(countResult.rows[0].total);

      return {
        participants: result.rows.map((row) => ({
          ticket_id: row.ticket_id,
          ticket_number: row.ticket_number,
          user: {
            id: row.user_id,
            name: row.user_name,
            email: row.user_email,
          },
          status: row.ticket_status,
          checked_in_at: row.checked_in_at,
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

  async isCommunityAdmin(userId: string, eventId: string): Promise<boolean> {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query(
        `
        SELECT ca.*
        FROM community_admins ca
        INNER JOIN events e ON ca.community_id = e.community_id
        WHERE ca.user_id = $1 AND e.id = $2
        `,
        [userId, eventId],
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }
}
