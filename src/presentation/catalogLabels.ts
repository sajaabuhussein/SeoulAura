import type { SkinType } from '../domain/catalog/types.ts';

/** Display text for a skin type ("Acne-Prone" is written "Acne-prone" in the design). */
export function skinTypeLabel(type: SkinType): string {
  return type === 'Acne-Prone' ? 'Acne-prone' : type;
}
