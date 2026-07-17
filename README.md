<div align="center">
  <h1>🚀 QueueCTL</h1>
  <p><strong>A Lightweight, Production-Grade CLI Background Job Queue System</strong></p>
  <p>Built exclusively from scratch with Node.js, TypeScript, and SQLite.</p>
</div>

---

## 📌 Overview

**QueueCTL** is a distributed background job queue system designed for reliability, concurrency, and performance. It allows you to enqueue tasks, run isolated worker processes in the background, and seamlessly manage failures with automated **Exponential Backoff** and a **Dead Letter Queue (DLQ)**.

This project was built to demonstrate **Clean Architecture**, **Dependency Injection**, and **SOLID** engineering principles, providing a resilient foundation without relying on massive external dependencies like Redis or BullMQ.

---

## ✨ Core Features

- 🏗 **Clean Architecture**: Decoupled presentation (CLI), business logic (Services), and data access (Repositories).
- 🔒 **Atomic Concurrency**: Powered by SQLite in Write-Ahead Log (WAL) mode. Uses synchronous `UPDATE ... RETURNING` transactions to guarantee two workers *never* claim the same job simultaneously.
- ⚙️ **Robust Worker Engine**: Dynamically spawns OS-level child processes (`child_process.spawn`) to execute jobs.
- 🛑 **Graceful Shutdown**: Workers actively monitor the database for stop signals, ensuring they finish their current task before shutting down cleanly.
- ⏳ **Exponential Backoff**: Configurable base and attempt limits. Failing jobs are pushed into the future automatically (`delay = base ^ attempts`).
- 🪦 **Dead Letter Queue (DLQ)**: Jobs failing beyond `maxRetries` are swept into the DLQ, where they can be manually inspected and re-queued.
- 🛡 **Job Recovery**: Automatically rescues "orphaned" jobs that got stuck in processing if a worker process crashed unexpectedly.
- 🛠 **Dynamic Configuration**: Adjust backoff base and retry limits on the fly via CLI without redeploying code.

---

## 🛠 Tech Stack

- **Runtime**: Node.js v22+
- **Language**: TypeScript
- **Database**: SQLite (via `better-sqlite3` for synchronous transaction safety)
- **ORM**: Drizzle ORM
- **CLI Framework**: Commander.js + Chalk + CLI-Table3
- **Logging**: Pino
- **Testing**: Vitest

---

## 🚀 Setup & Installation

### 1. Clone the repository
\`\`\`bash
git clone https://github.com/paraboys/flamAIrepo.git
cd flamAIrepo
\`\`\`

### 2. Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 3. Build & Link CLI
\`\`\`bash
# Compile TypeScript to JavaScript in /dist
npm run build

# Link the executable globally so you can use the 'queuectl' command anywhere
npm link
\`\`\`

---

## 💻 Usage & Commands

All operations are fully accessible via the intuitive `queuectl` CLI.

### ➕ 1. Enqueue a Job
Add a new background task. Just provide a unique ID and a shell command to execute.
\`\`\`bash
queuectl enqueue job-1 "sleep 2"
queuectl enqueue job-2 "echo 'Hello World'" -p 10
\`\`\`
*(Optional flags: `-p, --priority` to rank jobs, `-t, --timeout` to enforce execution time limits in ms).*

### 👷‍♂️ 2. Worker Management
Spin up multiple concurrent worker loops to process tasks in the background.

**Start Workers:**
\`\`\`bash
queuectl worker start --count 3
\`\`\`
*(Spawns 3 background workers that actively poll the queue).*

**Stop Workers Gracefully:**
\`\`\`bash
queuectl worker stop
\`\`\`
*(Signals all active workers in the DB to finish their current job and exit).*

### 📊 3. Queue Status & Monitoring
View a beautiful aggregated table of all jobs partitioned by their states (`pending`, `processing`, `failed`, `completed`, `dead`) along with active worker counts.
\`\`\`bash
queuectl status
\`\`\`

List all jobs (or filter by specific state):
\`\`\`bash
queuectl list
queuectl list --state failed
\`\`\`

### 🪦 4. Dead Letter Queue (DLQ)
Inspect jobs that permanently failed and optionally resurrect them.
\`\`\`bash
# List all dead jobs
queuectl dlq list

# Retry a dead job (moves it back to pending)
queuectl dlq retry job-1
\`\`\`

### ⚙️ 5. Configuration Engine
Adjust retry logic and backoff delays dynamically at runtime.
\`\`\`bash
# View all configs
queuectl config list

# Modify retry logic
queuectl config set maxRetries 5
queuectl config set backoffBase 2
\`\`\`

---

## 🏗 Architecture Details

### System Lifecycle
1. **Enqueue**: The CLI parses arguments and creates a `pending` Job entity inside the SQLite DB.
2. **Claiming**: A `WorkerEngine` executes a synchronous transaction checking for `pending` jobs (or `failed` jobs past their backoff limit) prioritizing by the `priority` column. It atomically updates the job to `processing`.
3. **Execution**: The command string is passed to `child_process.spawn`. Standard Out/Error and exit codes are monitored.
4. **Resolution**:
   - Exit code `0` ➡️ `completed`.
   - Exit code `> 0` ➡️ `failed` (updates `nextRetryAt` based on `backoffBase ^ attempts`).
   - If `attempts >= maxRetries` ➡️ `dead` (DLQ).

### Database Persistence & Concurrency
SQLite is specifically configured in **WAL (Write-Ahead Log)** mode. Unlike standard SQLite, WAL allows simultaneous readers and writers. Concurrency locking is guaranteed because SQLite `UPDATE ... RETURNING` operates synchronously at the database engine level, entirely preventing two Node.js asynchronous processes from experiencing race conditions.

---

## 🧪 Testing

Vitest is configured for rapid integration testing. The test suite spins up the DI container, injects a clean test database, orchestrates fake jobs, intentionally fails them to verify the **exponential backoff**, validates **atomic claiming** logic, and tests **orphaned job recovery**.

Run the test suite:
\`\`\`bash
npm run test
\`\`\`

---

<div align="center">
  <i>Assignment developed with Clean Architecture principles in mind.</i>
</div>
