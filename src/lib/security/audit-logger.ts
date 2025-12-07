/**
 * Security Event Logging Utility
 * Tracks authentication, authorization, and security-related events
 */

export type SecurityEventType =
  | "AUTH_SUCCESS"
  | "AUTH_FAILED"
  | "AUTH_LOCKOUT"
  | "PERMISSION_DENIED"
  | "SUSPICIOUS_ACTIVITY"
  | "FILE_UPLOAD"
  | "FILE_DELETE"
  | "ADMIN_ACTION"
  | "RATE_LIMIT_EXCEEDED"
  | "PATH_TRAVERSAL_ATTEMPT"
  | "INVALID_INPUT";

export interface SecurityEvent {
  type: SecurityEventType;
  userId?: string;
  ip?: string;
  userAgent?: string;
  details: Record<string, any>;
  timestamp: Date;
  severity: "low" | "medium" | "high" | "critical";
}

class SecurityLogger {
  private events: SecurityEvent[] = [];
  private readonly MAX_EVENTS = 10000;

  log(event: Omit<SecurityEvent, "timestamp">): void {
    const fullEvent: SecurityEvent = {
      ...event,
      timestamp: new Date(),
    };

    // In production, send to monitoring service (DataDog, Sentry, CloudWatch, etc.)
    console.log("[SECURITY]", JSON.stringify(fullEvent));

    // Store in memory (in production, use Redis or database)
    this.events.push(fullEvent);

    // Prevent memory leak
    if (this.events.length > this.MAX_EVENTS) {
      this.events = this.events.slice(-this.MAX_EVENTS);
    }

    // Alert on critical events
    if (fullEvent.severity === "critical") {
      this.alertCritical(fullEvent);
    }
  }

  private alertCritical(event: SecurityEvent): void {
    // In production: send to PagerDuty, Slack, email, etc.
    console.error("[CRITICAL SECURITY EVENT]", event);
  }

  async getRecentEvents(limit: number = 100): Promise<SecurityEvent[]> {
    return this.events.slice(-limit);
  }

  async getEventsByUser(
    userId: string,
    limit: number = 100
  ): Promise<SecurityEvent[]> {
    return this.events.filter((e) => e.userId === userId).slice(-limit);
  }

  async getEventsByType(
    type: SecurityEventType,
    limit: number = 100
  ): Promise<SecurityEvent[]> {
    return this.events.filter((e) => e.type === type).slice(-limit);
  }
}

export const securityLogger = new SecurityLogger();

// Helper functions
export function logAuthSuccess(userId: string, ip?: string): void {
  securityLogger.log({
    type: "AUTH_SUCCESS",
    userId,
    ip,
    details: {},
    severity: "low",
  });
}

export function logAuthFailed(
  email: string,
  ip?: string,
  reason?: string
): void {
  securityLogger.log({
    type: "AUTH_FAILED",
    ip,
    details: { email, reason },
    severity: "medium",
  });
}

export function logPermissionDenied(
  userId: string,
  resource: string,
  action: string,
  ip?: string
): void {
  securityLogger.log({
    type: "PERMISSION_DENIED",
    userId,
    ip,
    details: { resource, action },
    severity: "medium",
  });
}

export function logSuspiciousActivity(
  description: string,
  userId?: string,
  ip?: string,
  details?: Record<string, any>
): void {
  securityLogger.log({
    type: "SUSPICIOUS_ACTIVITY",
    userId,
    ip,
    details: { description, ...details },
    severity: "high",
  });
}

export function logFileOperation(
  operation: "upload" | "delete",
  filePath: string,
  userId: string,
  ip?: string
): void {
  securityLogger.log({
    type: operation === "upload" ? "FILE_UPLOAD" : "FILE_DELETE",
    userId,
    ip,
    details: { filePath },
    severity: "low",
  });
}

export function logAdminAction(
  action: string,
  userId: string,
  details: Record<string, any>,
  ip?: string
): void {
  securityLogger.log({
    type: "ADMIN_ACTION",
    userId,
    ip,
    details: { action, ...details },
    severity: "medium",
  });
}

export function logRateLimitExceeded(
  endpoint: string,
  ip?: string,
  userId?: string
): void {
  securityLogger.log({
    type: "RATE_LIMIT_EXCEEDED",
    userId,
    ip,
    details: { endpoint },
    severity: "medium",
  });
}

export function logPathTraversalAttempt(
  path: string,
  ip?: string,
  userId?: string
): void {
  securityLogger.log({
    type: "PATH_TRAVERSAL_ATTEMPT",
    userId,
    ip,
    details: { path },
    severity: "critical",
  });
}

export function logInvalidInput(
  field: string,
  value: any,
  endpoint: string,
  userId?: string,
  ip?: string
): void {
  securityLogger.log({
    type: "INVALID_INPUT",
    userId,
    ip,
    details: { field, value: String(value).slice(0, 100), endpoint },
    severity: "low",
  });
}
