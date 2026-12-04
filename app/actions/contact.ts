'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(100, 'Your name is too long.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(200, 'Your email address is too long.'),
  subject: z
    .string()
    .trim()
    .min(3, 'Please add a subject.')
    .max(150, 'Your subject is too long.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please write a little more.')
    .max(2000, 'Your message is too long.'),
});

export async function submitContactAction(
  formData: FormData,
): Promise<{ success?: true; error?: string }> {
  try {
    const honeypot = formData.get('website');
    if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
      return { success: true };
    }

    const parsed = contactSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      subject: formData.get('subject'),
      message: formData.get('message'),
    });

    if (!parsed.success) {
      return {
        error: parsed.error.issues[0]?.message ?? 'Please check the form and try again.',
      };
    }

    const { name, email, subject, message } = parsed.data;
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recentMessages = await prisma.contactMessage.count({
      where: { email, createdAt: { gte: oneHourAgo } },
    });

    if (recentMessages >= 3) {
      return { error: 'Too many messages. Please try again later.' };
    }

    await prisma.contactMessage.create({
      data: { name, email, subject, message },
    });

    return { success: true };
  } catch {
    return { error: 'Something went wrong. Please try again.' };
  }
}
