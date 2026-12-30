/**
 * Marketing claims that have NOT been confirmed as true yet (approved answer Q3). Every flag
 * is `false`, so production hides the matching content; switch one on here, in one place,
 * once the owner confirms it.
 */
export interface Claims {
  /** Customer reviews section on Home. Off: `CatalogRepository.reviews()` returns `[]`. */
  readonly customerReviews: boolean;
  /** Star ratings on products. Off: `Product.rating` is removed, so UI and sorting ignore it. */
  readonly productRatings: boolean;
  /** The "50+ happy customers" statistic on About. */
  readonly happyCustomersStat: boolean;
  /** The "born in (the heart of) Seoul" wording. */
  readonly bornInSeoul: boolean;
  /** The "hand-picked and tested by our experts" wording. */
  readonly testedByExperts: boolean;
  /** The "What to expect" week-by-week effect timelines on the quiz results. */
  readonly quizResultTimelines: boolean;
}

export const CLAIMS: Claims = {
  customerReviews: false,
  productRatings: false,
  happyCustomersStat: false,
  bornInSeoul: false,
  testedByExperts: false,
  quizResultTimelines: false,
};
