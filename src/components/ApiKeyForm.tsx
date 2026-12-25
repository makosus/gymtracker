import { useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { PHOTO_ERRORS, PhotoError, saveApiKey } from '../lib/photoAi'

/** Saisie de la clé API, vérifiée auprès d'Anthropic avant d'être gardée sur l'appareil. */
export default function ApiKeyForm({ onSaved }: { onSaved?: () => void }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      await saveApiKey(value)
      setValue('')
      onSaved?.()
    } catch (err) {
      setError(err instanceof PhotoError ? err.message : PHOTO_ERRORS.failed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <ol className="space-y-2 text-[13px] leading-relaxed text-snow/90 font-body list-decimal pl-5 marker:text-muted">
        <li>
          Crée une clé sur{' '}
          <a href="https://platform.claude.com/keys/api-keys" target="_blank" rel="noreferrer" className="text-charge underline underline-offset-2">
            la Console Claude <ExternalLink size={11} className="inline -mt-0.5" />
          </a>. Le compte est différent de celui de claude.ai. Dans « Scope », choisis un workspace.
        </li>
        <li>Ajoute un peu de crédit dans la page Billing. Une photo coûte quelques centimes.</li>
        <li>Colle la clé ici.</li>
      </ol>
      <label className="block mt-4">
        <span className="text-[12px] text-muted">Clé API</span>
        <input
          type="password" value={value} onChange={e => { setValue(e.target.value); setError(null) }}
          autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="sk-ant-…"
          className="mt-1 w-full h-12 rounded-xl bg-surface-raised px-3 text-snow text-base outline-none placeholder:text-muted/60"
        />
      </label>
      {error && <p role="alert" className="mt-2 text-[13px] text-alert">{error}</p>}
      <button type="submit" disabled={!value.trim() || busy} className="btn-primary w-full h-12 mt-4 flex items-center justify-center gap-2 disabled:opacity-40">
        {busy && <Loader2 size={16} className="animate-spin" />} {busy ? 'Vérification…' : 'Enregistrer la clé'}
      </button>
      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        La clé reste sur cet appareil et n’est pas incluse dans tes sauvegardes. Ne la donne à personne : elle permet de dépenser ton crédit.
      </p>
    </form>
  )
}
