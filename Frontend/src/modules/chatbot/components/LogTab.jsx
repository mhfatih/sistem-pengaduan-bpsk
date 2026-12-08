import { useState } from "react";
import { Eye, MessageSquare, Plus, Trash2 } from "lucide-react";
import * as api from "../api";
import TextBox from "./TextBox";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import DetailRows from "../../../shared/components/DetailRows";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { formatShortDate } from "../../../shared/utils/dateFormat";
import { Badge, IconButton, Modal, Select, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, NameCell } from "../../../ui/crud";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";

const STATUS = {
  ya: { label: "Terjawab", tone: "ok" },
  tidak: { label: "Tidak terjawab", tone: "warn" },
  ditolak: { label: "Ditolak", tone: "neutral" },
  gagal: { label: "Gagal", tone: "bad" },
};

const formatDateTime = (value) => {
  const time = String(value || "").match(/[ T](\d{2}:\d{2})/);
  return `${formatShortDate(value)}${time ? `, ${time[1]}` : ""}`;
};

const LogTab = ({ tabs, onAddKnowledge }) => {
  const { permissions } = useAuth();
  const can = (action) => permissions.includes(`chatbot.${action}`);
  const [statusFilter, setStatusFilter] = useState("");
  const [viewing, setViewing] = useState(null);
  const Icon = useModuleIcon("chatbot", MessageSquare);

  const list = useCrudList({
    fetcher: ({ search, page, perPage, statusFilter: st }) => api.getLogs(search, st, page, perPage),
    remover: api.removeLog,
    label: "log",
    extra: { statusFilter },
  });

  return (
    <>
      <ListLayout
        title="Chatbot"
        description="Pertanyaan yang masuk ke Asisten BPSK. Yang tidak terjawab bisa langsung dijadikan informasi baru. Log disimpan selama 90 hari."
        tabs={tabs}
        toolbar={
          <Toolbar search={list.search} onSearch={list.onSearch}>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-48"
              aria-label="Filter status"
            >
              <option value="">Semua status</option>
              {Object.entries(STATUS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Toolbar>
        }
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Pertanyaan</Th>
              <Th>Waktu</Th>
              <Th align="center">Status</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={5} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <EmptyState icon={MessageSquare} title="Belum ada pertanyaan" description="Pertanyaan ke chatbot akan tercatat di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => (
                <Tr key={item.id} onClick={() => setViewing(item)}>
                  <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                  <Td className="w-full max-w-0">
                    <NameCell icon={Icon} sub={item.answer || "Tidak ada jawaban"}>
                      {item.question}
                    </NameCell>
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(item.created_at)}</Td>
                  <Td align="center">
                    <Badge tone={STATUS[item.status]?.tone} dot>
                      {STATUS[item.status]?.label || item.status}
                    </Badge>
                  </Td>
                  <Td align="right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-0.5">
                      <IconButton icon={Eye} tone="accent" label="Detail log" onClick={() => setViewing(item)} />
                      {can("create") && <IconButton icon={Plus} tone="warn" label="Jadikan informasi baru" onClick={() => onAddKnowledge(item.question)} />}
                      {can("delete") && <IconButton icon={Trash2} tone="danger" label="Hapus log" onClick={() => list.askRemove(item.id)} />}
                    </div>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </TableWrap>
      </ListLayout>

      {viewing && (
        <Modal title="Detail Pertanyaan" icon={Icon} size="lg" onClose={() => setViewing(null)}>
          <DetailRows
            onClose={() => setViewing(null)}
            hero={{ moduleCode: "chatbot", icon: MessageSquare, title: viewing.question }}
            rows={[
              ["Waktu", formatDateTime(viewing.created_at)],
              [
                "Status",
                <Badge tone={STATUS[viewing.status]?.tone} dot>
                  {STATUS[viewing.status]?.label || viewing.status}
                </Badge>,
              ],
              ["Sumber informasi", viewing.sections],
            ]}
          >
            <TextBox label="Jawaban chatbot" text={viewing.answer || "Tidak ada jawaban"} />
          </DetailRows>
        </Modal>
      )}

      <ConfirmModal {...list.confirmProps} />
    </>
  );
};

export default LogTab;
