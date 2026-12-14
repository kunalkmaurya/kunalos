# Learning Tracker — Product Requirements Document

**Status:** Draft for review  
**Product type:** Personal learning workspace  
**Primary user:** An individual organizing self-directed study

## 1. Overview

Learning material often ends up scattered across note apps, bookmarks, and checklists. This product gives a learner one place to plan what to study, keep topic notes, and see what has been completed.

The core structure is **Subject → Section → Topic → Notes**. A subject is a broad area of study, a section groups related material, and a topic is the smallest tracked unit. Notes and resources belong to a topic.

## 2. Goals

- Let a learner create and organize a study plan in minutes.
- Make the next topic to study easy to find.
- Keep notes beside the topic they describe.
- Show trustworthy progress at topic, section, and subject level.
- Make existing knowledge easy to retrieve through search.

## 3. Non-goals for the first release

- Team collaboration, public courses, or instructor workflows.
- AI-generated content, quizzes, flashcards, or spaced repetition.
- Time tracking, streaks, and gamification.
- File uploads or offline editing.

## 4. Users and key jobs

The initial user is a solo learner studying one or more subjects over several weeks or months. They need to:

1. Break a subject into manageable sections and topics.
2. Record notes and useful links while learning.
3. Mark where they are in their learning.
4. Return later and quickly find a topic or note.

## 5. First-release scope

| Priority | Feature | Requirement |
| --- | --- | --- |
| P0 | Subject management | Create, rename, archive, restore, and delete subjects. |
| P0 | Section management | Create, rename, reorder, and delete sections within a subject. |
| P0 | Topic management | Create, rename, reorder, move, and delete topics within a subject. |
| P0 | Topic status | Set each topic to Not started, Learning, Reviewing, or Completed. New topics default to Not started. |
| P0 | Topic notes | Create and edit one rich-text note per topic with headings, lists, links, and basic formatting. Changes must be saved reliably and show save state. |
| P0 | Resources | Add, edit, and remove titled URLs on a topic. |
| P0 | Progress | Show completed topics and total topics for every section and subject, plus a percentage. |
| P0 | Search | Search subject, section, and topic titles and topic note text. Results link to their location. |
| P0 | Dashboard | Show active subjects, overall progress, and topics currently marked Learning or Reviewing. |
| P1 | Responsive layout | Support desktop and mobile screens with usable navigation and editing. |
| P1 | Empty states | Explain how to create the first subject, section, topic, and note. |

## 6. Feature roadmap

These features extend the core workflow. **P1** is the next useful release after the basics work reliably; **P2** is optional and should be guided by actual usage.

| Priority | Feature | What the learner can do |
| --- | --- | --- |
| P1 | Learning goals | Set a goal and optional target date for a subject, then see it on the subject page and dashboard. |
| P1 | Topic priority | Mark a topic Low, Normal, or High priority and sort the next-to-study list accordingly. |
| P1 | Review reminders | Set a review date on a topic; see due and overdue topics in one list. Completing a review clears or reschedules its date. |
| P1 | Topic tasks | Keep a short checklist of actions such as “solve five exercises” inside a topic. Task completion is separate from topic status. |
| P1 | Tags and filters | Tag topics across subjects and filter by tag, status, and priority. |
| P1 | Bookmarks | Pin subjects or topics for quick access from the dashboard. |
| P1 | Recent activity | Return to recently edited topics and notes. |
| P1 | Import and export | Export all learning data in a portable format and import a valid backup without silently overwriting existing work. |
| P2 | Study sessions | Log study time and a brief session summary against a topic. |
| P2 | Practice questions | Write questions and answers for a topic and record whether an answer was correct. |
| P2 | Flashcards | Turn selected material into cards and review them on a schedule. |
| P2 | Learning dependencies | Mark topics that should be learned before another topic and show prerequisites. |
| P2 | Templates | Start subjects or topics from reusable structures. |
| P2 | Attachments | Add images, PDFs, and other files to a topic, with storage limits and download support. |
| P2 | Progress history | See completed topics and study activity over time. |
| P2 | Calendar view | View goal dates and scheduled reviews in a calendar. |
| P2 | AI assistance | Generate draft summaries or practice questions from a learner's own notes, with clear review before saving. |

### Roadmap rules

- Goals, priority, tags, bookmarks, and tasks do not change the progress formula. Only Completed topic status counts toward progress.
- A review date is independent of status. A Completed topic may still be due for review.
- An overdue review remains visible until the learner clears or reschedules it.
- Import must preview the number of subjects, sections, topics, and notes before applying changes.
- Study sessions and flashcards are separate records attached to topics; removing a topic also removes its attached records after confirmation.

### Core behavior and rules

- Subjects contain sections; sections contain topics. A topic belongs to exactly one section at a time.
- A topic can exist without notes or resources.
- Progress is **Completed topics ÷ all topics × 100**. Empty sections and subjects display 0% and a `0/0 topics` count. Archived subjects are excluded from dashboard totals.
- Status is set by the learner; adding a note does not automatically complete a topic.
- Deleting a subject removes its sections, topics, notes, and resources. Deleting a section removes its topics and their content. Confirm these destructive actions and show what will be removed.
- Archived subjects remain searchable and can be restored; their contents cannot be edited until restored.
- Search results include context, such as the subject and section containing a topic.
- The interface uses the **Atlassian Design System** as its visual and interaction reference, including accessible controls, lozenge status labels, spacing, and feedback, while retaining the current color palette.

## 7. Main screens

