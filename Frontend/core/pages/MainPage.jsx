import React from "react";
import * as api from "../api";
import { useCrud } from "../hooks";
import List from "../components/List";
import Form from "../components/Form";

const MainPage = () => {
  const crud = useCrud(api);

  return (
    <div className="p-4">

      <List
        title="Territory List"
        {...crud}
        onCreate={crud.openCreate}
        onView={crud.openView}
        onEdit={crud.openEdit}
        onDelete={crud.remove}
      />

      {crud.mode && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded w-96">
            <Form
              mode={crud.mode}
              selectedData={crud.selectedData}
              onSave={crud.save}
              onCancel={crud.close}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default MainPage;
