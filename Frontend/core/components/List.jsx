import React from "react";
import { Eye, Pencil, Trash2, Plus } from "lucide-react";

const List = ({
  title = "List",
  data,
  meta,
  page,
  perPage,
  setPage,
  setPerPage,
  onView,
  onEdit,
  onDelete,
  onCreate,
}) => {
  const startItem = meta
    ? (meta.current_page - 1) * meta.per_page + 1
    : 0;

  const endItem = meta
    ? Math.min(meta.current_page * meta.per_page, meta.total)
    : 0;

  return (
    <div>

      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <button
          onClick={onCreate}
          className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded"
        >
          <Plus size={18} />
          Create
        </button>
      </div>

      <table className="min-w-full bg-white border">
        <thead>
          <tr className="bg-gray-200">
            <th className="border p-2">Name</th>
            <th className="border p-2">Description</th>
            <th className="border p-2">Actions</th>
          </tr>
        </thead>

        <tbody>
          {data.map((m) => (
            <tr key={m.id}>
              <td className="border p-2">{m.name}</td>
              <td className="border p-2">{m.description}</td>
              <td className="border p-2">
                <div className="flex gap-2">
                  <button onClick={() => onView(m.id)} className="bg-blue-500 p-2 rounded-full text-white">
                    <Eye size={18} />
                  </button>
                  <button onClick={() => onEdit(m.id)} className="bg-yellow-500 p-2 rounded-full text-white">
                    <Pencil size={18} />
                  </button>
                  <button onClick={() => onDelete(m.id)} className="bg-red-500 p-2 rounded-full text-white">
                    <Trash2 size={18} />
                  </button>
                </div>
              </td>
            </tr>
          ))}

          {data.length === 0 && (
            <tr>
              <td colSpan="3" className="text-center p-4">
                Tidak ada data
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {meta && (
        <div className="flex justify-between mt-4">
          <div>
            Menampilkan {startItem}-{endItem} dari {meta.total}
          </div>

          <div className="flex gap-3">
            <select
              value={perPage}
              onChange={(e) => {
                setPage(1);
                setPerPage(Number(e.target.value));
              }}
              className="border p-1"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>

            <button
              disabled={meta.current_page === 1}
              onClick={() => setPage(page - 1)}
              className="px-3 border rounded"
            >
              Prev
            </button>

            <span>
              {meta.current_page} / {meta.last_page}
            </span>

            <button
              disabled={meta.current_page === meta.last_page}
              onClick={() => setPage(page + 1)}
              className="px-3 border rounded"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default List;
