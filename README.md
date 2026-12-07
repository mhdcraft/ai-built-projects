<div align="center">

# 🤖 AI Built Projects

### Real apps, built end to end with AI

*I bring the ideas, the specs and the code reviews. The AI writes the code. Let's see how far that goes* 🚀

<br>

![Claude Code](https://img.shields.io/badge/Built_with-Claude_Code-D97757?style=for-the-badge&logo=claude&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

![Stars](https://img.shields.io/github/stars/mhdcraft/ai-built-projects?style=flat-square&color=yellow)
![Last commit](https://img.shields.io/github/last-commit/mhdcraft/ai-built-projects?style=flat-square)
![Repo size](https://img.shields.io/github/repo-size/mhdcraft/ai-built-projects?style=flat-square)

</div>

---

## 📖 About

**AI Built Projects** is my collection of apps where **AI writes the code**, from the first line to the last commit.

These aren't "generate a todo app in one prompt" demos. Each project is a real, full-stack app with a proper spec, a clean architecture, and rules the code has to follow. The goal is to find out what building software looks like when the developer stops typing code and starts **directing** it:

- 🧠 **Me:** the idea, the product requirements (PRD), the architecture decisions, reviewing every change, and saying "no, not like that" when needed.
- 🤖 **The AI:** planning each task, writing the server and client code, seeding demo data, fixing lint and type errors, and committing the work.

Each folder is a **standalone project** with its own README, dependencies and setup, so you can open any one of them and run it on its own.

---

## 🧩 Projects

| # | Project | Description | Stack | Status |
|:-:|---------|-------------|-------|:------:|
| 1 | [📦 **Inventory App**](./Inventory-App) | A Persian (RTL) inventory manager for small teams. Every quantity change is a recorded stock movement. Admin and Staff roles, login with Telegram OTP or email, Jalali dates and Toman prices. | React · Express · MongoDB · TypeScript | ✅ Done |
| 2 | *Coming soon…* | — | — | 💡 Idea |

> New projects land here over time. ⭐ Star or 👀 watch the repo to follow along!

### 📦 Inventory App

![Inventory App dashboard](./Inventory-App/docs/images/dashboard.png)

---

## 🛠 How the projects are built

Every project follows the same workflow, so the AI always knows what to build and how:

```
💡 Idea
 └─► 📝 PRD: what the app does and why
       └─► ✂️ Sub-PRDs: one per feature
             └─► ✅ Task files: slices, acceptance checklist, decisions
                   └─► 🤖 AI session per task: plan → server → seed → client
                         └─► 👀 Review, lint, typecheck, commit
```

What keeps the AI on track:

- 📜 **`CLAUDE.md` rules** at the root and in each workspace: the stack, the conventions and the business rules that must never break.
- 🤝 **A shared contract** (Zod schemas) between client and server, so neither side can drift.
- 🧪 **Seeded demo data** for every feature, so each UI is built against a real server.
- 🧾 **Small, focused commits** with Conventional Commit messages. The git history tells the story.

The specs, task files and rules are all inside each project folder. Read them to see exactly what the AI was asked to do.

---

## 📁 Repository Structure

```
ai-built-projects/
├── Inventory-App/        # 📦 Persian inventory manager (full stack)
│   ├── client/           #    React + Vite app
│   ├── server/           #    Express API + Telegram bot
│   ├── shared/           #    Zod schemas: the API contract
│   ├── doc/              #    PRD, sub-PRDs and task files
│   └── README.md
├── <NextProject>/        # 🔜 More on the way
└── README.md
```

---

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/mhdcraft/ai-built-projects.git
cd ai-built-projects

# 2. Go to the project you want to run
cd Inventory-App

# 3. Follow that project's README
```

> 🔑 Each project lists its own requirements (database, bot tokens, …) and has `.env.example` files to start from.

---

## 🗺 Roadmap

- [x] Inventory App: full-stack Persian inventory manager
- [ ] Deploy a live demo for each project
- [ ] A write-up of lessons learned: what the AI nailed and where it needed a human
- [ ] The next project 👀

---

## 🤝 Contributing

Ideas and feedback are very welcome, especially project ideas you'd like to see built with AI.
[Open an issue](https://github.com/mhdcraft/ai-built-projects/issues) and let's talk 💬

---

<div align="center">

Made with ☕❤️ and a lot of prompts by [mhdcraft](https://github.com/mhdcraft)

<sub>I write the specs, the AI writes the code, and the coffee keeps us both going ☕🤖</sub>

<br>

⭐ **If this made you rethink how software gets built, give it a star!** ⭐

</div>
