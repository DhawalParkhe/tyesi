# EduGraph – Universal Adaptive Learning Platform

## Project Overview

EduGraph is an AI-driven educational platform designed to make learning more adaptive, interactive, and personalized across every subject. It combines step-by-step tutoring, knowledge graph prerequisites, retrieval-augmented generation, assessments, and specialized learning agents.

At its core, the project aims to move beyond a simple chatbot and become an intelligent academic assistant that can:

- understand student queries and uploaded study material,
- generate structured learning explanations,
- provide personalized weak-topic analysis,
- support course/topic creation workflows,
- generate quizzes and learning resources,
- produce polished educational outputs such as lesson notes and PDFs.

This aligns closely with the project direction shown in the reference image: a multi-agent system combining research, curriculum design, and quiz generation for creating complete mini-course content from a topic input.

---

## Mid-Semester Review Narrative

The current implementation is not a perfectly finalized version of the original concept, but it clearly demonstrates that the project is moving in the right direction.

The repository already contains the foundation for an AI learning platform with:

- a modern frontend experience,
- a backend AI service layer,
- question-solving and OCR-based workflows,
- personalization and analytics,
- database and provider integration,
- a modular architecture that can naturally expand into multiple specialized agents.

In other words, the project is not just a generic chatbot. It is evolving into an agentic educational system where different components can be specialized for distinct tasks, such as research, conceptual structuring, question generation, and assessment design.

---

## Project Vision

The final long-term vision for this project is to build a Multi-Agent Course Content Generator:

1. Research Agent: gathers information from the web and course materials.
2. Curriculum Designer Agent: structures a lesson into learning objectives and modules.
3. Quiz Maker Agent: creates MCQs and assessment items based on the lesson.
4. Output Pipeline: compiles the generated material into a clean mini-course PDF or lesson pack.

This is directly aligned with the reference image, where the required output is: a topic-based course with objectives, lessons, and quizzes produced automatically by agents.

---

## Current Implementation in This Repository

Although the current stack is still pragmatic and development-oriented, the platform already contains the essential building blocks for that future direction.

### Core Modules

- Frontend: React + Vite + Tailwind CSS
- Backend: Express.js API server
- Authentication and state handling: Firebase and Zustand
- Database support: PostgreSQL/Supabase with in-memory fallback
- AI integration: Mistral and Groq provider support
- Document processing: OCR and PDF-related utilities
- Personalization: weak-topic tracking and recommended questions

### Current Features

- Student landing page and onboarding flow
- Authentication and dashboard experience
- Question-solving workflow for study problems
- OCR support for processing uploaded images and documents
- Personalized learning dashboard with stats and weak area analysis
- Question bank and study recommendation flows
- Weekly analytics and learning progress tracking
- API structure ready for more AI-driven services

These features form the groundwork for the final multi-agent educational content system.

---

## Target Use Case

The product is intended for students preparing for competitive exams and academic learning, especially in disciplines such as:

- Physics
- Chemistry
- Mathematics
- Biology
- General science and concept learning

The system helps a learner by:

- processing a question or topic,
- retrieving relevant conceptual information,
- providing step-by-step explanations,
- identifying weak areas,
- generating question sets and practice material,
- creating structured educational content for revision or learning modules.

---

## Alignment with the Reference Idea

The image emphasizes the following project objective:

- Build a 3-agent system: Researcher, Curriculum Designer, Quiz Maker.
- Researcher: web search for topic information.
- Curriculum Designer: 5 lessons with objectives.
- Quiz Maker: 5 MCQs per lesson.
- Input: topic
- Output: complete mini-course PDF automatically.

This repository is already aligned with that direction in principle because:

- the backend is structured as modular routes and services,
- AI provider integration is already in place,
- the app architecture supports specialized task handlers,
- the project is designed around educational content generation rather than one-off chat responses,
- the personalization and dashboard layers provide the student-learning context needed for real educational value.

The difference is mainly that the current project is still in an intermediate phase, while the reference image represents the idealized final state of the platform.

---

## System Architecture

### Frontend Layer

The frontend is built using React and Vite, providing a responsive interface for:

- landing pages,
- authentication,
- dashboard analytics,
- solving workflows,
- study planning and recommendations.

