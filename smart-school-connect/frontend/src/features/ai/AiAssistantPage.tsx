import { Alert, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCurrentUser, useSelectedChild } from '../../app/hooks';
import AiDraftCard from '../../components/ai/AiDraftCard';
import cs from '../../components/common/common.module.css';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { ApiClientError, errorMessage } from '../../services/api';
import { aiApi, taskApi } from '../../services/endpoints';
import type { AiMode, AiRequest, AiResult, ProviderId } from '../../types';

type Tone = NonNullable<AiRequest['tone']>;

export default function AiAssistantPage() {
  const user = useCurrentUser();
  const child = useSelectedChild();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const status = useAsync(() => aiApi.status(), []);
  const tasks = useAsync(() => (user.role === 'teacher' ? Promise.resolve([]) : taskApi.list(child?.id)), [user.role, child?.id]);

  const [provider, setProvider] = useState<ProviderId | ''>('');
  const [text, setText] = useState('');
  const [tone, setTone] = useState<Tone>('friendly');
  const [taskId, setTaskId] = useState(params.get('taskId') ?? '');
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AiResult | null>(null);
  const [original, setOriginal] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; unavailable: boolean } | null>(null);
  const last = useRef<AiRequest | null>(null);

  const available = status.data?.available ?? false;
  const configured = status.data?.providers.filter((p) => p.configured) ?? [];

  useEffect(() => {
    if (!taskId && tasks.data?.length) setTaskId(tasks.data[0].id);
  }, [tasks.data, taskId]);

  const run = async (req: AiRequest, originalText?: string) => {
    last.current = req;
    setBusy(true);
    setError(null);
    try {
      const res = await aiApi.assist({ ...req, provider: provider || undefined, childId: user.role === 'parent' ? child?.id : undefined });
      setResult(res);
      setOriginal(originalText);
    } catch (e) {
      setResult(null);
      setError({ message: errorMessage(e), unavailable: e instanceof ApiClientError && e.code === 'AI_NOT_CONFIGURED' });
    } finally {
      setBusy(false);
    }
  };

  const go = (mode: AiMode, extra: Partial<AiRequest> = {}, originalText?: string) => run({ mode, ...extra }, originalText);
  const needTask = !taskId;

  const taskPicker = (
    <TextField select size="small" label="Task" value={taskId} onChange={(e) => setTaskId(e.target.value)} sx={{ minWidth: 240 }} disabled={!tasks.data?.length}
      helperText={tasks.data?.length ? undefined : 'No tasks available yet.'}>
      {(tasks.data ?? []).map((t) => <MenuItem key={t.id} value={t.id}>{t.title}</MenuItem>)}
    </TextField>
  );

  const title = user.role === 'teacher' ? 'AI Writing Assistant' : user.role === 'parent' ? 'AI Helper' : 'AI Study Helper';
  const subtitle =
    user.role === 'teacher' ? 'Improve or summarize a message. You always review and edit before anything is sent.'
    : user.role === 'parent' ? 'Summaries and checklist ideas based only on the homework records you can see.'
    : 'Get help understanding your homework. You will get hints and steps, not finished answers.';

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />

      {status.data && !available && (
        <Alert severity="info" sx={{ mb: 2 }} icon={<Sparkles size={20} />}>
          AI is not set up on this server yet, so these tools are switched off. Homework, steps and messages all work normally without AI.
        </Alert>
      )}
      {status.error && <Alert severity="warning" sx={{ mb: 2 }}>{status.error}</Alert>}

      <div style={{ display: 'grid', gap: 18 }}>
        <Section title="Choose a helper" action={configured.length > 1 ? (
          <TextField select size="small" label="Provider" value={provider} onChange={(e) => setProvider(e.target.value as ProviderId | '')} sx={{ minWidth: 190 }}>
            <MenuItem value="">Automatic</MenuItem>
            {configured.map((p) => <MenuItem key={p.id} value={p.id}>{p.label}</MenuItem>)}
          </TextField>
        ) : configured.length === 1 ? <span className={cs.rowMeta}>Provider: {configured[0].label}</span> : undefined}>

          {user.role === 'teacher' && (
            <div style={{ display: 'grid', gap: 12 }}>
              <TextField label="Your draft or announcement" multiline minRows={4} value={text} onChange={(e) => setText(e.target.value)} inputProps={{ maxLength: 3000 }} />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <TextField select size="small" label="Style" value={tone} onChange={(e) => setTone(e.target.value as Tone)} sx={{ minWidth: 190 }}>
                  <MenuItem value="friendly">Friendly</MenuItem><MenuItem value="polite">Polite and professional</MenuItem>
                  <MenuItem value="concise">Shorter</MenuItem><MenuItem value="simplify">Simpler language</MenuItem><MenuItem value="grammar">Fix grammar only</MenuItem>
                </TextField>
                <Button variant="contained" disabled={!available || busy || text.trim().length < 5} onClick={() => go('improve', { text, tone }, text)}>Improve draft</Button>
                <Button variant="outlined" disabled={!available || busy || text.trim().length < 5} onClick={() => go('summarize', { text })}>Summarize</Button>
              </div>
            </div>
          )}

          {user.role === 'parent' && (
            <div style={{ display: 'grid', gap: 12 }}>
              <div><Button variant="contained" disabled={!available || busy || !child} onClick={() => go('summarize_tasks')}>Summarize {child?.name ?? 'my child'}'s upcoming tasks</Button></div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {taskPicker}
                <Button variant="outlined" disabled={!available || busy || needTask} onClick={() => go('checklist', { taskId })}>Suggest a checklist</Button>
              </div>
            </div>
          )}

          {user.role === 'student' && (
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {taskPicker}
                <Button variant="contained" disabled={!available || busy || needTask} onClick={() => go('explain_task', { taskId })}>Explain this task simply</Button>
                <Button variant="outlined" disabled={!available || busy || needTask} onClick={() => go('steps', { taskId })}>Break it into steps</Button>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <TextField size="small" label="Where are you stuck? (optional)" value={question} onChange={(e) => setQuestion(e.target.value)} sx={{ flex: 1, minWidth: 220 }} inputProps={{ maxLength: 500 }} />
                <Button variant="outlined" disabled={!available || busy || needTask} onClick={() => go('hint', { taskId, question })}>Give me a hint</Button>
              </div>
            </div>
          )}
        </Section>

        {busy && <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><CircularProgress size={22} /><span className={cs.rowMeta}>Thinking...</span></div>}
        {error && <Alert severity={error.unavailable ? 'info' : 'error'}>{error.message}</Alert>}
        {result && !busy && (
          <AiDraftCard
            result={result}
            original={original}
            onRegenerate={() => last.current && run(last.current, original)}
            busy={busy}
            onUse={user.role === 'teacher' ? (t) => navigate('/messages', { state: { draft: t } }) : undefined}
            useLabel="Use in a message"
          />
        )}
      </div>
    </>
  );
}
