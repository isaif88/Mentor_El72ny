import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function blockInContestMode(_req, _res, next) {
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: 'contestMode' },
      select: { value: true },
    });

    if (setting?.value === 'true') {
      return next(
        new AppError(
          403,
          'CONTEST_MODE_ACTIVE',
          'This action is disabled while Contest Mode is active'
        )
      );
    }

    return next();
  } catch (err) {
    return next(err);
  }
}

export default blockInContestMode;