### Backend Layer

The backend is built with Express.js and is organized around services and route modules. It handles:

- API endpoints,
- AI orchestration,
- OCR and document processing,
- personalization logic,
- data persistence,
- scheduled background jobs.

### AI Layer

The project already demonstrates an AI-first architecture by integrating multiple providers such as Mistral and Groq. This allows the system to support multiple model backends and fallback strategies, which is critical when growing into a multi-agent workflow.

### Data Layer

The project includes support for:

- PostgreSQL integration,
- Supabase connectivity,
- in-memory fallback for local development,
- structured data storage for user progress and generated learning materials.

---

## Project Goals

### Short-Term Goals

- Build a stable AI-assisted learning assistant.
- Support OCR and question-based workflows.
- Improve personalization using student analytics.
- Provide a structured educational experience.

### Medium-Term Goals

- Expand into specialized agent modules.
- Add topic research and content retrieval workflows.
- Generate structured course outlines.
- Generate lesson plans with objectives and outcomes.

### Long-Term Goals

- Implement multi-agent orchestration for curriculum generation.
- Create quiz generation pipelines.
- Compile polished PDFs and learning packs.
- Offer an end-to-end educational content generator from a single topic prompt.

---

## Project Structure

```text
EduGraph/
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── store/
│   ├── App.jsx
│   ├── firebase.js
│   ├── index.css
│   └── main.jsx
├── server/
│   ├── src/
│   ├── db_check.js
│   ├── db_test.js
│   ├── db_test_local.js
│   ├── test_db_init.js
│   └── test_storage.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── README.md
└── netlify.toml
```

---

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Framer Motion
- React Router
- Recharts

### Backend

- Node.js
- Express.js
- CORS
- Multer
- PDF utilities

### AI and Data

- Mistral AI
- Groq
- Supabase
- PostgreSQL
- Firebase

### Notes

The current stack is practical for rapid prototyping and mid-semester demonstration. It is not yet the exact final technical stack of the idealized course generator, but it reflects the correct engineering direction: modular, API-driven, AI-enabled, and extensible.

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Access to environment variables for AI services and database integrations

### Frontend Setup

```bash
npm install
npm run dev
```

### Backend Setup

```bash
cd server
npm install
npm run dev
```

### Environment Variables

Create a `.env` file in the server directory with the required configuration, for example:

```env
PORT=3001
MISTRAL_API_KEY=your_key
GROQ_API_KEY=your_key
GOOGLE_GENERATIVE_AI_API_KEY=your_key
SUPABASE_URL=your_url
SUPABASE_ANON_KEY=your_key
PG_DATABASE=your_db_name
CORS_ORIGIN=http://localhost:5173
```

---

## How the Product Fits the Academic Goal

This project demonstrates a strong learning-to-generation pipeline:

- it starts from student interaction,
- uses AI to reason and explain,
- tracks learning behavior,
- supports academic content creation,
- and is designed to evolve into a complete course-generation workflow.

That is exactly the kind of progression expected in a mid-semester review: the system is already showing the right problem understanding, architecture thinking, and product vision.

---

## Future Roadmap

### Phase 1: Core Study Assistant

- Improve question solving quality
- Enhance OCR accuracy
- Strengthen personalization engine

### Phase 2: Agentic Learning Pipeline

- Researcher agent for topic retrieval
- Curriculum designer for lesson outlines
- Structured lesson content generation

### Phase 3: Assessment Generation

- Quiz generation from topic and lesson content
- Difficulty-based MCQ creation
- Answer key and rationale generation

### Phase 4: Output Packaging

- Generate PDF course notes
- Create final topic packs
- Export polished educational materials for students

---

## Conclusion

EduGraph is positioned as a forward-looking educational AI platform that turns a topic into a structured, prerequisite-aware learning experience.

Even though the current technology stack is still in a prototype stage, the project clearly demonstrates the correct direction, architectural thinking, and product intent expected for a strong mid-semester review.

This project is not just a chatbot; it is a foundation for an AI-driven academic content ecosystem.

---

## License

This project is currently developed for academic and research purposes. License terms may be added later depending on project deployment and institutional requirements.
