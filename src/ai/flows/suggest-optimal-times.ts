// filename: src/ai/flows/suggest-optimal-times.ts
'use server';

/**
 * @fileOverview An AI agent that suggests optimal times for tasks based on user data and preferences.
 *
 * - suggestOptimalTimes - A function that suggests optimal times for tasks.
 * - SuggestOptimalTimesInput - The input type for the suggestOptimalTimes function.
 * - SuggestOptimalTimesOutput - The return type for the suggestOptimalTimes function.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';

const SuggestOptimalTimesInputSchema = z.object({
  task: z.string().describe('The task to schedule.'),
  priority: z.enum(['high', 'medium', 'low']).describe('The priority of the task.'),
  historicalData: z.string().optional().describe('The user historical data and preferences in JSON format.'),
});
export type SuggestOptimalTimesInput = z.infer<typeof SuggestOptimalTimesInputSchema>;

const SuggestOptimalTimesOutputSchema = z.object({
  suggestedTime: z.string().describe('The suggested time for the task in HH:mm format.'),
  reasoning: z.string().describe('The reasoning behind the suggested time.'),
});
export type SuggestOptimalTimesOutput = z.infer<typeof SuggestOptimalTimesOutputSchema>;

export async function suggestOptimalTimes(input: SuggestOptimalTimesInput): Promise<SuggestOptimalTimesOutput> {
  return suggestOptimalTimesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalTimesPrompt',
  input: {
    schema: z.object({
      task: z.string().describe('The task to schedule.'),
      priority: z.enum(['high', 'medium', 'low']).describe('The priority of the task.'),
      historicalData: z.string().optional().describe('The user historical data and preferences.'),
    }),
  },
  output: {
    schema: z.object({
      suggestedTime: z.string().describe('The suggested time for the task in HH:mm format.'),
      reasoning: z.string().describe('The reasoning behind the suggested time.'),
    }),
  },
  prompt: `You are a personal assistant AI that suggests optimal times for tasks based on the user\'s historical data and preferences.

  Task: {{{task}}}
  Priority: {{{priority}}}
  Historical Data: {{{historicalData}}}

  Suggest an optimal time for the task. Provide a reasoning for your suggestion.
  Make sure the time is in HH:mm format.
  Follow these instructions when providing the time:
  - If the priority is high, suggest a time during the user's most productive hours.
  - If the priority is medium, suggest a time during the user's moderately productive hours.
  - If the priority is low, suggest a time during the user's least productive hours.
  - If historical data is provided, take it into account when suggesting the time.
  `,
});

const suggestOptimalTimesFlow = ai.defineFlow<
  typeof SuggestOptimalTimesInputSchema,
  typeof SuggestOptimalTimesOutputSchema
>({
  name: 'suggestOptimalTimesFlow',
  inputSchema: SuggestOptimalTimesInputSchema,
  outputSchema: SuggestOptimalTimesOutputSchema,
}, async input => {
  const {output} = await prompt(input);
  return output!;
});
