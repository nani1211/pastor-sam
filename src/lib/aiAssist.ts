import type { CarePerson, Sermon } from '../types';

export type AssistKind = 'sermon_outline' | 'care_summary';

export type AssistResult = {
  kind: AssistKind;
  source: 'model' | 'local';
  title: string;
  suggestions: string[];
  note: string;
};

function hasAiKey() {
  return Boolean(
    process.env.OPENAI_API_KEY?.trim() || process.env.AI_API_KEY?.trim(),
  );
}

function localSermonOutline(sermon: Pick<Sermon, 'title' | 'series' | 'scripture' | 'outline'>) {
  const refs = sermon.scripture.length
    ? sermon.scripture.join('; ')
    : 'the week’s text';
  const existing = new Set(sermon.outline.map((o) => o.trim().toLowerCase()));
  const candidates = [
    `Name the ache this text meets — why ${sermon.title} matters this Sunday`,
    `Walk the passage slowly (${refs}) without rushing to application`,
    `Show how the gospel answers the ache — not advice, but good news`,
    `Give one concrete practice for the week that fits “${sermon.series || 'this series'}”`,
    `Close with a short blessing the congregation can carry out the door`,
  ].filter((line) => !existing.has(line.toLowerCase()));

  return candidates.slice(0, 4);
}

function localCareSummary(person: Pick<CarePerson, 'name' | 'situation' | 'notes' | 'kind' | 'priority'>) {
  const bits = [
    `${person.name}: ${person.situation}`,
    person.notes?.trim() || null,
    `Follow-up kind: ${person.kind} · priority ${person.priority}`,
  ].filter(Boolean) as string[];

  const notes = person.notes?.trim() || '';
  const nextSteps: string[] = [];
  if (/surgery|hospital|recover/i.test(`${person.situation} ${notes}`)) {
    nextSteps.push('Ask how rehab or recovery is going; offer a specific help (meal, ride, visit window).');
  }
  if (/grief|loss|sister|mourning/i.test(`${person.situation} ${notes}`)) {
    nextSteps.push('Keep the check-in gentle and unhurried; a short scripture or silence may help more than advice.');
  }
  if (/new|relocated|welcome/i.test(`${person.situation} ${notes}`)) {
    nextSteps.push('Invite to one concrete next step (coffee, midweek study, introduce to one friend).');
  }
  if (nextSteps.length === 0) {
    nextSteps.push(`Lead with presence: listen first, then ask what would help before the next ${person.kind}.`);
  }
  nextSteps.push('Jot one line after you reach out so the next visit isn’t starting from scratch.');

  return [
    `Snapshot — ${bits[0]}`,
    ...nextSteps.slice(0, 3),
  ];
}

async function callModel(prompt: string): Promise<string[] | null> {
  const key =
    process.env.OPENAI_API_KEY?.trim() || process.env.AI_API_KEY?.trim() || '';
  if (!key) return null;

  const base =
    process.env.AI_BASE_URL?.trim().replace(/\/$/, '') ||
    'https://api.openai.com/v1';
  const model = process.env.AI_MODEL?.trim() || 'gpt-4o-mini';

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          {
            role: 'system',
            content:
              'You help a pastor with a personal ministry desk. Be warm, concise, and human — never corporate or church-CMS tone. Return 3 to 5 short bullet lines only, no preamble.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim() ?? '';
    if (!text) return null;
    return text
      .split('\n')
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((line) => line.length > 0)
      .slice(0, 5);
  } catch {
    return null;
  }
}

export async function assistSermonOutline(
  sermon: Pick<Sermon, 'title' | 'series' | 'scripture' | 'outline' | 'draftSections'>,
): Promise<AssistResult> {
  const local = localSermonOutline(sermon);
  if (hasAiKey()) {
    const draftHint = sermon.draftSections
      .map((s) => `${s.heading}: ${s.body.slice(0, 120)}`)
      .join('\n');
    const model = await callModel(
      `Suggest outline points for a sermon titled "${sermon.title}" in series "${sermon.series}". Scripture: ${sermon.scripture.join(', ') || 'none yet'}. Existing outline: ${sermon.outline.join(' | ') || 'none'}. Draft notes: ${draftHint || 'none'}. Personal desk helper only — not for publishing.`,
    );
    if (model?.length) {
      return {
        kind: 'sermon_outline',
        source: 'model',
        title: 'Outline ideas',
        suggestions: model,
        note: 'Optional helper — review before you keep anything.',
      };
    }
  }
  return {
    kind: 'sermon_outline',
    source: 'local',
    title: 'Outline ideas',
    suggestions: local,
    note: hasAiKey()
      ? 'Model unavailable — local suggestions instead.'
      : 'Local suggestions (add OPENAI_API_KEY for model help).',
  };
}

export async function assistCareSummary(
  person: Pick<CarePerson, 'name' | 'situation' | 'notes' | 'kind' | 'priority' | 'lastContact'>,
): Promise<AssistResult> {
  const local = localCareSummary(person);
  if (hasAiKey()) {
    const model = await callModel(
      `Summarize this pastoral care note for the pastor’s next personal follow-up (not a church report). Name: ${person.name}. Situation: ${person.situation}. Notes: ${person.notes || 'none'}. Kind: ${person.kind}. Last contact: ${person.lastContact}. Give a short snapshot plus 2–3 gentle next steps.`,
    );
    if (model?.length) {
      return {
        kind: 'care_summary',
        source: 'model',
        title: 'For your next visit',
        suggestions: model,
        note: 'Optional helper — keep what fits; ignore the rest.',
      };
    }
  }
  return {
    kind: 'care_summary',
    source: 'local',
    title: 'For your next visit',
    suggestions: local,
    note: hasAiKey()
      ? 'Model unavailable — local summary instead.'
      : 'Local summary (add OPENAI_API_KEY for model help).',
  };
}
