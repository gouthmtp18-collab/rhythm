import { ZodError } from "zod";

const formatIssues = (issues = []) =>
  issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));

/**
 * Express 5 middleware validating request body, params, and query against Zod schemas.
 */
const validateRequest = ({ body, params, query } = {}) => {
  return (req, res, next) => {
    try {
      if (params) {
        const parsedParams = params.parse(req.params || {});
        Object.assign(req.params, parsedParams);
      }

      if (query) {
        const parsedQuery = query.parse(req.query || {});
        req.validatedQuery = parsedQuery;
      }

      if (body) {
        req.body = body.parse(req.body ?? {});
      }

      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.issues || [];
        const firstMessage = issues[0]?.message || "Validation failed";
        return res.status(400).json({
          success: false,
          message: firstMessage,
          errors: formatIssues(issues),
        });
      }

      return next(error);
    }
  };
};

export { validateRequest };
export default validateRequest;
