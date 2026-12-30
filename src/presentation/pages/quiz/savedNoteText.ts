import type { QuizLanguage } from '../../../domain/quiz/content.ts';

/** Copy of the "saved on this device" note under the results (not part of the extracted live-site strings). */
export const SAVED_NOTE: Readonly<Record<QuizLanguage, { readonly saved: string; readonly action: string; readonly deleted: string }>> = {
  en: {
    saved:
      'Your answers are saved on this device only, so you can see your routine again later. Your answer about pregnancy is never saved; we will ask it again.',
    action: 'Delete saved answers',
    deleted: 'Your saved answers were deleted from this device.',
  },
  ar: {
    saved:
      'تُحفظ إجاباتك على هذا الجهاز فقط لتتمكنين من رؤية روتينك لاحقاً. لا نحفظ إجابتك عن الحمل أبداً، وسنسألك عنها من جديد.',
    action: 'حذف الإجابات المحفوظة',
    deleted: 'تم حذف إجاباتك المحفوظة من هذا الجهاز.',
  },
};
