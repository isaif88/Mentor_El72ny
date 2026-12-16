import { AppError } from '../utils/AppError.js';

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const errors = [];

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: part,
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', errors));
    }

    return next();
  };
}

export default validate;
