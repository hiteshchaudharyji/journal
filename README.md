# Journal App

A personal journal web app built with **Spring Boot**, **MongoDB**, and a lightweight **HTML / CSS / JavaScript** frontend served directly by Spring Boot.

## Features

- Full MongoDB CRUD API under `/journal` (auto-generated `id` and creation `date`, partial updates on `PUT`, proper HTTP status codes `200`, `201`, `204`, `404`)
- Paper-and-ink web UI served at `http://localhost:8080/` with no npm/Node build step required
- Live search, month-grouped sidebar, word count, click-to-copy entry ID, unsaved-changes guard, delete confirmation modal, and server health indicator
- Keyboard shortcuts in the web UI:
  - `N` — New entry
  - `Ctrl+S` / `⌘S` — Save current entry
  - `/` — Focus search
  - `Esc` — Close modal or clear search focus
- Earlier in-memory `HashMap` prototype preserved at `/_journal`

## Tech Stack

- **Backend:** Java 21, Spring Boot 2.7.16, Spring Web, Spring Data MongoDB
- **Database:** MongoDB (`localhost:27017`, database `journaldb`, collection `journal_entries`)
- **Frontend:** Vanilla HTML, CSS, and JavaScript (`src/main/resources/static/`)
- **Build tool:** Maven Wrapper (`mvnw` / `mvnw.cmd`)

## Prerequisites

- **JDK 21** installed and available on `PATH` / `JAVA_HOME`
- **MongoDB** running locally on `localhost:27017`

## Configuration

Database settings live in `src/main/resources/application.properties`:

```properties
spring.application.name=journal-app
spring.data.mongodb.host=localhost
spring.data.mongodb.port=27017
spring.data.mongodb.database=journaldb
```

## Running Locally

### Windows (PowerShell)

```powershell
.\mvnw.cmd spring-boot:run
```

### macOS / Linux

```bash
./mvnw spring-boot:run
```

Once started, open **http://localhost:8080/** in your browser.

### Running Tests

```powershell
.\mvnw.cmd test
```

## API Endpoints

### Web & Health

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Serves the journal web interface |
| `GET` | `/health-check` | Returns `OK` (`200`) |

### MongoDB API (`/journal`)

| Method | Path | Description | Responses |
| --- | --- | --- | --- |
| `GET` | `/journal` | List all journal entries | `200 OK` |
| `POST` | `/journal` | Create a new entry (`id` and `date` auto-generated if omitted) | `201 Created` |
| `GET` | `/journal/id/{myId}` | Fetch a single entry by ID | `200 OK`, `404 Not Found` |
| `PUT` | `/journal/id/{myId}` | Update `title` and/or `content` (preserves `date`) | `200 OK`, `404 Not Found` |
| `DELETE` | `/journal/id/{myId}` | Delete an entry by ID | `204 No Content`, `404 Not Found` |

### In-Memory Prototype (`/_journal`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/_journal` | List entries stored in memory |
| `POST` | `/_journal` | Add an entry to the in-memory `HashMap` |
| `GET` | `/_journal/id/{myId}` | Fetch an in-memory entry by ID |

### Quick API Examples (PowerShell)

```powershell
# Create an entry
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/journal" `
  -ContentType "application/json" `
  -Body '{"title":"My Day","content":"Learned Spring Boot with MongoDB"}'

# List all entries
Invoke-RestMethod -Method Get -Uri "http://localhost:8080/journal"

# Update an entry (replace <ID>)
Invoke-RestMethod -Method Put -Uri "http://localhost:8080/journal/id/<ID>" `
  -ContentType "application/json" `
  -Body '{"title":"Updated Title"}'

# Delete an entry (replace <ID>)
Invoke-RestMethod -Method Delete -Uri "http://localhost:8080/journal/id/<ID>"
```

### Quick API Examples (`curl`)

```bash
curl -X POST http://localhost:8080/journal \
  -H "Content-Type: application/json" \
  -d '{"title":"My Day","content":"Learned Spring Boot with MongoDB"}'

curl http://localhost:8080/journal
```

## Project Structure

```text
journal-app/
├── pom.xml
├── mvnw / mvnw.cmd
└── src/
    ├── main/
    │   ├── java/net/hiteshchoudhary/journal/app/
    │   │   ├── JournalApplication.java
    │   │   ├── controller/
    │   │   │   ├── HealthCheck.java
    │   │   │   ├── JournalEntryController.java     # In-memory v1 (/_journal)
    │   │   │   └── JournalEntryv2Controller.java   # MongoDB v2 (/journal)
    │   │   ├── entity/
    │   │   │   └── JournalEntry.java
    │   │   ├── repo/
    │   │   │   └── JournalEntryRepository.java
    │   │   └── service/
    │   │       └── JournalEntryService.java
    │   └── resources/
    │       ├── application.properties
    │       └── static/
    │           ├── index.html
    │           ├── styles.css
    │           └── app.js
    └── test/
        └── java/net/hiteshchoudhary/journal/app/
            └── JournalAppApplicationTests.java
```

## Entry JSON Schema

```json
{
  "id": "6771a2b3c4d5e6f7a8b9c0d1",
  "title": "My Day",
  "content": "Learned Spring Boot with MongoDB",
  "date": "2026-12-29T17:06:06.211"
}
```
