interface EmailSummaryProps {
  label: string;
  email: string;
}

export function EmailSummary({ label, email }: EmailSummaryProps) {
  return (
    <dl className="grid gap-2">
      <dt className="text-sm leading-none font-medium">{label}</dt>
      <dd className="text-base leading-normal break-all">{email}</dd>
    </dl>
  );
}
