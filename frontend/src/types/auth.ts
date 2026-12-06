export type AuthMode = 'login' | 'register';
export type LoginMethod = 'email' | 'mobile';
export type UserRole = 'farmer' | 'buyer';

export type LanguageCode = 'en' | 'hi' | 'pa' | 'mr' | 'gu' | 'ta' | 'te' | 'kn' | 'ml' | 'bn' | 'or';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}
