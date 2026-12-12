// created by Lakshit Desai
import { AppError } from '../../core/errors/AppError';

export function videoPlanDraft(plan) {
  if (plan?.status === 'needs_input')
    throw new AppError(
      'VALIDATION',
      (plan.clarifying_questions || []).join(' ') ||
        'More information is required for this video.',
    );
  const draft = {
    prompt_mode: plan?.prompt_mode === 'single' ? 'single' : 'multi',
    image_prompt: plan?.image_prompt || '',
    negative_prompt: plan?.negative_prompt || '',
    base_video_prompt: plan?.base_video_prompt || '',
    video_prompt: plan?.video_prompt || '',
    shot_prompts: Array.isArray(plan?.shot_prompts)
      ? plan.shot_prompts.map(String)
      : [],
  };
  approvedVideoPlan(draft);
  return draft;
}

export function approvedVideoPlan(draft) {
  if (!draft)
    throw new AppError('VALIDATION', 'Review your video scenario first.');
  if (draft.prompt_mode === 'single') {
    const prompt = draft.video_prompt.trim();
    if (!prompt || prompt.length > 8000)
      throw new AppError(
        'VALIDATION',
        'Enter a video prompt of up to 8000 characters.',
      );
    return {
      prompt_mode: 'single',
      video_prompt: prompt,
      negative_prompt: draft.negative_prompt,
    };
  }
  const shots = draft.shot_prompts.map(text => text.trim());
  if (
    !draft.image_prompt.trim() ||
    !shots.length ||
    shots.length > 5 ||
    shots.some(text => !text || text.length > 2000)
  )
    throw new AppError(
      'VALIDATION',
      'Every shot needs a prompt of up to 2000 characters. Regenerate if the scenario is incomplete.',
    );
  return {
    prompt_mode: 'multi',
    image_prompt: draft.image_prompt,
    negative_prompt: draft.negative_prompt,
    base_video_prompt: draft.base_video_prompt,
    shot_prompts: shots,
  };
}
