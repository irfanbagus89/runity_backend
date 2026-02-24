import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async create(userId: string, createReviewDto: CreateReviewDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if user has purchased ticket for this event
      const ticketCheck = await client.query(
        `
        SELECT t.*
        FROM tickets t
        INNER JOIN transactions tr ON t.transaction_id = tr.id
        WHERE t.user_id = $1 AND tr.event_id = $2 AND tr.status = 'SUCCESS'
        `,
        [userId, createReviewDto.event_id],
      );

      if (ticketCheck.rows.length === 0) {
        throw new BadRequestException(
          'Anda belum membeli tiket untuk event ini',
        );
      }

      // Check if user already reviewed this event
      const existingReview = await client.query<{ id: string }>(
        'SELECT id FROM reviews WHERE user_id = $1 AND event_id = $2',
        [userId, createReviewDto.event_id],
      );

      if (existingReview.rows.length > 0) {
        throw new BadRequestException(
          'Anda sudah memberikan review untuk event ini',
        );
      }

      // Create review
      const result = await client.query<{
        id: string;
        user_id: string;
        event_id: string;
        rating: number;
        comment: string | null;
        created_at: Date;
      }>(
        `INSERT INTO reviews (user_id, event_id, rating, comment)
         VALUES ($1, $2, $3, $4)
         RETURNING id, user_id, event_id, rating, comment, created_at`,
        [
          userId,
          createReviewDto.event_id,
          createReviewDto.rating,
          createReviewDto.comment || null,
        ],
      );

      // Get user data for response
      const userResult = await client.query<{
        id: string;
        name: string;
        avatar_url: string | null;
      }>('SELECT id, name, avatar_url FROM users WHERE id = $1', [userId]);

      const user = userResult.rows[0];

      return {
        id: result.rows[0].id,
        event_id: result.rows[0].event_id,
        rating: result.rows[0].rating,
        comment: result.rows[0].comment,
        user: {
          id: user.id,
          name: user.name,
          avatar_url: user.avatar_url,
        },
        created_at: result.rows[0].created_at,
      };
    } finally {
      client.release();
    }
  }

  async getEventReviews(eventId: string, page: number = 1, limit: number = 10) {
    const client = await this.dbPool.connect();

    try {
      const offset = (page - 1) * limit;

      // Get reviews
      const reviewsResult = await client.query<{
        id: string;
        rating: number;
        comment: string | null;
        created_at: Date;
        user_id: string;
        user_name: string;
        user_avatar_url: string | null;
      }>(
        `
        SELECT 
          r.id,
          r.rating,
          r.comment,
          r.created_at,
          r.user_id,
          u.name as user_name,
          u.avatar_url as user_avatar_url
        FROM reviews r
        INNER JOIN users u ON r.user_id = u.id
        WHERE r.event_id = $1
        ORDER BY r.created_at DESC
        LIMIT $2 OFFSET $3
        `,
        [eventId, limit, offset],
      );

      // Get total count
      const countResult = await client.query<{ count: string }>(
        'SELECT COUNT(*) as count FROM reviews WHERE event_id = $1',
        [eventId],
      );
      const total = parseInt(countResult.rows[0].count);

      // Calculate rating distribution
      const ratingDistResult = await client.query<{
        rating: string;
        count: string;
      }>(
        `
        SELECT rating, COUNT(*) as count
        FROM reviews
        WHERE event_id = $1
        GROUP BY rating
        `,
        [eventId],
      );

      const ratingDistribution: Record<string, number> = {
        '1': 0,
        '2': 0,
        '3': 0,
        '4': 0,
        '5': 0,
      };

      for (const row of ratingDistResult.rows) {
        ratingDistribution[row.rating] = parseInt(row.count);
      }

      // Calculate average rating
      const avgRatingResult = await client.query<{ avg_rating: string }>(
        'SELECT COALESCE(AVG(rating), 0) as avg_rating FROM reviews WHERE event_id = $1',
        [eventId],
      );

      const averageRating = parseFloat(avgRatingResult.rows[0].avg_rating);

      return {
        reviews: reviewsResult.rows.map((row) => ({
          id: row.id,
          rating: row.rating,
          comment: row.comment,
          user: {
            name: row.user_name,
            avatar_url: row.user_avatar_url,
          },
          created_at: row.created_at,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        summary: {
          average_rating: averageRating,
          total_reviews: total,
          rating_distribution: ratingDistribution,
        },
      };
    } finally {
      client.release();
    }
  }
}
