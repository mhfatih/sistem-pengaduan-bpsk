import React from "react";
import ChangePasswordForm from "../components/ChangePasswordForm";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useAuth } from "../../../shared/hooks/useAuth";
import { Page, PageHeader } from "../../../ui";

const ChangePasswordPage = () => {
  const { user } = useAuth();
  const isNew = user?.has_password === false;
  const title = isNew ? "Buat Password" : "Ganti Password";
  usePageTitle(title);
  return (
    <Page width="4xl">
      <PageHeader
        title={title}
        description={isNew ? "Buat password agar bisa masuk juga dengan email dan password." : "Perbarui password akun Anda secara berkala demi keamanan."}
        back
      />
      <ChangePasswordForm />
    </Page>
  );
};

export default ChangePasswordPage;
