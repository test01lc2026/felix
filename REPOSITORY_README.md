# AI Chatbot - Technical Assessment Submission

## 📋 Project Overview

This is a **Next.js AI Chatbot** application developed as part of a technical skills assessment. The project demonstrates proficiency in modern web development, AI API integration, and collaborative development with AI assistants.

## ✨ Features Implemented

### Core Features
- ✅ **Chatbot Conversation Interface** - Modern, responsive chat UI
- ✅ **Model Selection** - Dropdown to switch between Gemini 3 Flash and GPT 5.1
- ✅ **Streaming Toggle** - Enable/disable real-time streaming responses
- ✅ **Contextual Chat** - Full conversation history maintained

### Multimodal Support
- ✅ **Image Upload** - Send images to AI models (base64 encoded)
- ✅ **File Upload** - Support for PDF, TXT, MD, DOCX files

### Bonus Features
- ✅ **Multi-format File Support** - PDF, TXT, MD, DOCX
- ✅ **Modern UI/UX** - Tailwind CSS with glassmorphism effects
- ✅ **Markdown Rendering** - AI responses rendered with proper formatting

## 🛠️ Tech Stack

- **Framework:** Next.js 16.1.1
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **AI Integration:** Poe API (OpenAI-compatible)
- **Libraries:**
  - `react-markdown` - Markdown rendering
  - `pdf-parse` - PDF file handling
  - `openai` - API client

## 📁 Project Structure

```
chatbot/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts      # API endpoint for chat
│   ├── actions.ts            # Client-side API functions
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main chat interface
├── public/
│   └── icon.png
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Poe API Key

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/candidate-chatbot-assessment.git
cd candidate-chatbot-assessment
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
# Create .env.local file
echo "POE_API_KEY=your_poe_api_key_here" > .env.local
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔧 Environment Variables

| Variable | Description |
|----------|-------------|
| `POE_API_KEY` | Your Poe API key for AI model access |

## 📸 Screenshots

*Add screenshots of your application here*

## 📝 Assessment Criteria Met

| Requirement | Status |
|-------------|--------|
| Chatbot Interface | ✅ |
| Model Selection Dropdown | ✅ |
| Streaming Toggle | ✅ |
| Image Upload | ✅ |
| File Upload (PDF) | ✅ |
| Multi-format Support | ✅ |
| Tailwind CSS Styling | ✅ |
| Markdown Rendering | ✅ |

## 👤 Candidate Information

- **Name:** [Candidate Name]
- **Date:** January 13, 2026
- **Assessment Duration:** 60 minutes

## 📄 License

This project was created for assessment purposes.

---

*Generated as part of the Programmer Technical Skills Assessment*