1. **Dashboard:** Active subjects with progress; Learning and Reviewing topic lists; create-subject action.
2. **Subject detail:** Subject title, progress, ordered sections, and their topics; actions to manage structure.
3. **Topic detail:** Breadcrumbs, status, note editor, resources, and topic actions.
4. **Search:** Query input and grouped results for subjects, sections, topics, and note matches.
5. **Archive:** Archived subjects with restore and delete actions.
6. **Review queue (P1):** Due and overdue topics, with actions to open, clear, or reschedule a review.
7. **Settings and data (P1):** Export, import, and any future account preferences.

## 8. Example user flows

### Start a subject

Create “Data Structures” → add section “Trees” → add topic “Binary Search Trees” → set status to Learning → write notes and save a reference link. The dashboard now lists the topic under Learning.

### Finish a topic

Open the topic → set status to Completed. The section and subject counts and percentages update immediately.

### Find previous work

Search “binary search” → see matching topic titles and note excerpts with their subject and section → open the relevant topic.

### Plan a review (P1)

Set a review date on “Binary Search Trees” → see it in the review queue when due → revisit the notes → schedule the next review.

## 9. Data model

| Entity | Key fields |
| --- | --- |
| Subject | ID, title, description (optional), archived state, position, created/updated timestamps |
| Section | ID, subject ID, title, position, created/updated timestamps |
| Topic | ID, section ID, title, status, position, created/updated timestamps |
| Note | ID, topic ID, rich-text content, updated timestamp |
| Resource | ID, topic ID, title, URL, position |

P1 extends the model with goals, review dates, priority, tags, bookmarks, and topic tasks. P2 adds study sessions, practice questions, flashcards, dependencies, and attachments. These should remain separate from the core hierarchy so they can be added without changing how subjects, sections, and topics work.

Each record must be scoped to its owner if accounts are introduced. The first release should persist data across sessions; the storage and account approach is an implementation decision to settle before development.

## 10. Acceptance criteria

- A learner can create a subject, section, and topic, then return after a new session and find the same structure and notes.
- A learner can change a topic's status, and all visible progress values reflect the change.
- A learner can reorder sections and topics and see the new order after reload.
- Search finds matches in titles and note content and opens the right item.
- Archiving a subject removes it from active dashboard totals; restoring it brings it back with its content intact.
- Deletion requires confirmation and clearly names the content that will be removed.
- Main flows work with keyboard navigation and on a narrow mobile screen.
- Saving notes gives clear feedback for saving, saved, and failed states; a failed save does not silently discard text.

For P1, a review scheduled for today appears in the review queue, filters return the expected topics, and an exported backup can be imported to restore the same hierarchy and notes.

## 11. Success measures

For an initial personal release, validate with real use rather than a fixed growth target:

- **Activation:** A new learner creates a subject, section, topic, and note.
- **Continued use:** Learners return to update topic statuses or notes in later sessions.
- **Retrieval:** Learners can find an existing topic or note without manually browsing every subject.
- **Reliability:** No reported loss of saved notes; failed saves are visible and recoverable.

## 12. Open decisions

1. Will the first version require an account, or is it for one person on one device?
2. Should notes support pasted images and code blocks in the first release?
3. Should a topic have one note or multiple separate note entries?
4. Should the learner be able to mark a whole section completed, or only its topics?
5. Is data export a first-release requirement because the notes are important to keep long term?
6. Should review dates be scheduled manually, or should the app suggest intervals?
7. Should the dashboard emphasize goals, due reviews, or the learner's current topics?

## Standalone goals workspace

The `/goals` workspace is independent of learning subjects. A user can create 10-year, 5-year, 2-year, 1-year, monthly, and weekly goals. Each goal has a title, optional description and target date, and a status. A shorter goal may link to one longer goal, but the link is optional. The goals dashboard offers an overview, month and week focus, and a view for each time frame. Learning subject goals remain part of the learning area and do not appear here.

## Todo workspace

The Todo sidebar has Overview, Monthly, Weekly, and Daily views. Overview shows all standalone todos, summary counts, priority filters, the existing Kanban board, and linked topic tasks. Monthly and Weekly show tasks whose due dates fall in the current calendar month or Monday–Sunday week. Daily shows tasks due today on the Kanban board. Tasks without due dates remain in Overview. Creating a task from a period view defaults its due date to today; the user can change it.

Todo tasks have a category, such as DSA, Web, or AI. Existing tasks use General. The creation form starts with General, lets the user replace it with another category, and suggests categories already in use. Clearing the category still creates the task under General. Every Todo view groups standalone tasks by category. The next Todo feature pass will introduce an explicit planning period and user-managed Kanban columns. The due-date views are an initial navigation and focus layer, not a substitute for those fields.

The Monthly dashboard supports choosing any calendar month, viewing month-specific counts and completion progress, filtering open and completed tasks, and managing tasks grouped by calendar week. A task's title, priority, and due date can be edited there. A task moved to another month appears in that month's dashboard. New tasks created from Monthly default to today for the current month, or the first day for another selected month.

On Monthly, summary cards and month progress appear above the category tabs. Categories appear once as tabs with an All tab and task counts. Choosing a category filters the month metrics and week list to that category. The task list remains grouped by calendar week.

Monthly tasks can switch between a week-grouped list and a Kanban board. The selected month, category, and status filter apply to both layouts. In the All category, the board keeps tasks grouped by category. Moving a card updates its task status and completion count.

The Weekly dashboard follows the same pattern: choose any Monday–Sunday week, see week-specific counts and progress, switch category tabs, filter by status, and toggle between a day-grouped list and Kanban board. Tasks can be edited from the list, and the board updates status. New tasks default to today in the current week or Monday in another selected week.

The Todo page header can collapse to a compact title row and expand again to show its description and task creation form. Collapsing preserves an unfinished task draft while the user remains on the page.

The Daily dashboard supports choosing any date, viewing day-specific counts and progress, filtering by category and status, and switching between a task list and Kanban board. The board is the default layout. Creating a task on Daily defaults its due date to the selected day.
