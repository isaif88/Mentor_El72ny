import { z } from 'zod';

export const applyMentorSchema = z.object({
  motivation: z.string().trim().min(10, 'Motivation must be at least 10 characters').max(2000),
});

export const startAssessmentSchema = z.object({
  proctoringConsent: z.boolean().default(false),
});

export const submitAssessmentSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.string().max(5000),
      })
    )
    .min(1),
});

export const uploadRecordingSchema = z.object({
  kind: z.enum(['SCREEN', 'CAMERA']),
  mimeType: z.enum(['video/webm', 'video/mp4']),
  dataBase64: z.string().min(1),
});

export const createAssessmentSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional(),
  timeLimitMinutes: z.coerce.number().int().min(5).max(240).default(60),
  passingScore: z.coerce.number().int().min(1).max(100).default(70),
  proctoringPolicy: z.enum(['REQUIRED', 'OPTIONAL', 'DISABLED']).default('OPTIONAL'),
  questions: z
    .array(
      z.object({
        category: z.string().trim().min(1).max(60),
        prompt: z.string().trim().min(5).max(2000),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string().optional(),
        points: z.coerce.number().int().min(1).max(100).default(10),
        isObjective: z.boolean().default(true),
      })
    )
    .min(1),
});
