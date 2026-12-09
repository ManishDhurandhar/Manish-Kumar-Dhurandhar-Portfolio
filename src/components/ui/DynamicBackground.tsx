export function DynamicBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Static GPU-composited ambient color pools so Liquid Glass refracts rich depth at 0% repaint cost */}
      <div className="absolute inset-0 bg-background">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(52% 44% at 86% 10%, rgba(59, 130, 246, 0.16) 0%, transparent 72%), radial-gradient(48% 42% at 14% 82%, rgba(249, 115, 22, 0.16) 0%, transparent 72%), radial-gradient(45% 40% at 62% 52%, rgba(99, 102, 241, 0.08) 0%, transparent 72%)",
          }}
        />
      </div>

      {/* Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-brand-muted)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-brand-muted)_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.22] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
    </div>
  );
}
