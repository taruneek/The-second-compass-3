import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import {
  RequestValidationError,
  validateFeedbackBody,
  type FeedbackRating,
  type FeedbackTargetType,
} from '../validation.ts';

export interface StoredFeedbackRecord {
  targetType: FeedbackTargetType;
  targetId: string;
  rating: FeedbackRating;
  comment: string;
  createdAt: string;
}

export interface FeedbackStore {
  record: (entry: StoredFeedbackRecord) => void;
  getAll: () => StoredFeedbackRecord[];
}

export function createInMemoryFeedbackStore(maxEntries = 500): FeedbackStore {
  const records: StoredFeedbackRecord[] = [];
  return {
    record(entry) {
      records.push(entry);
      if (records.length > maxEntries) {
        records.shift();
      }
    },
    getAll() {
      return [...records];
    },
  };
}

export interface FeedbackRouterDeps {
  limiter: RequestHandler;
  store?: FeedbackStore;
}

export function createFeedbackRouter(deps: FeedbackRouterDeps): Router {
  const router = Router();
  const store = deps.store ?? createInMemoryFeedbackStore();

  router.post('/feedback', deps.limiter, (req: Request, res: Response) => {
    try {
      const { targetType, targetId, rating, comment } = validateFeedbackBody(
        req.body
      );

      store.record({
        targetType,
        targetId,
        rating,
        comment,
        createdAt: new Date().toISOString(),
      });

      // Log only aggregate metadata—never log student-written comments or PII.
      console.info(
        `[Feedback] targetType=${targetType} rating=${rating} hasComment=${comment.length > 0}`
      );

      res.status(201).json({ ok: true });
    } catch (err) {
      if (err instanceof RequestValidationError) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Could not save feedback right now.' });
    }
  });

  return router;
}
