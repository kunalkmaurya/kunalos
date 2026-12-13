"use client";

import { useState, type FormEvent } from "react";
import { SectionHeader } from "@/components/subject/SectionHeader";
import { TopicRow } from "@/components/subject/TopicRow";
import type { SectionDto, TopicDto, TopicStatus } from "@/types/domain";

export function SectionCard({
  section,
  topics,
  allSections,
  index,
  totalSections,
  readOnly,
  onRenameSection,
  onMoveSection,
  onDeleteSection,
  onAddTopic,
  onStatusChange,
  onReorderTopics,
  onMoveTopicToSection,
  onDeleteTopic,
}: {
  section: SectionDto;
  topics: TopicDto[];
  allSections: SectionDto[];
  index: number;
  totalSections: number;
  readOnly: boolean;
  onRenameSection: (sectionId: string, title: string) => Promise<void>;
  onMoveSection: (index: number, delta: -1 | 1) => Promise<void>;
  onDeleteSection: (section: SectionDto) => void;
  onAddTopic: (sectionId: string, title: string) => Promise<void>;
  onStatusChange: (topicId: string, status: TopicStatus) => Promise<void>;
  onReorderTopics: (sectionId: string, orderedIds: string[]) => Promise<void>;
  onMoveTopicToSection: (topicId: string, targetSectionId: string) => Promise<void>;
  onDeleteTopic: (topic: TopicDto) => void;
}) {
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  async function handleCreateTopic(e: FormEvent) {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    await onAddTopic(section.id, newTopicTitle.trim());
    setNewTopicTitle("");
  }

  async function handleTopicOrder(idx: number, delta: -1 | 1) {
    const target = idx + delta;
    if (target < 0 || target >= topics.length) return;
    const next = [...topics];
    [next[idx], next[target]] = [next[target], next[idx]];
    await onReorderTopics(section.id, next.map((t) => t.id));
  }

  return (
    <section id={`section-${section.id}`} className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <SectionHeader
        section={section}
        index={index}
        totalSections={totalSections}
        readOnly={readOnly}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        onRename={onRenameSection}
        onMove={onMoveSection}
        onDelete={onDeleteSection}
      />

      {!collapsed ? (
        <>
          <div className="mt-4 divide-y divide-[#e0e0e0] border-t border-[#e0e0e0]">
            {topics.length === 0 ? (
              <p className="py-4 text-xs text-[#525252]">No topics in this section yet.</p>
            ) : (
              topics.map((topic, tIdx) => (
                <TopicRow
                  key={topic.id}
                  topic={topic}
                  index={tIdx}
                  total={topics.length}
                  readOnly={readOnly}
                  sections={allSections}
                  onStatusChange={onStatusChange}
                  onMoveOrder={handleTopicOrder}
                  onMoveSection={onMoveTopicToSection}
                  onDelete={onDeleteTopic}
                />
              ))
            )}
          </div>

          {!readOnly ? (
            <form onSubmit={handleCreateTopic} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="New topic title..."
                aria-label={`Add topic to ${section.title}`}
                className="h-9 flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
              />
              <button
                type="submit"
                disabled={!newTopicTitle.trim()}
                className="h-9 rounded-[3px] bg-[#0f62fe] px-4 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-40"
              >
                Add topic
              </button>
            </form>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
