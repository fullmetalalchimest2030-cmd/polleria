import express, { Application, Router } from 'express';

/**
 * HTTP server wrapper around Express.
 * Modules register their routers here.
 */
export class HttpServer {
  private readonly app: Application;

  constructor() {
    this.app = express();
    this.setupMiddleware();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  registerRouter(prefix: string, router: Router): void {
    this.app.use(prefix, router);
  }

  listen(port: number, callback?: () => void): void {
    this.app.listen(port, callback);
  }

  getApp(): Application {
    return this.app;
  }
}
