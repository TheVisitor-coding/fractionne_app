'use client';

import type { SessionConfig } from '@/types/session';
import { formatInterval } from '@/lib/presets';
import { Stepper } from '@/components/Stepper';

interface Props {
  config: SessionConfig;
  onChange: (c: SessionConfig) => void;
}

export function CustomPanel({ config, onChange }: Props) {
  const update = (patch: Partial<SessionConfig>) => onChange({ ...config, ...patch });

  return (
    <div className="scale-fade-in flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated/80 px-3 py-2">
      <Stepper
        label="Échauffement"
        value={config.warmupSeconds}
        step={60}
        min={0}
        max={1800}
        formatter={formatInterval}
        onChange={(v) => update({ warmupSeconds: v })}
      />
      <Stepper
        label="Effort"
        value={config.effortSeconds}
        step={5}
        min={5}
        max={600}
        formatter={formatInterval}
        onChange={(v) => update({ effortSeconds: v })}
      />
      <Stepper
        label="Repos"
        value={config.restSeconds}
        step={5}
        min={0}
        max={600}
        formatter={formatInterval}
        onChange={(v) => update({ restSeconds: v })}
      />
      <Stepper
        label="Répétitions"
        value={config.repetitions}
        step={1}
        min={1}
        max={50}
        onChange={(v) => update({ repetitions: v })}
      />
      <Stepper
        label="Retour au calme"
        value={config.cooldownSeconds}
        step={60}
        min={0}
        max={1800}
        formatter={formatInterval}
        onChange={(v) => update({ cooldownSeconds: v })}
      />
    </div>
  );
}
