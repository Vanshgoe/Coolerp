import dotenv from 'dotenv';

dotenv.config();

const HF_API_URL = 'https://router.huggingface.co/v1/chat/completions';
const DEFAULT_MODEL = 'meta-llama/Llama-3.1-8B-Instruct';

export class HFService {
    static isConfigured(): boolean {
        return Boolean(this.getToken());
    }

    private static getToken(): string | undefined {
        return process.env.HF_TOKEN || process.env.HF_API_KEY;
    }

    private static getModel(): string {
        return process.env.HF_MODEL || DEFAULT_MODEL;
    }

    static async generateText(prompt: string): Promise<string> {
        const token = this.getToken();
        if (!token) {
            throw new Error('HF_TOKEN is not set in environment variables.');
        }

        try {
            const response = await fetch(HF_API_URL, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: this.getModel(),
                    messages: [{ role: 'user', content: prompt }],
                    max_tokens: 1024,
                    temperature: 0.3,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const data = (await response.json()) as {
                choices?: Array<{ message?: { content?: string } }>;
            };
            const content = data.choices?.[0]?.message?.content;

            if (!content) {
                throw new Error('Empty response received from Hugging Face API.');
            }

            return content.trim();
        } catch (error) {
            console.error('Hugging Face API Error:', error);
            throw new Error(
                `Failed to generate content from Hugging Face: ${
                    error instanceof Error ? error.message : String(error)
                }`
            );
        }
    }

    static async generateJSON(prompt: string): Promise<any> {
        const jsonPrompt = `${prompt}\n\nRespond with valid JSON only. Do not wrap in markdown code blocks.`;
        try {
            let text = await this.generateText(jsonPrompt);
            text = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(text);
        } catch (error) {
            console.error('Hugging Face JSON Error:', error);
            throw new Error('Failed to generate JSON from Hugging Face.');
        }
    }
}
