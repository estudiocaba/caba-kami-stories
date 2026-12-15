// Instagram admite como máximo 5 hashtags por publicación (norma de Camila, 15 dic 2026).
// Freno de seguridad: aunque una ficha traiga más, solo se usan los 5 primeros.
export const MAX_HASHTAGS = 5;
export const cincoHashtags = h => (String(h ?? '').match(/#[\p{L}\p{N}_]+/gu) ?? []).slice(0, MAX_HASHTAGS).join(' ');
