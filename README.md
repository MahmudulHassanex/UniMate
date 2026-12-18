# UniMate Campus 🎓

**Your campus. Your academics. One place.**

UniMate Campus is a campus productivity platform designed to help students manage attendance, class routines, subjects, and academic schedules through one organized interface.

🌐 **Live Website:** [unimatecampus.base44.app](https://unimatecampus.base44.app)  
💻 **Source Code:** [GitHub Repository](https://github.com/MahmudulHassanex/UniMate)

---

## ✨ Features

- **Attendance Tracker** – Track attendance and monitor subject-wise attendance records.
- **Class Routine** – Organize weekly class schedules and manage routine slots.
- **Subject Management** – Add and manage academic subjects.
- **Attendance History** – Review attendance records through a calendar-based history.
- **What-If Analysis** – Explore attendance scenarios and understand how future classes affect attendance.
- **AI Assistant** – Get academic assistance through the integrated AI question-and-answer interface.
- **Timetable Import** – Import timetable information and review it before adding it.
- **Account Management** – Authentication, password management, and multi-factor authentication support.

*Feature availability may depend on the live application's configuration and connected Base44 services.*

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TanStack Start | Full-stack application framework |
| JavaScript | Application logic |
| Tailwind CSS | Styling |
| Base44 | Backend services and integrations |
| Vite | Development and build tooling |
| Cloudflare Workers | Server-side runtime |

---

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- A Base44 account
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/MahmudulHassanex/UniMate.git
cd UniMate
```

Install dependencies:

```bash
npm ci
```

Authenticate and link the project with Base44:

```bash
base44 login
base44 link
```

Start the development environment:

```bash
base44 dev
```

### Build

To create a production build:

```bash
npm run build
```

Run the code quality check:

```bash
npm run lint
```

**Note:** UniMate uses Base44 backend services. Exporting the frontend and server source code does not automatically transfer the original application's database or backend configuration. A properly configured Base44 project is required for the connected functionality.

---

## 📁 Project Structure

```text
UniMate/
├── base44/
│   ├── config.jsonc
│   └── entities/
├── src/
│   ├── api/
│   ├── components/
│   │   ├── auth/
│   │   ├── history/
│   │   ├── routine/
│   │   └── ui/
│   ├── hooks/
│   ├── lib/
│   └── routes/
├── package.json
├── vite.config.js
└── README.md
```

---

## 🎯 Project Vision

The goal of UniMate Campus is to make everyday academic management simpler for college students.

Instead of switching between different tools to track attendance, remember class schedules, and organize academic information, students can manage these activities from one platform.

The project is intended to evolve with student feedback and practical campus requirements.

---

## 👨‍💻 Development

UniMate Campus was initially developed using Base44 and its AI-assisted development environment. The exported source code is maintained and further developed through GitHub.

The project is an ongoing learning and development effort, with a focus on improving functionality, code quality, usability, and security.

---

## 📬 Feedback & Contributions

Suggestions, bug reports, and ideas for improvement are welcome.

Feel free to open an issue or submit a pull request.

---

**Built for students, inspired by campus life.**

## Screenshots

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="45%" alt="UniMate Dashboard" />
  <img src="docs/screenshots/routine.png" width="45%" alt="Class Routine" />
</p>

<p align="center">
  <img src="docs/screenshots/subjects.png" width="45%" alt="Subjects" />
  <img src="docs/screenshots/history.png" width="45%" alt="Attendance History" />
</p>

<p align="center">
  <img src="docs/screenshots/ai-assistant.png" width="45%" alt="AI Assistant" />
  <img src="docs/screenshots/more.png" width="45%" alt="More Features" />
</p>
© UniMate Campus
served fresh.
