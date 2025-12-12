import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/Layout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import TextArea from '@/components/ui/TextArea';
import Modal from '@/components/ui/Modal';
import Toast from '@/components/ui/Toast';
import Pagination from '@/components/ui/Pagination';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import type { Review, ReviewsResponse } from '@/types/admin';

export default function ReviewManagement() {
  const { loading: authLoading } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [responseText, setResponseText] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<Set<number>>(new Set());

  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await api.get<ReviewsResponse>('/admin/reviews', {
        params: { page: currentPage, limit: 5, search },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setReviews(response.data.data.reviews);
        setTotalPages(response.data.data.pagination.totalPages);
        setTotalReviews(response.data.data.pagination.total);
      }
    } catch (error) {
      showToast('Failed to load reviews', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReviews();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchReviews]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  const handleHideReview = async (reviewId: number) => {
    if (!confirm('Are you sure you want to hide this review?')) return;

    try {
      setActionLoading(prev => new Set(prev).add(reviewId));
      const token = localStorage.getItem('admin_token');
      const response = await api.post(
        `/admin/reviews/${reviewId}/hide`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        showToast('Review hidden successfully', 'success');
        fetchReviews();
      }
    } catch (error) {
      showToast('Failed to hide review', 'error');
    } finally {
      setActionLoading(prev => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
    }
  };

  const handleShowReview = async (reviewId: number) => {
    try {
      setActionLoading(prev => new Set(prev).add(reviewId));
      const token = localStorage.getItem('admin_token');
      const response = await api.post(
        `/admin/reviews/${reviewId}/show`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        showToast('Review shown successfully', 'success');
        fetchReviews();
      }
    } catch (error) {
      showToast('Failed to show review', 'error');
    } finally {
      setActionLoading(prev => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
    }
  };

  const handleOpenResponseModal = (review: Review) => {
    setSelectedReview(review);
    setResponseText(review.admin_response || '');
    setShowResponseModal(true);
  };

  const handleSubmitResponse = async () => {
    if (!selectedReview || !responseText.trim()) {
      showToast('Please enter a response', 'error');
      return;
    }

    if (responseText.length > 500) {
      showToast('Response must not exceed 500 characters', 'error');
      return;
    }

    try {
      setActionLoading(prev => new Set(prev).add(selectedReview.id));
      const token = localStorage.getItem('admin_token');
      const response = await api.post(
        `/admin/reviews/${selectedReview.id}/response`,
        { response: responseText },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        showToast('Response submitted successfully', 'success');
        setShowResponseModal(false);
        setSelectedReview(null);
        setResponseText('');
        fetchReviews();
      }
    } catch (error) {
      showToast('Failed to submit response', 'error');
    } finally {
      setActionLoading(prev => {
        const next = new Set(prev);
        next.delete(selectedReview.id);
        return next;
      });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-4 h-4 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
          </svg>
        ))}
      </div>
    );
  };

  const renderSkeleton = () => (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="h-9 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
          <div className="h-5 w-96 bg-gray-200 rounded animate-pulse"></div>
        </div>

        <div className="mb-6">
          <div className="h-11 w-full bg-white border-2 border-border rounded-lg"></div>
        </div>

        <div className="space-y-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-4 flex-1">
                  <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse"></div>
                  <div className="flex-1">
                    <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-4 w-48 bg-gray-200 rounded animate-pulse mb-1"></div>
                    <div className="h-4 w-40 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="h-6 w-16 bg-gray-200 rounded-full animate-pulse"></div>
                </div>
              </div>
              <div className="h-4 w-32 bg-gray-200 rounded animate-pulse mb-3"></div>
              <div className="h-16 w-full bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="flex gap-3 pt-4 border-t border-border justify-end">
                <div className="h-8 w-24 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-8 w-28 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );

  if (authLoading || loading) {
    return renderSkeleton();
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-text mb-2">Review Management</h1>
          <p className="text-text-light">Moderate product reviews and respond to customer feedback</p>
        </div>

        <div className="mb-6">
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by user, product, or comment..."
            className="w-full bg-white"
          />
        </div>

        {reviews.length > 0 ? (
          <>
            <div className="mb-4 text-text-light">
              Showing {reviews.length} of {totalReviews} reviews
            </div>

            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex gap-4 flex-1">
                      <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-semibold">
                        {review.user_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-text">{review.user_name}</p>
                        <p className="text-sm text-text-light">
                          Product:{' '}
                          <a
                            href={`/products/${review.product_id}`}
                            className="text-primary hover:underline"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {review.product_name}
                          </a>
                        </p>
                        <p className="text-sm text-text-lighter">
                          {new Date(review.created_at).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                      {review.is_visible ? (
                        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                          Visible
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-semibold rounded-full">
                          Hidden
                        </span>
                      )}
                      {review.is_moderated && (
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                          Moderated
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">{renderStars(review.rating)}</div>

                  {review.comment && (
                    <div className="text-text-light mb-4 whitespace-pre-wrap">{review.comment}</div>
                  )}

                  {review.photos && review.photos.length > 0 && (
                    <div className="flex gap-2 mb-4 flex-wrap">
                      {review.photos.map((photo) => (
                        <img
                          key={photo.id}
                          src={photo.photo_path}
                          alt="Review photo"
                          className="w-24 h-24 object-cover rounded"
                        />
                      ))}
                    </div>
                  )}

                  {review.seller_response && (
                    <div className="border-l-4 border-blue-500 pl-4 py-2 mb-4 bg-blue-50">
                      <div className="font-semibold text-sm text-blue-900 mb-1">Seller Response</div>
                      <div className="text-text-light whitespace-pre-wrap">{review.seller_response}</div>
                    </div>
                  )}

                  {review.admin_response && (
                    <div className="border-l-4 border-primary pl-4 py-2 mb-4 bg-primary/5">
                      <div className="font-semibold text-sm text-primary mb-1">Admin Response</div>
                      <div className="text-text-light whitespace-pre-wrap">{review.admin_response}</div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4 border-t border-border justify-end">
                    {review.is_visible ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleHideReview(review.id)}
                        disabled={actionLoading.has(review.id)}
                      >
                        Hide Review
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleShowReview(review.id)}
                        disabled={actionLoading.has(review.id)}
                      >
                        Show Review
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenResponseModal(review)}
                      disabled={actionLoading.has(review.id)}
                    >
                      {review.admin_response ? 'Update' : 'Add'} Response
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8">
                <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-6xl mb-4">⭐</div>
            <h3 className="text-xl font-semibold text-text mb-2">No reviews found</h3>
            <p className="text-text-light">
              {search ? 'Try a different search query' : 'No reviews have been submitted yet'}
            </p>
          </div>
        )}
      </div>

      {showResponseModal && selectedReview && (
        <Modal
          isOpen={showResponseModal}
          onClose={() => {
            setShowResponseModal(false);
            setSelectedReview(null);
            setResponseText('');
          }}
          title={selectedReview.admin_response ? 'Update Admin Response' : 'Add Admin Response'}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text mb-2">Your Response</label>
              <TextArea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write your response to this review..."
                rows={4}
                maxLength={500}
              />
              <div className="text-sm text-text-lighter mt-1 text-right">
                {responseText.length}/500
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowResponseModal(false);
                  setSelectedReview(null);
                  setResponseText('');
                }}
                disabled={selectedReview ? actionLoading.has(selectedReview.id) : false}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmitResponse}
                disabled={(selectedReview ? actionLoading.has(selectedReview.id) : false) || !responseText.trim()}
              >
                {(selectedReview && actionLoading.has(selectedReview.id)) ? 'Submitting...' : 'Submit Response'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </Layout>
  );
}
