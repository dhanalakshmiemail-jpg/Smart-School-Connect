import { Alert, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { Send, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import AiDraftCard from '../../components/ai/AiDraftCard';
import { ApiClientError, errorMessage } from '../../services/api';
import { aiApi } from '../../services/endpoints';
import type { AiResult } from '../../types';
import styles from './messages.module.css';

interface Props {
  canUseAi: boolean;
  showSubject?: boolean;
  initialBody?: string;
  initialAi?: boolean;
  sendLabel?: string;
  onSend: (data: { body: string; subject: string; aiAssisted: boolean }) => Promise<void>;
}

type Tone = 'friendly' | 'polite' | 'concise' | 'simplify' | 'grammar';

// Compose box. For teachers it adds "Improve with AI". The AI result is only a draft:
// Send stays disabled until the teacher has accepted or dismissed it.
export default function Composer({ canUseAi, showSubject, initialBody = '', initialAi = false, sendLabel = 'Send', onSend }: Props) {
  const [body, setBody] = useState(initialBody);
  const [subject, setSubject] = useState('');
  const [tone, setTone] = useState<Tone>('friendly');
  const [aiAssisted, setAiAssisted] = useState(initialAi);
  const [suggestion, setSuggestion] = useState<AiResult | null>(null);
  const [original, setOriginal] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setBody(initialBody); setAiAssisted(initialAi); }, [initialBody, initialAi]);

  const improve = async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      setOriginal(body);
      setSuggestion(await aiApi.assist({ mode: 'improve', text: body, tone }));
    } catch (e) {
      setSuggestion(null);
      setAiError(e instanceof ApiClientError ? e.message : errorMessage(e));
    } finally {
      setAiBusy(false);
    }
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await onSend({ body: body.trim(), subject: subject.trim(), aiAssisted });
      setBody('');
      setSubject('');
      setAiAssisted(false);
      setSuggestion(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.composer}>
      {error && <Alert severity="error">{error}</Alert>}
      {showSubject && <TextField size="small" label="Subject (optional)" value={subject} onChange={(e) => setSubject(e.target.value)} inputProps={{ maxLength: 100 }} />}
      <TextField label="Message" multiline minRows={3} maxRows={8} value={body} onChange={(e) => { setBody(e.target.value); }} inputProps={{ maxLength: 1500 }} disabled={Boolean(suggestion)}
        helperText={suggestion ? 'Review the AI suggestion below first.' : `${body.length}/1500`} />

      {aiError && <Alert severity="info">{aiError}</Alert>}
      {suggestion && (
        <>
          <AiDraftCard result={suggestion} original={original} busy={aiBusy} useLabel="Use this draft" onRegenerate={improve}
            onUse={(t) => { setBody(t); setAiAssisted(true); setSuggestion(null); }} />
          <div><Button size="small" onClick={() => setSuggestion(null)}>Keep my original</Button></div>
        </>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {canUseAi && (
          <>
            <TextField select size="small" value={tone} onChange={(e) => setTone(e.target.value as Tone)} sx={{ minWidth: 150 }} inputProps={{ 'aria-label': 'AI style' }}>
              <MenuItem value="friendly">Friendly</MenuItem><MenuItem value="polite">Polite</MenuItem><MenuItem value="concise">Shorter</MenuItem>
              <MenuItem value="simplify">Simpler</MenuItem><MenuItem value="grammar">Fix grammar</MenuItem>
            </TextField>
            <Button variant="outlined" startIcon={aiBusy ? <CircularProgress size={16} /> : <Sparkles size={16} />} onClick={improve} disabled={aiBusy || body.trim().length < 5 || Boolean(suggestion)}>
              Improve with AI
            </Button>
          </>
        )}
        <span style={{ flex: 1 }} />
        {aiAssisted && <span style={{ fontSize: '0.8rem', color: 'var(--c-muted)' }}>AI-assisted draft, reviewed by you</span>}
        <Button variant="contained" startIcon={<Send size={16} />} onClick={send} disabled={sending || Boolean(suggestion) || body.trim().length < 2}>
          {sending ? 'Sending...' : sendLabel}
        </Button>
      </div>
    </div>
  );
}
