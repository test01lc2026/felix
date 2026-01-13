export type Message = {
    role: 'user' | 'assistant' | 'system';
    content: string;
    images?: string[];
    files?: { name: string; content: string }[];
    modelName?: string; // 用於顯示 AI 回應的模型名稱
};

export async function sendMessages(messages: Message[], model: string) {
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messages, model, stream: false }),
        });

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const data = await response.json();
        return data.content as string;
    } catch (error) {
        console.error('API Error:', error);
        throw new Error('Failed to fetch response.');
    }
}

export async function sendMessagesStream(
    messages: Message[],
    model: string,
    onChunk: (chunk: string) => void
) {
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messages, model, stream: true }),
        });

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
            throw new Error('No reader available');
        }

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;
                    
                    try {
                        const parsed = JSON.parse(data);
                        const content = parsed.choices?.[0]?.delta?.content;
                        if (content) {
                            onChunk(content);
                        }
                    } catch {
                        // Skip invalid JSON
                    }
                }
            }
        }
    } catch (error) {
        console.error('API Error:', error);
        throw new Error('Failed to fetch response.');
    }
}
