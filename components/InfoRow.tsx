/**
 * 단어 카드의 곁다리 정보 한 줄 — 이름표 칸 폭이 같아서 여러 줄이 표처럼 맞는다.
 * `answer`는 답 가리기(StudyCard)에서 흐려지는 줄.
 */
export function InfoRow({
  label,
  answer = false,
  testId,
  children,
}: {
  label: React.ReactNode;
  answer?: boolean;
  testId?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-answer={answer ? "" : undefined}
      data-testid={testId}
      className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-baseline gap-x-2 text-caption text-[color:var(--fg-soft)]"
    >
      <span className="whitespace-nowrap text-[color:var(--fg-faint)]">{label}</span>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1.5">{children}</div>
    </div>
  );
}
