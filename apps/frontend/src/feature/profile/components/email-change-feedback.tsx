import { Alert, AlertDescription } from "@/components/ui/alert";

export type EmailFeedback =
  | { kind: "none" }
  | { kind: "status"; message: string }
  | { kind: "warning"; message: string }
  | { kind: "error"; message: string };

interface EmailChangeFeedbackProps {
  feedback: EmailFeedback;
}

export function EmailChangeFeedback({ feedback }: EmailChangeFeedbackProps) {
  return (
    <>
      {(feedback.kind === "error" || feedback.kind === "warning") && (
        <Alert
          role="alert"
          variant={feedback.kind === "error" ? "destructive" : "default"}
        >
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}
      <p
        aria-live="polite"
        className="text-sm text-muted-foreground empty:sr-only"
        role="status"
      >
        {feedback.kind === "status" && feedback.message}
      </p>
    </>
  );
}
