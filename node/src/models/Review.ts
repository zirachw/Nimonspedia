import { DatabaseService } from "../services/DatabaseService.js";

interface ReviewPhoto {
  id: number;
  photo_path: string;
  display_order: number;
}

interface ReviewData {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number;
  user_name: string;
  order_id: number;
  rating: number;
  comment: string | null;
  seller_response: string | null;
  admin_response: string | null;
  is_visible: boolean;
  is_moderated: boolean;
  created_at: Date;
  updated_at: Date;
  photos?: ReviewPhoto[];
}

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class Review {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async findAllForAdmin(
    page: number = 1,
    limit: number = 10,
    search: string = ""
  ): Promise<PaginatedResult<ReviewData>> {
    const offset = (page - 1) * limit;
    const searchPattern = `%${search}%`;

    const params: any[] = [];
    let whereClause = "";

    if (search) {
      whereClause = `WHERE (u.full_name ILIKE $1 OR p.name ILIKE $1 OR pr.comment ILIKE $1)`;
      params.push(searchPattern);
    }

    const countQuery = `
      SELECT COUNT(*)
      FROM product_reviews pr
      JOIN users u ON pr.user_id = u.id
      JOIN order_items oi ON pr.order_id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      ${whereClause}`;

    const countResult = await this.db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    const reviewQuery = `
      SELECT
        pr.*,
        u.full_name as user_name,
        p.name as product_name,
        p.id as product_id
      FROM product_reviews pr
      JOIN users u ON pr.user_id = u.id
      JOIN order_items oi ON pr.order_id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      ${whereClause}
      ORDER BY pr.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const reviewResult = await this.db.query(reviewQuery, params);

    if (reviewResult.rows.length === 0) {
      return {
        data: [],
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    const reviewIds = reviewResult.rows.map((row: any) => row.id);

    const photosQuery = `
      SELECT review_id, id, photo_path, display_order
      FROM review_photos
      WHERE review_id = ANY($1)
      ORDER BY review_id, display_order`;

    const photosResult = await this.db.query(photosQuery, [reviewIds]);

    const photosMap = new Map<number, ReviewPhoto[]>();
    for (const row of photosResult.rows) {
      if (!photosMap.has(row.review_id)) {
        photosMap.set(row.review_id, []);
      }
      photosMap.get(row.review_id)!.push({
        id: row.id,
        photo_path: row.photo_path,
        display_order: row.display_order,
      });
    }

    const reviews: ReviewData[] = reviewResult.rows.map((row: any) => ({
      id: row.id,
      product_id: row.product_id,
      product_name: row.product_name,
      user_id: row.user_id,
      user_name: row.user_name,
      order_id: row.order_id,
      rating: row.rating,
      comment: row.comment,
      seller_response: row.seller_response,
      admin_response: row.admin_response,
      is_visible: row.is_visible,
      is_moderated: row.is_moderated,
      created_at: row.created_at,
      updated_at: row.updated_at,
      photos: photosMap.get(row.id) || [],
    }));

    return {
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async hideReview(reviewId: number): Promise<boolean> {
    const query = `
      UPDATE product_reviews
      SET is_visible = false,
          is_moderated = true,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1`;

    const result = await this.db.query(query, [reviewId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  async showReview(reviewId: number): Promise<boolean> {
    const query = `
      UPDATE product_reviews
      SET is_visible = true,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1`;

    const result = await this.db.query(query, [reviewId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  async addAdminResponse(reviewId: number, response: string): Promise<boolean> {
    const query = `
      UPDATE product_reviews
      SET admin_response = $1,
          is_moderated = true,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2`;

    const result = await this.db.query(query, [response, reviewId]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}
