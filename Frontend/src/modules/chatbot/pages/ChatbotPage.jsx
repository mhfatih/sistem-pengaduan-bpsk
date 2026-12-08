import { useState } from "react";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Segmented } from "../../../ui";
import KnowledgeTab from "../components/KnowledgeTab";
import LogTab from "../components/LogTab";

const TABS = [
  { value: "knowledge", label: "Informasi chatbot" },
  { value: "logs", label: "Log pertanyaan" },
];

const ChatbotPage = () => {
  usePageTitle("Chatbot");
  const [tab, setTab] = useState("knowledge");
  // Pertanyaan dari log yang akan dijadikan informasi baru.
  const [draft, setDraft] = useState(null);

  const addFromLog = (question) => {
    setDraft({ title: question.slice(0, 150), content: "", keywords: "" });
    setTab("knowledge");
  };

  const tabs = <Segmented size="sm" options={TABS} value={tab} onChange={setTab} />;

  return tab === "knowledge" ? (
    <KnowledgeTab tabs={tabs} draft={draft} onDraftUsed={() => setDraft(null)} />
  ) : (
    <LogTab tabs={tabs} onAddKnowledge={addFromLog} />
  );
};

export default ChatbotPage;
