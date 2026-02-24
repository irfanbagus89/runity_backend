import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { SuspendUserDto } from './dto/suspend-user.dto';

@Injectable()
export class AdminService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async getDashboard() {
    const client = await this.dbPool.connect();

    try {
      // Get overview stats
      const overviewResult = await client.query<{
        total_users: string;
        total_communities: string;
        total_events: string;
        total_transactions: string;
        total_revenue: string;
      }>(
        `
        SELECT 
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM communities) as total_communities,
          (SELECT COUNT(*) FROM events) as total_events,
          (SELECT COUNT(*) FROM transactions WHERE status = 'SUCCESS') as total_transactions,
          COALESCE(SUM(amount), 0) as total_revenue
        FROM (SELECT 1) as dummy
        `,
        [],
      );

      const overview = overviewResult.rows[0];

      // Get transactions stats
      const transactionsResult = await client.query<{
        today: string;
        this_week: string;
        this_month: string;
      }>(
        `
        SELECT 
          COUNT(*) FILTER (WHERE DATE(payment_date) = CURRENT_DATE) as today,
          COUNT(*) FILTER (WHERE payment_date >= DATE_TRUNC('week', CURRENT_DATE)) as this_week,
          COUNT(*) FILTER (WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE)) as this_month
        FROM transactions
        WHERE status = 'SUCCESS'
        `,
        [],
      );

      const transactions = transactionsResult.rows[0];

      // Get events stats
      const eventsResult = await client.query<{
        active: string;
        upcoming: string;
        completed: string;
      }>(
        `
        SELECT 
          COUNT(*) FILTER (WHERE status IN ('OPEN_REGISTRATION', 'ONGOING')) as active,
          COUNT(*) FILTER (WHERE event_date > NOW() AND status = 'OPEN_REGISTRATION') as upcoming,
          COUNT(*) FILTER (WHERE status = 'COMPLETED') as completed
        FROM events
        `,
        [],
      );

      const events = eventsResult.rows[0];

      // Get revenue chart data (last 7 days)
      const revenueChartResult = await client.query<{
        date: string;
        amount: string;
      }>(
        `
        SELECT 
          DATE(payment_date) as date,
          SUM(amount) as amount
        FROM transactions
        WHERE status = 'SUCCESS' 
          AND payment_date >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY DATE(payment_date)
        ORDER BY DATE(payment_date) ASC
        `,
        [],
      );

      return {
        overview: {
          total_users: parseInt(overview.total_users),
          total_communities: parseInt(overview.total_communities),
          total_events: parseInt(overview.total_events),
          total_transactions: parseInt(overview.total_transactions),
          total_revenue: parseFloat(overview.total_revenue),
        },
        transactions: {
          today: parseInt(transactions.today),
          this_week: parseInt(transactions.this_week),
          this_month: parseInt(transactions.this_month),
        },
        events: {
          active: parseInt(events.active),
          upcoming: parseInt(events.upcoming),
          completed: parseInt(events.completed),
        },
        revenue_chart: revenueChartResult.rows.map((row) => ({
          date: row.date,
          amount: parseFloat(row.amount),
        })),
      };
    } finally {
      client.release();
    }
  }

  async getPendingCommunities() {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        created_at: Date;
      }>(
        `
        SELECT id, name, slug, description, created_at
        FROM communities
        WHERE verification_status = 'PENDING'
        ORDER BY created_at ASC
        `,
        [],
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  async approveCommunity(id: string) {
    const client = await this.dbPool.connect();

    try {
      await client.query(
        'UPDATE communities SET verification_status = $1, updated_at = NOW() WHERE id = $2',
        ['APPROVED', id],
      );

      return { success: true };
    } finally {
      client.release();
    }
  }

  async rejectCommunity(id: string) {
    const client = await this.dbPool.connect();

    try {
      await client.query(
        'UPDATE communities SET verification_status = $1, updated_at = NOW() WHERE id = $2',
        ['REJECTED', id],
      );

      return { success: true };
    } finally {
      client.release();
    }
  }

  async getPendingEvents() {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        title: string;
        community_name: string;
        community_slug: string;
        community_verification_status: string;
        event_date: Date;
        quota: number;
        price: number;
        created_at: Date;
      }>(
        `
        SELECT 
          e.id,
          e.title,
          c.name as community_name,
          c.slug as community_slug,
          c.verification_status as community_verification_status,
          e.event_date,
          e.quota,
          e.price,
          e.created_at
        FROM events e
        INNER JOIN communities c ON e.community_id = c.id
        WHERE e.status = 'PENDING_APPROVAL'
        ORDER BY e.created_at ASC
        `,
        [],
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  async approveEvent(id: string) {
    const client = await this.dbPool.connect();

    try {
      await client.query(
        'UPDATE events SET status = $1, updated_at = NOW() WHERE id = $2',
        ['APPROVED', id],
      );

      return { success: true };
    } finally {
      client.release();
    }
  }

  async getAllTransactions(
    status?: string,
    dateFrom?: string,
    dateTo?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const client = await this.dbPool.connect();

    try {
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (status) {
        whereClause += ` AND status = $${paramIndex++}`;
        params.push(status);
      }

      if (dateFrom) {
        whereClause += ` AND payment_date >= $${paramIndex++}`;
        params.push(dateFrom);
      }

      if (dateTo) {
        whereClause += ` AND payment_date <= $${paramIndex++}`;
        params.push(dateTo);
      }

      const queryStr = `
        SELECT 
          tr.id,
          tr.order_id,
          tr.amount,
          tr.status,
          tr.payment_method,
          tr.payment_date,
          u.name as user_name,
          u.email as user_email,
          e.title as event_title
        FROM transactions tr
        INNER JOIN users u ON tr.user_id = u.id
        INNER JOIN events e ON tr.event_id = e.id
        ${whereClause}
        ORDER BY tr.created_at DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;

      params.push(limit, offset);

      const result = await client.query(queryStr, params);

      // Get total count
      const countQueryStr = `
        SELECT COUNT(*) as total
        FROM transactions tr
        ${whereClause}
      `;

      const countResult = await client.query<{ total: string }>(
        countQueryStr,
        params.slice(0, paramIndex - 2),
      );
      const total = parseInt(countResult.rows[0].total);

      return {
        transactions: result.rows.map((row) => ({
          id: row.id,
          order_id: row.order_id,
          amount: row.amount,
          status: row.status,
          payment_method: row.payment_method,
          payment_date: row.payment_date,
          user: {
            name: row.user_name,
            email: row.user_email,
          },
          event: {
            title: row.event_title,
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

  async suspendUser(id: string, suspendUserDto: SuspendUserDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if user exists
      const userResult = await client.query<{ id: string }>(
        'SELECT id FROM users WHERE id = $1',
        [id],
      );

      if (userResult.rows.length === 0) {
        throw new NotFoundException('User tidak ditemukan');
      }

      // Update user is_active to false
      await client.query('UPDATE users SET is_active = false, alasan = $2 WHERE id = $1', [
        id,
        suspendUserDto.reason,
      ]);

      return { success: true };
    } finally {
      client.release();
    }
  }
}
