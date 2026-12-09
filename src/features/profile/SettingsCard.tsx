import { Volume2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useSettings, type Settings } from '../../app/settings'
import { LEVELS } from '../../config'
import { canSpeak, hasAccent, speak } from '../../lib/speech'

const ACCENTS: { id: Settings['accent']; label: string }[] = [
  { id: 'en-GB', label: 'Reino Unido' },
  { id: 'en-US', label: 'EE. UU.' },
  { id: 'en-AU', label: 'Australia' },
]
const AMOUNTS = [5, 10, 15, 20, 30]

type Option<T> = { value: T; label: string }

const Segmented = <T extends string | number | boolean>({
  label, value, options, onChange,
}: { label: string; value: T; options: Option<T>[]; onChange: (v: T) => void }) => (
  <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
    {options.map((o) => (
      <button
        key={String(o.value)}
        type="button"
        role="radio"
        aria-checked={value === o.value}
        onClick={() => onChange(o.value)}
        className={`min-h-12 rounded-2xl border-2 px-4 font-semibold ${
          value === o.value ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper-2 text-ink-soft'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
)

const Row = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="border-t border-rule py-4 first:border-t-0 first:pt-0 last:pb-0">
    <p className="mb-2 font-semibold">{title}</p>
    {children}
  </div>
)

export const SettingsCard = () => {
  const { settings, update } = useSettings()
  const [, setVoicesTick] = useState(0)

  // Las voces del dispositivo se cargan tarde: repinta cuando aparezcan.
  useEffect(() => {
    if (!canSpeak()) return
    const bump = () => setVoicesTick((n) => n + 1)
    speechSynthesis.addEventListener('voiceschanged', bump)
    return () => speechSynthesis.removeEventListener('voiceschanged', bump)
  }, [])

  const missingAccent = canSpeak() && !hasAccent(settings.accent)

  return (
    <section className="card p-5" aria-labelledby="set-t">
      <h2 id="set-t" className="mb-4 text-xl font-bold">Ajustes</h2>

      <Row title="Tu nivel">
        <Segmented label="Nivel" value={settings.level} onChange={(level) => update({ level })}
          options={LEVELS.map((l) => ({ value: l, label: l }))} />
      </Row>

      <Row title="Dirección de las tarjetas">
        <Segmented label="Dirección" value={settings.direction} onChange={(direction) => update({ direction })}
          options={[{ value: 'en-es', label: 'Inglés → español' }, { value: 'es-en', label: 'Español → inglés' }]} />
      </Row>

      <Row title="Palabras nuevas al día">
        <Segmented label="Palabras nuevas al día" value={settings.newPerDay} onChange={(newPerDay) => update({ newPerDay })}
          options={(AMOUNTS.includes(settings.newPerDay) ? AMOUNTS : [...AMOUNTS, settings.newPerDay].sort((a, b) => a - b)).map((n) => ({ value: n, label: String(n) }))} />
      </Row>

      <Row title="Tema de color">
        <Segmented<'system' | 'light' | 'dark'>
          label="Tema de color"
          value={settings.dark === 'system' ? 'system' : settings.dark ? 'dark' : 'light'}
          onChange={(v) => update({ dark: v === 'system' ? 'system' : v === 'dark' })}
          options={[{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }, { value: 'system', label: 'Sistema' }]} />
      </Row>

      <Row title="Sonidos de acierto y fallo">
        <Segmented label="Sonido" value={settings.sound} onChange={(sound) => update({ sound })}
          options={[{ value: true, label: 'Activado' }, { value: false, label: 'Silencio' }]} />
      </Row>

      <Row title="Acento de la voz">
        <Segmented label="Acento" value={settings.accent} onChange={(accent) => update({ accent })}
          options={ACCENTS.map((a) => ({ value: a.id, label: a.label }))} />
        {missingAccent && (
          <p role="status" className="mt-2 rounded-2xl bg-mark-orange/30 p-3 text-sm">
            Tu dispositivo no tiene una voz de este acento y usará otra voz en inglés. Puedes instalar más voces en los ajustes de idioma o accesibilidad del sistema.
          </p>
        )}
      </Row>

      <Row title="Velocidad de la voz">
        {canSpeak() ? (
          <div className="flex items-center gap-3">
            <input
              type="range" min={0.6} max={1.2} step={0.05}
              value={settings.speechRate}
              onChange={(e) => update({ speechRate: Number(e.target.value) })}
              aria-label="Velocidad de la voz" aria-valuetext={`${settings.speechRate.toFixed(2)} veces`}
              className="h-12 flex-1 accent-[var(--color-ink)]"
            />
            <span className="w-12 text-sm tabular-nums text-ink-soft">{settings.speechRate.toFixed(2)}×</span>
            <button type="button" className="btn shrink-0" onClick={() => speak('Hello! This is how I sound.', settings.accent, settings.speechRate)}>
              <Volume2 className="size-5" aria-hidden /> Probar
            </button>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">Este navegador no puede reproducir voz.</p>
        )}
      </Row>
    </section>
  )
}
