import {
  CATEGORIES,
  SKIN_TYPES,
  isProductId,
  type Category,
  type SkinType,
} from '../../domain/catalog/types.ts';
import { err, ok, type Result } from '../../domain/result.ts';
import { isRecord } from '../storage/validate.ts';
import type { QuizContent, QuizOption, QuizQuestion } from '../../domain/quiz/content.ts';

/** A product record exactly as extracted from the legacy bundle. */
export interface RawProduct {
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly price: number;
  readonly image: string;
  readonly category: Category;
  readonly skinType: readonly SkinType[];
  readonly rating?: number | undefined;
  readonly description: string;
  readonly ingredients: readonly string[];
  readonly isBestSeller?: boolean | undefined;
  readonly isNew?: boolean | undefined;
}

export interface RawBrand {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export interface RawReview {
  readonly id: string;
  readonly user: string;
  readonly rating: 1 | 2 | 3 | 4 | 5;
  readonly comment: string;
}

type Check<T> = Result<T, string>;

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isTextList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

/** Accepts only absolute https URLs (no javascript:, data:, http:). */
export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === 'boolean';
}

export function validateRawProduct(value: unknown): Check<RawProduct> {
  if (!isRecord(value)) {
    return err('product is not an object');
  }
  const id = value.id;
  const label = isProductId(id) ? id : 'unknown id';
  const fail = (field: string): Check<RawProduct> => err(`product ${label}: invalid ${field}`);
  const price = value.price;
  const rating = value.rating;
  if (!isProductId(id)) return fail('id');
  if (!isText(value.name)) return fail('name');
  if (!isText(value.brand)) return fail('brand');
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || price > 1000) return fail('price');
  if (!isHttpsUrl(value.image)) return fail('image');
  if (!oneOf(CATEGORIES, value.category)) return fail('category');
  const skin = value.skinType;
  if (!Array.isArray(skin) || skin.length === 0 || !skin.every((entry) => oneOf(SKIN_TYPES, entry))) {
    return fail('skinType');
  }
  if (rating !== undefined && (typeof rating !== 'number' || rating < 0 || rating > 5)) return fail('rating');
  if (!isText(value.description)) return fail('description');
  if (!isTextList(value.ingredients)) return fail('ingredients');
  if (!isOptionalBoolean(value.isBestSeller)) return fail('isBestSeller');
  if (!isOptionalBoolean(value.isNew)) return fail('isNew');
  return ok(value as unknown as RawProduct);
}

export function validateRawBrand(value: unknown): Check<RawBrand> {
  if (
    !isRecord(value) ||
    !isProductId(value.id) ||
    !isText(value.name) ||
    !isText(value.description)
  ) {
    return err('invalid brand');
  }
  return ok(value as unknown as RawBrand);
}

export function validateRawReview(value: unknown): Check<RawReview> {
  if (
    !isRecord(value) ||
    !isText(value.id) ||
    !isText(value.user) ||
    !isText(value.comment) ||
    ![1, 2, 3, 4, 5].includes(value.rating as number)
  ) {
    return err('invalid review');
  }
  return ok(value as unknown as RawReview);
}

/** Validates every entry, failing on the first problem. */
export function validateAll<T>(
  values: unknown,
  validate: (value: unknown) => Check<T>,
  what: string,
): Check<T[]> {
  if (!Array.isArray(values)) {
    return err(`${what} is not a list`);
  }
  const valid: T[] = [];
  for (const value of values as unknown[]) {
    const checked = validate(value);
    if (!checked.ok) {
      return checked;
    }
    valid.push(checked.value);
  }
  return ok(valid);
}

function isOption(value: unknown): value is QuizOption {
  return (
    isRecord(value) &&
    isText(value.id) &&
    isRecord(value.text) &&
    isText(value.text.en) &&
    isText(value.text.ar)
  );
}

function isQuestion(value: unknown): value is QuizQuestion {
  return (
    isRecord(value) &&
    isText(value.id) &&
    isRecord(value.text) &&
    isText(value.text.en) &&
    isText(value.text.ar) &&
    Array.isArray(value.options) &&
    value.options.length > 0 &&
    value.options.every(isOption)
  );
}

const isStringMap = (value: unknown): value is Record<string, string> =>
  isRecord(value) && Object.values(value).every(isText);

function sameKeySet(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b);
}

/** Structural check of the quiz copy; both languages must define the same string keys. */
export function validateQuizContent(value: unknown): Check<QuizContent> {
  if (!isRecord(value)) {
    return err('quiz content is not an object');
  }
  const goals = value.goals;
  const strings = value.strings;
  const sameKeys =
    isRecord(strings) &&
    isStringMap(strings.en) &&
    isStringMap(strings.ar) &&
    sameKeySet(strings.en, strings.ar);
  if (
    !Array.isArray(value.questions) ||
    value.questions.length !== 9 ||
    !value.questions.every(isQuestion) ||
    !isRecord(goals) ||
    !Object.values(goals).every(isOption) ||
    !isTextList(value.goalOrder) ||
    !isOption(value.noneOption) ||
    !sameKeys
  ) {
    return err('invalid quiz content');
  }
  return ok(value as unknown as QuizContent);
}
