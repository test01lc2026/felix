import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';

const client = new OpenAI({
    apiKey: process.env.POE_API_KEY,
    baseURL: 'https://api.poe.com/v1',
});

type MessageInput = {
    role: 'user' | 'assistant' | 'system';
    content: string;
    images?: string[];
    files?: { name: string; content: string }[];
};

// 將訊息轉換為 OpenAI 格式（支援多模態）
function formatMessages(messages: MessageInput[]) {
    return messages.map((msg) => {
        // 如果有圖片或檔案，使用多模態格式
        if (msg.images?.length || msg.files?.length) {
            const content: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];
            
            // 添加文字內容
            let textContent = msg.content || '';
            
            // 添加檔案內容到文字
            if (msg.files?.length) {
                for (const file of msg.files) {
                    if (file.content.startsWith('data:application/pdf')) {
                        // PDF 檔案 - 提示用戶
                        textContent += `\n\n[File: ${file.name}]\n(PDF content attached as base64)`;
                    } else {
                        // 文字檔案
                        textContent += `\n\n[File: ${file.name}]\n${file.content}`;
                    }
                }
            }
            
            if (textContent) {
                content.push({ type: 'text', text: textContent });
            }
            
            // 添加圖片
            if (msg.images?.length) {
                for (const image of msg.images) {
                    content.push({
                        type: 'image_url',
                        image_url: { url: image },
                    });
                }
            }
            
            return { role: msg.role, content };
        }
        
        // 純文字訊息
        return { role: msg.role, content: msg.content };
    });
}

export async function POST(req: Request) {
    if (!process.env.POE_API_KEY) {
        return NextResponse.json({ error: 'POE_API_KEY is not set' }, { status: 500 });
    }

    try {
        const { messages, model, stream } = await req.json();
        const formattedMessages = formatMessages(messages);

        if (stream) {
            // Streaming 模式
            const response = await client.chat.completions.create({
                model: model || 'GPT-4o',
                messages: formattedMessages as OpenAI.ChatCompletionMessageParam[],
                stream: true,
            });

            // 創建 ReadableStream
            const encoder = new TextEncoder();
            const readableStream = new ReadableStream({
                async start(controller) {
                    try {
                        for await (const chunk of response) {
                            const content = chunk.choices[0]?.delta?.content || '';
                            if (content) {
                                const data = JSON.stringify({
                                    choices: [{ delta: { content } }],
                                });
                                controller.enqueue(encoder.encode(`data: ${data}\n\n`));
                            }
                        }
                        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                        controller.close();
                    } catch (error) {
                        controller.error(error);
                    }
                },
            });

            return new Response(readableStream, {
                headers: {
                    'Content-Type': 'text/event-stream',
                    'Cache-Control': 'no-cache',
                    'Connection': 'keep-alive',
                },
            });
        } else {
            // 非 Streaming 模式
            const chat = await client.chat.completions.create({
                model: model || 'GPT-4o',
                messages: formattedMessages as OpenAI.ChatCompletionMessageParam[],
            });

            const content = chat.choices[0].message.content;
            return NextResponse.json({ content });
        }
    } catch (error) {
        console.error('POE API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch response' }, { status: 500 });
    }
}
