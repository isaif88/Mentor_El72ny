import { z } from 'zod';

const fullNameRegex = /^[\p{L}'-]{2,}(\s+[\p{L}'-]{2,})+$/u;
const usernameRegex = /^[a-zA-Z0-9_.]{3,30}$/;
const telegramRegex = /^@?[a-zA-Z0-9_]{5,32}$/;

function isValidPhone(val) {
  if (!val) return true;
  if (!/^\+?[0-9\s\-()]{8,20}$/.test(val)) return false;
  const digits = val.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

function isValidOptionalUrl(val, allowedPrefixes = ['http://', 'https://']) {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return allowedPrefixes.some((p) => parsed.href.startsWith(p));
  } catch {
    return false;
  }
}

export const updateUserProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(5, 'Full name is required')
      .max(100, 'Full name is too long')
      .refine((v) => fullNameRegex.test(v), {
        message: 'Full name must have at least two names, each at least 2 characters',
      }),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must not exceed 30 characters')
      .regex(usernameRegex, 'Username may only contain letters, numbers, underscores, and dots')
      .transform((v) => v.toLowerCase()),
    bio: z.string().trim().max(500, 'Bio must not exceed 500 characters').optional().nullable(),
    university: z.string().trim().max(150, 'University is too long').optional().nullable(),
    major: z.string().trim().max(150, 'Major is too long').optional().nullable(),
    academicYear: z
      .enum(['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Graduate', ''])
      .optional()
      .nullable(),
    city: z.string().trim().max(100, 'City is too long').optional().nullable(),
    phone: z
      .string()
      .trim()
      .max(20, 'Phone number is too long')
      .optional()
      .nullable()
      .refine((v) => isValidPhone(v), {
        message: 'Phone number must be 8 to 15 digits (optional + prefix)',
      }),
    telegram: z
      .string()
      .trim()
      .max(33, 'Telegram handle is too long')
      .optional()
      .nullable()
      .refine((v) => !v || telegramRegex.test(v), {
        message: 'Telegram handle must be 5 to 32 valid username characters',
      }),
    githubUrl: z
      .string()
      .trim()
      .max(255, 'GitHub URL is too long')
      .optional()
      .nullable()
      .refine(
        (v) =>
          isValidOptionalUrl(v, [
            'https://github.com/',
            'https://www.github.com/',
            'http://github.com/',
            'http://www.github.com/',
          ]),
        {
          message: 'GitHub URL must be a valid https://github.com/... link',
        }
      ),
    linkedinUrl: z
      .string()
      .trim()
      .max(255, 'LinkedIn URL is too long')
      .optional()
      .nullable()
      .refine(
        (v) =>
          isValidOptionalUrl(v, [
            'https://linkedin.com/',
            'https://www.linkedin.com/',
            'http://linkedin.com/',
            'http://www.linkedin.com/',
          ]),
        {
          message: 'LinkedIn URL must be a valid https://www.linkedin.com/... link',
        }
      ),
    avatar: z
      .string()
      .max(3_000_000, 'Avatar image is too large')
      .optional()
      .nullable()
      .refine(
        (v) =>
          !v ||
          v.startsWith('data:image/') ||
          isValidOptionalUrl(v, ['https://', 'http://']),
        { message: 'Avatar must be a valid image data URI or URL' }
      ),
    avatarPreset: z.enum(['teal', 'indigo', 'amber', 'sky']).optional(),
    preferredLanguage: z.enum(['CPP', 'JAVA', 'PYTHON']).optional(),
    goal: z.enum(['LEARN_FROM_ZERO', 'PREPARE_ICPC', 'IMPROVE_RATING']).optional(),
    level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  })
  .strict();
