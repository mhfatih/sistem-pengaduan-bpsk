import React, { useEffect, useState } from "react";

const Form = ({ mode, selectedData, onSave, onCancel }) => {
  const [form, setForm] = useState({ name: "", description: "" });

  useEffect(() => {
    if (selectedData) setForm(selectedData);
    else setForm({ name: "", description: "" });
  }, [selectedData]);

  const isReadOnly = mode === "view";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isReadOnly) onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <input
        name="name"
        value={form.name}
        onChange={(e) =>
          setForm({ ...form, name: e.target.value })
        }
        className="border p-2 w-full"
        readOnly={isReadOnly}
      />

      <input
        name="description"
        value={form.description}
        onChange={(e) =>
          setForm({ ...form, description: e.target.value })
        }
        className="border p-2 w-full"
        readOnly={isReadOnly}
      />

      <div className="flex gap-2 mt-2">
        {!isReadOnly && (
          <button className="bg-blue-500 px-4 py-2 text-white rounded">
            {mode === "edit" ? "Update" : "Create"}
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="bg-gray-500 px-4 py-2 text-white rounded"
        >
          Close
        </button>
      </div>
    </form>
  );
};

export default Form;
