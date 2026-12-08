import React from "react";
import PersonalInfoForm from "../components/PersonalInfoForm";
import ProfilePictureCard from "../components/ProfilePictureCard";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Page, PageHeader } from "../../../ui";

const DetailPage = () => {
  usePageTitle("Profil Saya");
  return (
    <Page width="4xl">
      <PageHeader title="Profil Saya" description="Kelola informasi pribadi Anda yang digunakan saat membuat pengaduan." back />
      <ProfilePictureCard />
      <PersonalInfoForm />
    </Page>
  );
};

export default DetailPage;
