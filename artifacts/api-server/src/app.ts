import express, { type Express, type ErrorRequestHandler } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from "./middlewares/clerkProxyMiddleware";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(express.json({ limit: "350kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use("/api", router);
// Avoid Express's default parser-error logging, which can include submitted text.
const safeError: ErrorRequestHandler = (error, req, res, _next) => {
  if (res.headersSent) { res.end(); return; }
  req.log.warn({ event: "request_rejected", category: error instanceof Error ? error.name : "UnknownFailure" }, "Request could not be processed");
  const status = error?.status === 413 ? 413 : error instanceof SyntaxError ? 400 : 500;
  res.status(status).json({
    code: status === 413 ? "BODY_LIMIT" : "INVALID_REQUEST",
    error: status === 413 ? "This request is too large. Use shorter text or a file of at most 5 MiB." : "This request could not be processed. Check the input and retry; other entries are kept.",
  });
};
app.use(safeError);

export default app;
