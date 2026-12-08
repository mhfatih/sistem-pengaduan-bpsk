import React from "react";
import { Avatar } from "../../ui";
import { useProfilePicture } from "../hooks/useProfilePicture";

const UserAvatar = ({ user, size = 32, className }) => {
  const src = useProfilePicture(user?.id, user?.profile_picture);
  return <Avatar name={user?.name || "Pengguna"} src={src} size={size} className={className} />;
};

export default UserAvatar;
